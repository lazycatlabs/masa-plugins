// The gallery's check of a sound a plugin brings (an adhan, a chime). It's a structural check: WAV chunks, M4A boxes and
// MP3 frames are walked from the first byte to the last, each part has to fit inside its parent, the fields that give
// the format and the length have to agree, and nothing may follow the last part. So nothing can be added after the
// sound or as a part a player doesn't know. It doesn't look inside what it only steps over: a WAV's LIST chunk, an M4A's
// metadata boxes and its sample data. Masa also decodes each sound to its end in a sandbox before playing it. Nothing
// here plays or decodes the sound.
export const MAX_SECONDS = 600;

const u32be = (b: Uint8Array, i: number) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
const u32le = (b: Uint8Array, i: number) => b[i] + (b[i + 1] << 8) + (b[i + 2] << 16) + ((b[i + 3] << 24) >>> 0);
const u16le = (b: Uint8Array, i: number) => b[i] + (b[i + 1] << 8);
const tag = (b: Uint8Array, i: number) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);

/** RIFF/WAVE: chunks with even padding to the exact end, PCM with consistent format fields, and its length in seconds. */
function wav(b: Uint8Array): string | number {
  if (tag(b, 0) !== 'RIFF' || tag(b, 8) !== 'WAVE' || u32le(b, 4) + 8 !== b.length) return 'its RIFF size isn’t the file’s size';
  let i = 12, rate = 0, align = 0, data = -1;
  while (i < b.length) {
    if (i + 8 > b.length) return 'a chunk runs past the end';
    const id = tag(b, i), size = u32le(b, i + 4);
    if (!['fmt ', 'data', 'LIST', 'fact'].includes(id)) return `it has a “${id}” chunk, which a sound doesn’t need`;
    if (i + 8 + size > b.length) return `the “${id}” chunk runs past the end`;
    if (id === 'fmt ') {
      if (size < 16 || ![1, 3].includes(u16le(b, i + 8))) return 'it isn’t plain PCM';
      const channels = u16le(b, i + 10), bits = u16le(b, i + 22);
      rate = u32le(b, i + 12);
      align = u16le(b, i + 20);
      // The byte rate and block size follow from the channels, rate and bits; a WAV that says otherwise is refused.
      const agrees = channels && rate && [8, 16, 24, 32].includes(bits) && align === channels * (bits / 8) && u32le(b, i + 16) === rate * align;
      if (!agrees) return 'its format fields don’t agree';
    }
    if (id === 'data') data = size;
    i += 8 + size + (size % 2);
  }
  if (i !== b.length) return 'its chunks don’t end where the file does';
  if (!rate || data < 0) return 'it has no format or no sound';
  if (data % align) return 'its sound isn’t whole samples';
  return data / align / rate;
}

type Box = { type: string; start: number; body: number; end: number };

/** The boxes from `start` to `end`, each with its 8- or 16-byte header; a string when one doesn't fit exactly. */
function boxes(b: Uint8Array, start: number, end: number): Box[] | string {
  const found: Box[] = [];
  for (let i = start; i < end;) {
    if (i + 8 > end) return 'a box runs past its parent';
    const type = tag(b, i + 4);
    let size = u32be(b, i), header = 8;
    if (size === 1) {
      if (i + 16 > end || u32be(b, i + 8) !== 0) return `the “${type}” box is too large`;
      size = u32be(b, i + 12);
      header = 16;
    } else if (size === 0) {
      size = end - i;
    }
    if (size < header || i + size > end) return `the “${type}” box doesn’t fit in its parent`;
    found.push({ type, start: i, body: i + header, end: i + size });
    i += size;
  }
  return found;
}

/** MPEG-4 audio: known top-level boxes that add up to the file, an audio track, and the length in its movie header. */
function m4a(b: Uint8Array): string | number {
  const top = boxes(b, 0, b.length);
  if (typeof top === 'string') return top;
  const odd = top.find((x) => !['ftyp', 'moov', 'mdat', 'free', 'skip', 'wide', 'udta', 'meta'].includes(x.type));
  if (odd) return `it has a “${odd.type}” box, which a sound doesn’t need`;
  const moov = top.find((x) => x.type === 'moov');
  if (top[0]?.type !== 'ftyp' || !moov || !top.some((x) => x.type === 'mdat')) return 'it isn’t ftyp, moov and mdat';
  const inside = boxes(b, moov.body, moov.end);
  if (typeof inside === 'string') return inside;
  const mvhd = inside.find((x) => x.type === 'mvhd');
  if (!mvhd) return 'its movie header is missing';
  const v1 = b[mvhd.body] === 1;
  if (mvhd.end - mvhd.start < (v1 ? 40 : 28)) return 'its movie header is too short';
  const scale = u32be(b, mvhd.start + (v1 ? 28 : 20));
  const length = v1 ? u32be(b, mvhd.start + 32) * 2 ** 32 + u32be(b, mvhd.start + 36) : u32be(b, mvhd.start + 24);
  // A track whose media handler is "soun": something a player can play.
  const child = (parent: Box | undefined, type: string) => {
    const list = parent && boxes(b, parent.body, parent.end);
    return Array.isArray(list) ? list.find((x) => x.type === type) : undefined;
  };
  const audio = inside.filter((x) => x.type === 'trak').some((trak) => {
    const hdlr = child(child(trak, 'mdia'), 'hdlr');
    return !!hdlr && hdlr.end - hdlr.body >= 12 && tag(b, hdlr.body + 8) === 'soun';
  });
  if (!audio) return 'it has no audio track';
  return scale ? length / scale : 'its movie header has no length';
}

const BITRATES = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
const RATES = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };

/** Whether byte `i` starts an MPEG-1, 2 or 2.5 layer III frame header, with or without CRC. Also used by plugin-rules.ts. */
export const isMp3Frame = (b: Uint8Array, i = 0) =>
  b[i] === 0xff && (b[i + 1] & 0xe0) === 0xe0 && ((b[i + 1] >> 3) & 3) !== 1 && ((b[i + 1] >> 1) & 3) === 1;

/** Where the ID3v2 tag at the start ends, or a string when it isn't a well-formed v2.2–2.4 tag. */
function id3(b: Uint8Array): number | string {
  const version = b[3], flags = b[5];
  if (![2, 3, 4].includes(version) || b[4] === 0xff) return 'its ID3 tag has an unknown version';
  if (flags & (version === 4 ? 0x0f : 0x1f)) return 'its ID3 tag has unknown flags';
  if ([6, 7, 8, 9].some((k) => b[k] & 0x80)) return 'its ID3 tag size isn’t syncsafe';
  const size = (b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9];
  const footer = version === 4 && (flags & 0x10) !== 0;
  const end = 10 + size + (footer ? 10 : 0);
  if (end > b.length) return 'its ID3 tag runs past the end';
  if (footer && String.fromCharCode(b[end - 10], b[end - 9], b[end - 8]) !== '3DI') return 'its ID3 footer is missing';
  return end;
}

/** MP3: an optional ID3v2 tag, then layer III frames back to back to the end, and an optional 128-byte ID3v1 tag. */
function mp3(b: Uint8Array): string | number {
  let i = 0;
  if (tag(b, 0).startsWith('ID3')) {
    const tagEnd = id3(b);
    if (typeof tagEnd === 'string') return tagEnd;
    i = tagEnd;
  }
  let end = b.length;
  if (end - 128 > i && String.fromCharCode(b[end - 128], b[end - 127], b[end - 126]) === 'TAG') end -= 128;
  // Samples are counted and divided once at the end, so there's no rounding error per frame.
  let rate = 0, samples = 0;
  while (i < end) {
    if (i + 4 > end || !isMp3Frame(b, i)) return `byte ${i} isn’t the start of a layer III frame`;
    const version = (b[i + 1] >> 3) & 3;
    const kbps = BITRATES[version === 3 ? 1 : 2][b[i + 2] >> 4], frameRate = RATES[version as 0 | 2 | 3][(b[i + 2] >> 2) & 3];
    if (!kbps || !frameRate) return 'a frame has no bitrate or sample rate';
    if (rate && frameRate !== rate) return 'its frames change sample rate';
    rate = frameRate;
    const perFrame = version === 3 ? 1152 : 576;
    const length = Math.floor((perFrame / 8) * kbps * 1000 / rate) + ((b[i + 2] >> 1) & 1);
    if (i + length > end) return 'the last frame is cut short';
    samples += perFrame;
    i += length;
  }
  return samples ? samples / rate : 'it has no frames';
}

/** Why a sound would be refused; undefined when its structure is clean and it's at most ten minutes. */
export function audioProblem(name: string, bytes: Uint8Array): string | undefined {
  const kind = name.split('.').pop();
  const found = kind === 'wav' ? wav(bytes) : kind === 'm4a' ? m4a(bytes) : kind === 'mp3' ? mp3(bytes) : 'not a sound';
  if (typeof found === 'string') return `assets["${name}"] isn’t a clean ${kind}: ${found}.`;
  if (!(found > 0) || found > MAX_SECONDS) return `assets["${name}"] plays for ${Math.round(found)} seconds; a sound is at most ${MAX_SECONDS / 60} minutes.`;
}
