// The gallery's check of a sound a plugin brings (an adhan, a chime): its structure is walked from the first byte to
// the last, the way a player reads it, so nothing can be tucked inside or after it (a second file, a script), and its
// length is worked out from that structure. Masa also decodes it in a sandbox before playing it; this check is
// stricter and runs before anyone installs it. Nothing here plays or decodes the sound.
export const MAX_SECONDS = 600;

const u32be = (b: Uint8Array, i: number) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
const u32le = (b: Uint8Array, i: number) => b[i] + (b[i + 1] << 8) + (b[i + 2] << 16) + ((b[i + 3] << 24) >>> 0);
const tag = (b: Uint8Array, i: number) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);

/** RIFF/WAVE: chunks with even padding to the exact end, PCM format, and its data's length in seconds. */
function wav(b: Uint8Array): string | number {
  if (tag(b, 0) !== 'RIFF' || tag(b, 8) !== 'WAVE' || u32le(b, 4) + 8 !== b.length) return 'its RIFF size isn’t the file’s size';
  let i = 12, byteRate = 0, data = -1;
  while (i < b.length) {
    if (i + 8 > b.length) return 'a chunk runs past the end';
    const id = tag(b, i), size = u32le(b, i + 4);
    if (!['fmt ', 'data', 'LIST', 'fact'].includes(id)) return `it has a “${id}” chunk, which a sound doesn’t need`;
    if (id === 'fmt ') {
      if (size < 16 || ![1, 3].includes(b[i + 8] + (b[i + 9] << 8))) return 'it isn’t plain PCM';
      byteRate = u32le(b, i + 16);
    }
    if (id === 'data') data = size;
    i += 8 + size + (size % 2);
  }
  if (i !== b.length) return 'its chunks don’t end where the file does';
  if (!byteRate || data < 0) return 'it has no format or no sound';
  return data / byteRate;
}

/** MPEG-4 audio: top-level boxes from a known list that add up to the file, and the length in its movie header. */
function m4a(b: Uint8Array): string | number {
  let i = 0, seconds: number | undefined;
  const boxes: string[] = [];
  while (i < b.length) {
    if (i + 8 > b.length) return 'a box runs past the end';
    let size = u32be(b, i);
    const type = tag(b, i + 4);
    if (size === 1) {
      if (u32be(b, i + 8) !== 0) return 'a box is larger than 4 GB';
      size = u32be(b, i + 12);
    }
    if (size === 0) size = b.length - i;
    if (size < 8 || i + size > b.length) return `the “${type}” box doesn’t fit in the file`;
    if (!['ftyp', 'moov', 'mdat', 'free', 'skip', 'wide', 'udta', 'meta'].includes(type)) return `it has a “${type}” box, which a sound doesn’t need`;
    if (type === 'moov') {
      for (let j = i + 8; j + 8 <= i + size;) {
        const inner = u32be(b, j);
        if (inner < 8) return 'a box inside “moov” is broken';
        if (tag(b, j + 4) === 'mvhd') {
          const v1 = b[j + 8] === 1;
          const scale = u32be(b, j + (v1 ? 28 : 20));
          const length = v1 ? u32be(b, j + 32) * 2 ** 32 + u32be(b, j + 36) : u32be(b, j + 24);
          seconds = scale ? length / scale : undefined;
        }
        j += inner;
      }
    }
    boxes.push(type);
    i += size;
  }
  if (boxes[0] !== 'ftyp' || !boxes.includes('moov') || !boxes.includes('mdat')) return 'it isn’t ftyp, moov and mdat';
  return seconds ?? 'its movie header has no length';
}

const BITRATES = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
const RATES = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };

/** MP3: an optional ID3v2 tag, then MPEG layer III frames back to back to the end, and an optional 128-byte ID3v1 tag. */
function mp3(b: Uint8Array): string | number {
  let i = 0;
  if (tag(b, 0).startsWith('ID3')) {
    const size = (b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9];
    i = 10 + size + (b[5] & 0x10 ? 10 : 0);
  }
  let end = b.length;
  if (end - 128 > i && String.fromCharCode(b[end - 128], b[end - 127], b[end - 126]) === 'TAG') end -= 128;
  let seconds = 0, frames = 0;
  while (i < end) {
    if (i + 4 > end || b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) return `byte ${i} isn’t the start of a frame`;
    const version = (b[i + 1] >> 3) & 3, layer = (b[i + 1] >> 1) & 3;
    if (version === 1 || layer !== 1) return 'it isn’t MPEG layer III';
    const kbps = BITRATES[version === 3 ? 1 : 2][b[i + 2] >> 4], rate = RATES[version as 0 | 2 | 3][(b[i + 2] >> 2) & 3];
    if (!kbps || !rate) return 'a frame has no bitrate or sample rate';
    const samples = version === 3 ? 1152 : 576;
    const length = Math.floor((samples / 8) * kbps * 1000 / rate) + ((b[i + 2] >> 1) & 1);
    if (i + length > end) return 'the last frame is cut short';
    seconds += samples / rate;
    frames += 1;
    i += length;
  }
  return frames ? seconds : 'it has no frames';
}

/** Why a sound would be refused; undefined when its structure is clean and it's at most ten minutes. */
export function audioProblem(name: string, bytes: Uint8Array): string | undefined {
  const kind = name.split('.').pop();
  const found = kind === 'wav' ? wav(bytes) : kind === 'm4a' ? m4a(bytes) : kind === 'mp3' ? mp3(bytes) : 'not a sound';
  if (typeof found === 'string') return `assets["${name}"] isn’t a clean ${kind}: ${found}.`;
  if (!(found > 0) || found > MAX_SECONDS) return `assets["${name}"] plays for ${Math.round(found)} seconds; a sound is at most ${MAX_SECONDS / 60} minutes.`;
}
