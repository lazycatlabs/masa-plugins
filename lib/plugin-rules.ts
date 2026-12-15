import { isMp3Frame } from './audio-review.ts';
// What Masa accepts in a plugin: the same checks as PluginPackage.swift. Used by scripts/build.mjs, the site's docs and the
// checker on /plugins, so a creator sees the same answer Masa would give.
export const LIMITS = { bytes: 5_242_880, items: 1000, templates: 50, pomodoros: 20, text: 300, quote: 300, author: 80, id: 100 };
export const CATEGORIES = ['Quotes', 'Blocklists', 'Days', 'Templates', 'Views'];
/** Schema 2: a widget (a script Masa runs sandboxed), settings it changes, and assets: pictures for its views and a share card, fonts for a share card. PluginWidget.swift. */
export const WIDGET = { script: 65_536, options: 10, choices: 10, sections: 6, web: 4, url: 500, refresh: [1, 24 * 60], assets: 8, asset: 1_048_576, audio: 2_097_152, assetsTotal: 3_145_728 };
/** `break`: the quote on Masa's break screens, from a render that returns `{ quote }` and no view (PluginWidget.swift). */
export const SLOTS = ['today', 'timer', 'shareCard', 'break'];
const SETTINGS: Record<string, (v: unknown) => boolean> = {
  ...Object.fromEntries(['idleDetection', 'breathBeforeFocus', 'autoStartNextFocus', 'builtInQuotes', 'suggestBreakIdeas', 'celebrateCompletions', 'glowOnFocusChange', 'cursorCountdown'].map((k) => [k, (v: unknown) => typeof v === 'boolean'])),
  focusNoise: (v) => ['none', 'rain', 'heavyRain', 'waves', 'stream', 'crickets', 'campfire', 'fan', 'airConditioner', 'washingMachine', 'vacuum', 'hairDryer', 'tvStatic', 'airplane'].includes(v as string),
  floatingStyle: (v) => ['standard', 'compact', 'ring', 'minimal'].includes(v as string)
};
export const SETTING_KEYS = Object.keys(SETTINGS);
export const PERMISSIONS = ['agents', 'focus', 'focusDetails', 'insights', 'notifications', 'prayerTimes', 'internet', ...SETTING_KEYS.map((k) => `settings.${k}`)];
const unique = (a: unknown[]) => new Set(a).size === a.length;
const NUMBER_LIMIT = 100_000;
const noneOf = (o: any, keys: string[]) => keys.every((k) => o[k] === undefined);
const TEXT_LIMIT = 100;
const TEXT_DEFAULT_LIMIT = 60;
/**
 * One kind each: a switch (toggle), a menu (choice + choices), a whole number (number, min, max), a city (place: true), a
 * sound of your own (audio: true), a line of text (text is its default, up to maxLength characters, 60 unless given, at
 * most 100) or a day (date: true, YYYY-MM-DD, none until picked). Typed text is percent-encoded in a web address.
 */
const option = (o: any): boolean => {
  if (typeof o?.key !== 'string' || !/^[a-zA-Z][a-zA-Z0-9]{0,31}$/.test(o.key) || !text(o.title)) return false;
  if (o.subtitle !== undefined && !text(o.subtitle)) return false;
  if (o.section !== undefined && typeof o.section !== 'string') return false;
  const others = ['toggle', 'choice', 'choices', 'number', 'min', 'max', 'place', 'audio'];
  if (o.text !== undefined) {
    const limit = o.maxLength ?? TEXT_DEFAULT_LIMIT;
    return typeof o.text === 'string' && noneOf(o, [...others, 'date']) && Number.isInteger(limit) && limit >= 1 && limit <= TEXT_LIMIT
      && [...o.text].length <= limit;
  }
  if (o.date !== undefined) return o.date === true && noneOf(o, [...others, 'maxLength']);
  if (o.maxLength !== undefined) return false;
  if (o.audio !== undefined) return o.audio === true && noneOf(o, ['toggle', 'choice', 'choices', 'number', 'min', 'max', 'place']);
  if (typeof o.toggle === 'boolean') return noneOf(o, ['choice', 'choices', 'number', 'min', 'max', 'place']);
  if (o.place !== undefined) return o.place === true && noneOf(o, ['toggle', 'choice', 'choices', 'number', 'min', 'max']);
  if (o.number !== undefined) {
    const ints = [o.number, o.min, o.max].every(Number.isInteger);
    return ints && noneOf(o, ['toggle', 'choice', 'choices', 'place']) && -NUMBER_LIMIT <= o.min && o.min < o.max && o.max <= NUMBER_LIMIT
      && o.min <= o.number && o.number <= o.max;
  }
  if (!noneOf(o, ['toggle', 'number', 'min', 'max', 'place']) || typeof o.choice !== 'string' || !Array.isArray(o.choices)) return false;
  const values = o.choices.map((c: any) => c?.value);
  return values.length >= 2 && values.length <= WIDGET.choices && unique(values) && values.includes(o.choice) && o.choices.every((c: any) => text(c.title)) && values.every((v: unknown) => typeof v === 'string' && !!v && v.length <= 40);
};
function widgetProblem(w: any): string | undefined {
  if (!w || typeof w !== 'object') return 'widget is an object.';
  if (!Array.isArray(w.slots) || !w.slots.length || !unique(w.slots) || !w.slots.every((s: string) => SLOTS.includes(s))) return `widget.slots: one or more of ${SLOTS.join(', ')}, each once.`;
  const granted = w.permissions ?? [];
  if (!Array.isArray(granted) || !unique(granted) || !granted.every((x: string) => PERMISSIONS.includes(x))) return 'widget.permissions: each once, from the list in the docs.';
  if (typeof w.script !== 'string' || !w.script.trim() || new TextEncoder().encode(w.script).length > WIDGET.script) return `widget.script is needed, up to ${WIDGET.script / 1024} KB.`;
  const [lo, hi] = WIDGET.refresh;
  if (w.refreshMinutes !== undefined && !(Number.isInteger(w.refreshMinutes) && w.refreshMinutes >= lo && w.refreshMinutes <= hi)) return `widget.refreshMinutes: ${lo} to ${hi}.`;
  if (w.refreshMinutes === undefined && granted.some((x: string) => x.startsWith('settings.'))) return 'widget.refreshMinutes is needed to change settings, so a change lets go when the plugin stops answering.';
  const options = w.settings ?? [];
  if (!Array.isArray(options) || options.length > WIDGET.options || !unique(options.map((o: any) => o?.key))) return `widget.settings: up to ${WIDGET.options}, each key once.`;
  const o = options.findIndex((x: any) => !option(x));
  if (o >= 0) return `widget.settings[${o}]: a key, a title, and one of toggle (true or false), choice with 2 to ${WIDGET.choices} choices, number with min and max, place: true, audio: true, text (with maxLength up to ${TEXT_LIMIT}) or date: true.`;
  return layoutProblem(w, options) ?? webProblem(w, granted, options);
}
const KEY = /^[a-zA-Z][a-zA-Z0-9]{0,31}$/;
/** What a showWhen value may be for `o`: one of its choices, a whole number in its range, or true or false. */
const accepts = (o: any, v: unknown) => o.toggle !== undefined ? typeof v === 'boolean'
  : o.number !== undefined ? Number.isInteger(v) && o.min <= (v as number) && (v as number) <= o.max
    : Array.isArray(o.choices) && o.choices.some((c: any) => c.value === v);
/** Sections each used at least once, settings naming only those, and showWhen on another switch, menu or number. */
function layoutProblem(w: any, options: any[]): string | undefined {
  const sections = w.sections ?? [];
  if (!Array.isArray(sections) || sections.length > WIDGET.sections || !unique(sections.map((s: any) => s?.key))
    || !sections.every((s: any) => KEY.test(s?.key ?? '') && text(s.title) && (s.footer === undefined || text(s.footer)))) {
    return `widget.sections: up to ${WIDGET.sections}, each with a key, a title and maybe a footer.`;
  }
  const keys = new Set(sections.map((s: any) => s.key));
  const used = new Set(options.map((o) => o.section).filter((s) => s !== undefined));
  if (used.size !== keys.size || [...used].some((k) => !keys.has(k))) return 'widget.sections: every setting\'s section is one of them, and every section has a setting.';
  for (const [i, o] of options.entries()) {
    const when = o.showWhen;
    if (when === undefined) continue;
    const other = options.find((x) => x.key === when?.key);
    if (!other || other === o || other.place !== undefined || other.audio !== undefined || other.text !== undefined
      || other.date !== undefined || !Array.isArray(when.equals)
      || when.equals.length < 1 || when.equals.length > WIDGET.choices || !when.equals.every((v: unknown) => accepts(other, v))) {
      return `widget.settings[${i}].showWhen: the key of another switch, menu or number, and equals with 1 to ${WIDGET.choices} of its values.`;
    }
  }
}
const PLACE_FIELDS = ['name', 'latitude', 'longitude', 'countryCode'];
/** Days Masa fills in itself, YYYY-MM-DD in UTC: `{today}`, `{today-84d}` (1 to 3650 days), `{firstDate.month}`. PluginWebDate. */
const DATE = /^(today(?:[+-]([1-9][0-9]{0,3})d)?|(firstDate|lastDate)\.(week|month|year))$/;
const RESERVED = ['today', 'firstDate', 'lastDate'];
const SETTING = /^([a-zA-Z][a-zA-Z0-9]{0,31})(?:\.([a-zA-Z]+))?$/;
/** Addresses Masa reads for it: https, a fixed host, and only its own settings (not a sound) or days after the host. PluginWeb.swift. */
function webProblem(w: any, granted: string[], options: any[]): string | undefined {
  const web = w.web ?? [];
  if (!Array.isArray(web) || granted.includes('internet') !== web.length > 0) return 'widget.web and the internet permission come together.';
  if (web.length > WIDGET.web || !unique(web.map((r: any) => r?.key))) return `widget.web: up to ${WIDGET.web}, each key once.`;
  if (options.some((o) => RESERVED.includes(o.key))) return `widget.settings: ${RESERVED.join(', ')} are days Masa fills in, not setting keys.`;
  for (const [i, r] of web.entries()) {
    const url = r?.url;
    const bad = `widget.web[${i}]: a key and an https url up to ${WIDGET.url} characters, with no user, no #, and only its settings or days in braces after the host.`;
    if (!KEY.test(r?.key ?? '') || typeof url !== 'string' || url.length > WIDGET.url || !url.startsWith('https://')) return bad;
    const authority = url.slice('https://'.length).split(/[/?]/)[0];
    const bare = url.replace(/\{[^{}]*\}/g, 'x');
    if (!authority || /[{}@]/.test(authority) || url.includes('#') || /[{}]/.test(bare)) return bad;
    try { if (!new URL(bare).hostname) return bad; } catch { return bad; }
    for (const [, inside] of url.matchAll(/\{([^{}]*)\}/g)) {
      const date = DATE.exec(inside);
      if (date) {
        if (date[2] !== undefined && Number(date[2]) > 3650) return bad;
        continue;
      }
      const [, key, field] = SETTING.exec(inside) ?? [];
      const o = options.find((x) => x.key === key);
      if (!o || o.audio !== undefined || (o.place !== undefined ? field !== undefined && !PLACE_FIELDS.includes(field) : field !== undefined)) return bad;
    }
  }
}
const MAGIC: Record<string, number[][]> = { png: [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]], jpg: [[0xff, 0xd8, 0xff]], ttf: [[0, 1, 0, 0], [0x74, 0x72, 0x75, 0x65]], otf: [[0x4f, 0x54, 0x54, 0x4f]], wav: [[0x52, 0x49, 0x46, 0x46]], mp3: [[0x49, 0x44, 0x33]] };
export const assetKind = (name: string) => /^[a-z0-9][a-z0-9-]{0,39}\.(png|jpg|ttf|otf|m4a|mp3|wav)$/.exec(name)?.[1];
export const isAudio = (name: string) => ['m4a', 'mp3', 'wav'].includes(assetKind(name) ?? '');
/** Whether the bytes start as the extension says: an M4A has "ftyp" at byte 4, an MP3 an ID3 tag or a layer III frame. */
const looksRight = (kind: string, b: Uint8Array) => kind === 'm4a' ? [0x66, 0x74, 0x79, 0x70].every((x, i) => b[4 + i] === x)
  : (kind === 'mp3' && isMp3Frame(b)) || MAGIC[kind].some((m) => m.every((x, i) => b[i] === x));
function assetsProblem(p: any): string | undefined {
  const entries = Object.entries(p.assets ?? {});
  if (!entries.length) return;
  if (!p.widget) return 'assets are for a widget: only a plugin with a view may bring them.';
  if (!p.widget.slots?.includes('shareCard') && entries.some(([name]) => ['ttf', 'otf'].includes(assetKind(name) ?? ''))) return 'fonts are for a share card: only a widget with the shareCard slot may bring them.';
  if (!(p.widget.permissions ?? []).includes('notifications') && entries.some(([name]) => isAudio(name))) return 'sounds play with a notification: only a widget with the notifications permission may bring them.';
  if (entries.length > WIDGET.assets) return `Up to ${WIDGET.assets} assets.`;
  let total = 0;
  for (const [name, base64] of entries) {
    const kind = assetKind(name);
    let bytes: Uint8Array | undefined;
    try { bytes = typeof base64 === 'string' && /^[A-Za-z0-9+/]*={0,2}$/.test(base64) ? Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)) : undefined; } catch { bytes = undefined; }
    if (!kind || !bytes || bytes.length > (isAudio(name) ? WIDGET.audio : WIDGET.asset) || !looksRight(kind, bytes)) return `assets["${name}"]: a lowercase name ending .png, .jpg, .ttf, .otf, .m4a, .mp3 or .wav, base64 of that kind of file, up to 1 MB (2 MB for a sound).`;
    total += bytes.length;
  }
  if (total > WIDGET.assetsTotal) return 'assets: up to 3 MB together.';
}
const text = (t: any): boolean => !!t && typeof t.en === 'string' && [t.en, t.id, t.ms].filter((s) => s !== undefined).every((s) => typeof s === 'string' && !!s.trim() && [...s].length <= LIMITS.text);
export const isDate = (s: unknown): boolean => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && new Date(`${s as string}T00:00:00Z`).toISOString().startsWith(s);
export const isID = (id: unknown): boolean => typeof id === 'string' && id.length <= LIMITS.id && /^[a-z0-9]+(\.[a-z0-9](-?[a-z0-9])*)+$/.test(id);
const isSite = (s: unknown): boolean => typeof s === 'string' && /^(?!www\.)[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s) && !/(^|\.)localhost$|^[\d.]+$/.test(s);

/** Why Masa would turn the package down, or undefined when it's fine. */
export function packageProblem(p: any): string | undefined {
  if (!p || typeof p !== 'object') return 'The file is not a JSON object.';
  if (p.schemaVersion !== 1 && p.schemaVersion !== 2) return 'schemaVersion must be 1, or 2 for a widget or overrides.';
  if (p.schemaVersion === 1 && (p.widget !== undefined || p.overrides !== undefined)) return 'A widget or overrides need schemaVersion 2.';
  if (!isID(p.id)) return 'id must be reverse DNS in lowercase, like com.yourname.plugin-name.';
  if (typeof p.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(p.version)) return 'version must look like 1.0.0.';
  if (!text(p.name)) return 'name needs an English text (en), each text 1 to 300 characters.';
  if (!text(p.summary)) return 'summary needs an English text (en), each text 1 to 300 characters.';
  if (typeof p.author !== 'string' || !p.author.trim() || p.author.length > 100) return 'author is needed, up to 100 characters.';
  if (typeof p.symbol !== 'string' || !p.symbol) return 'symbol is needed: an SF Symbol name, like quote.bubble.';
  if (p.minMasaVersion !== undefined && !/^\d+(\.\d+)*$/.test(p.minMasaVersion)) return 'minMasaVersion must look like 1.0.0.';
  const { quotes = [], blockedSites = [], days = [], templates = [], overrides = {} } = p;
  if (![quotes, blockedSites, days, templates].every(Array.isArray)) return 'quotes, blockedSites, days and templates are lists.';
  if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) return 'overrides is an object.';
  if (!quotes.length && !blockedSites.length && !days.length && !templates.length && !p.widget && !Object.keys(overrides).length) return 'It adds nothing: give it quotes, blockedSites, days, templates, a widget or overrides.';
  if ([quotes, blockedSites, days].some((l: any) => l.length > LIMITS.items)) return `A list holds up to ${LIMITS.items} items.`;
  if (templates.length > LIMITS.templates) return `A plugin holds up to ${LIMITS.templates} templates.`;
  const q = quotes.findIndex((x: any) => typeof x?.text !== 'string' || !x.text || [...x.text].length > LIMITS.quote || typeof x.author !== 'string' || [...x.author].length > LIMITS.author || (x.kind !== undefined && !['focus', 'rest'].includes(x.kind))
    || (x.translation !== undefined && (typeof x.translation !== 'string' || !x.translation || [...x.translation].length > LIMITS.quote))
    || (x.language !== undefined && !(typeof x.language === 'string' && /^[a-z]{2,3}(-[A-Za-z0-9]{2,8}){0,3}$/.test(x.language))));
  if (q >= 0) return `quotes[${q}]: text and translation up to ${LIMITS.quote} characters, author up to ${LIMITS.author}, kind focus or rest, language a code like ar.`;
  const s = blockedSites.findIndex((x: any) => !isSite(x));
  if (s >= 0) return `blockedSites[${s}]: a domain in lowercase, without www., https:// or a path, like example.com.`;
  const d = days.findIndex((x: any) => !isDate(x?.date) || !text(x.title));
  if (d >= 0) return `days[${d}]: a real date as YYYY-MM-DD and a title.`;
  const t = templates.findIndex((x: any) => !text(x?.title) || (x.notes !== undefined && !text(x.notes)) || !Number.isInteger(x.pomodoros ?? 0) || (x.pomodoros ?? 0) < 0 || (x.pomodoros ?? 0) > LIMITS.pomodoros || !(x.subtasks ?? []).every(text));
  if (t >= 0) return `templates[${t}]: a title, optional notes and subtasks, pomodoros 0 to ${LIMITS.pomodoros}.`;
  if (p.widget !== undefined) { const w = widgetProblem(p.widget); if (w) return w; }
  const o = Object.entries(overrides).find(([k, v]) => !SETTINGS[k]?.(v));
  if (o) return `overrides.${o[0]}: not a setting a plugin may change, or not a value it takes.`;
  return assetsProblem(p);
}

/** Why the gallery would turn the listing down. */
export function galleryProblem({ category, color, addedAt, updatedAt, package: p }: any): string | undefined {
  if (!CATEGORIES.includes(category) || !/^#[0-9a-f]{6}$/.test(color ?? '') || !isDate(addedAt) || !isDate(updatedAt)) return 'bad gallery details';
  return packageProblem(p);
}
