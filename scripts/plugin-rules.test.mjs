// node scripts/plugin-rules.test.mjs: the schema 2 rules agree with PluginPackage.swift on a few packages.
import assert from 'node:assert/strict';
import { packageProblem } from '../lib/plugin-rules.ts';
import { reviewProblems } from '../lib/plugin-review.ts';
const base = { schemaVersion: 2, id: 'com.test.view', version: '1.0.0', name: { en: 'V' }, summary: { en: 'S' }, author: 'A', symbol: 'star' };
const widget = (w) => ({ ...base, widget: { slots: ['today'], script: 'function render(){}', ...w } });
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]).toString('base64');
assert.equal(packageProblem(widget({})), undefined);
assert.equal(packageProblem(widget({ slots: ['timer', 'shareCard'], permissions: ['focus', 'insights'], refreshMinutes: 5, settings: [{ key: 'a', title: { en: 'A' }, toggle: true }, { key: 'b', title: { en: 'B' }, choice: 'x', choices: [{ value: 'x', title: { en: 'X' } }, { value: 'y', title: { en: 'Y' } }] }] })), undefined);
assert.ok(packageProblem({ ...widget({}), schemaVersion: 1 }));
const number = { key: 'n', title: { en: 'N' }, number: 10, min: 0, max: 60 };
assert.equal(packageProblem(widget({ permissions: ['notifications'], settings: [number, { key: 'city', title: { en: 'City' }, subtitle: { en: 'S' }, place: true }] })), undefined);
assert.ok(packageProblem(widget({ settings: [{ ...number, number: 61 }] })), 'a default outside its range');
assert.ok(packageProblem(widget({ settings: [{ ...number, min: 60, max: 0 }] })));
assert.ok(packageProblem(widget({ settings: [{ ...number, number: 1.5 }] })));
assert.ok(packageProblem(widget({ settings: [{ ...number, toggle: true }] })), 'two kinds at once');
assert.ok(packageProblem(widget({ settings: [{ key: 'c', title: { en: 'C' }, place: true, choices: [] }] })));
assert.ok(packageProblem(widget({ slots: ['menu'] })));
// The internet permission: addresses Masa reads, with a fixed https host and only the plugin's own settings.
const city = { key: 'city', title: { en: 'City' }, place: true };
const units = { key: 'units', title: { en: 'Units' }, choice: 'c', choices: [{ value: 'c', title: { en: 'C' } }, { value: 'f', title: { en: 'F' } }] };
const tone = { key: 'tone', title: { en: 'Tone' }, audio: true };
const web = (url, extra = {}) => widget({ permissions: ['internet'], settings: [city, units, tone], web: [{ key: 'now', url }], ...extra });
assert.equal(packageProblem(web('https://api.example.com/v1?lat={city.latitude}&u={units}&q={city}')), undefined);
for (const url of ['http://api.example.com/', 'https://{units}.example.com/', 'https://me@api.example.com/', 'https://api.example.com/{secret}',
  'https://api.example.com/{tone}', 'https://api.example.com/{units.name}', 'https://api.example.com/{city.street}', 'https://api.example.com/#x']) {
  assert.ok(packageProblem(web(url)), url);
}
// Days Masa fills in (PluginWebDate in PluginWeb.swift).
for (const url of ['https://api.example.com/?from={today-84d}&to={today}&u={units}', 'https://api.example.com/{today+3650d}',
  'https://api.example.com/?a={firstDate.week}&b={lastDate.month}&c={firstDate.year}']) {
  assert.equal(packageProblem(web(url)), undefined, url);
}
for (const url of ['https://api.example.com/{today-0d}', 'https://api.example.com/{today+01d}', 'https://api.example.com/{today--1d}',
  'https://api.example.com/{today-3651d}', 'https://api.example.com/{firstDate.decade}', 'https://api.example.com/{today.week}',
  'https://api.example.com/{Today}', 'https://{today}.example.com/', 'https://api.example.com/{today', 'https://api.example.com/today}']) {
  assert.ok(packageProblem(web(url)), url);
}
for (const key of ['today', 'firstDate', 'lastDate']) {
  assert.ok(packageProblem(web('https://api.example.com/', { settings: [city, { ...units, key }] })), `a setting called ${key}`);
}
assert.ok(packageProblem(web('https://api.example.com/', { permissions: [] })), 'web needs the internet permission');
assert.ok(packageProblem(widget({ permissions: ['internet'] })), 'and the permission needs web');
// Text and day settings: a line of text up to maxLength (60 unless given, at most 100), a day with nothing else.
const name = { key: 'name', title: { en: 'Name' }, text: '' };
const due = { key: 'due', title: { en: 'Due' }, date: true };
assert.equal(packageProblem(widget({ settings: [name, { ...name, key: 'short', text: 'abc', maxLength: 3 }, due] })), undefined);
assert.equal(packageProblem(web('https://api.example.com/{name}?d={due}', { settings: [name, due] })), undefined, 'typed text in an address is encoded');
for (const [bad, why] of [[{ ...name, maxLength: 0 }, 'too short a limit'], [{ ...name, maxLength: 101 }, 'too long a limit'],
  [{ ...name, text: 'abcd', maxLength: 3 }, 'a default over its limit'], [{ ...name, text: 1 }, 'not text'], [{ ...name, toggle: true }, 'two kinds'],
  [{ ...name, date: true }, 'text and day'], [{ ...due, date: false }, 'date: false'], [{ ...due, maxLength: 10 }, 'a day with a limit'],
  [{ ...due, place: true }, 'a day and a city'], [{ ...number, maxLength: 10 }, 'a limit on a number']]) {
  assert.ok(packageProblem(widget({ settings: [bad] })), why);
}
assert.ok(packageProblem(widget({ settings: [due, { key: 'b', title: { en: 'B' }, toggle: true, showWhen: { key: 'due', equals: ['2026-12-31'] } }] })), 'no condition on a day');
// Sections and showWhen.
const sound = { key: 'sound', title: { en: 'Sound' }, section: 'alerts', choice: 'glass', choices: [{ value: 'glass', title: { en: 'G' } }, { value: 'file', title: { en: 'F' } }] };
const file = { key: 'file', title: { en: 'File' }, section: 'alerts', audio: true, showWhen: { key: 'sound', equals: ['file'] } };
const alerts = [{ key: 'alerts', title: { en: 'Alerts' }, footer: { en: 'F' } }];
assert.equal(packageProblem(widget({ permissions: ['notifications'], settings: [sound, file], sections: alerts })), undefined);
assert.ok(packageProblem(widget({ permissions: ['notifications'], settings: [sound, file], sections: [] })), 'a section that does not exist');
assert.ok(packageProblem(widget({ permissions: ['notifications'], settings: [sound, file], sections: [...alerts, { key: 'empty', title: { en: 'E' } }] })), 'an empty section');
assert.ok(packageProblem(widget({ permissions: ['notifications'], settings: [sound, { ...file, showWhen: { key: 'sound', equals: ['mp3'] } }], sections: alerts })), 'a value the menu lacks');
assert.ok(packageProblem(widget({ settings: [{ ...units, showWhen: { key: 'units', equals: ['c'] } }] })), 'on itself');
assert.ok(packageProblem(widget({ permissions: ['vault'] })));
assert.ok(packageProblem(widget({ permissions: ['settings.idleDetection'] })), 'changing a setting needs refreshMinutes');
assert.ok(packageProblem(widget({ refreshMinutes: 0 })));
assert.ok(packageProblem(widget({ script: ' ' })));
assert.ok(packageProblem(widget({ settings: [{ key: 'a', title: { en: 'A' }, toggle: true, choice: 'x' }] })));
assert.equal(packageProblem({ ...base, overrides: { builtInQuotes: false, focusNoise: 'rain', floatingStyle: 'ring' } }), undefined);
assert.ok(packageProblem({ ...base, overrides: { blocking: false } }));
assert.ok(packageProblem({ ...base, overrides: { focusNoise: 'my-file.mp3' } }));
assert.ok(packageProblem({ ...base, overrides: { idleDetection: 'off' } }));
assert.equal(packageProblem({ ...widget({}), assets: { 'logo.png': png } }), undefined, 'a picture for a view');
const ttf = Buffer.from([0, 1, 0, 0, 0, 0, 0, 0]).toString('base64');
assert.ok(packageProblem({ ...widget({}), assets: { 'brand.ttf': ttf } })?.includes('fonts'), 'fonts need a share card');
assert.equal(packageProblem({ ...widget({ slots: ['shareCard'] }), assets: { 'brand.ttf': ttf } }), undefined);
assert.equal(packageProblem(widget({ slots: ['today', 'break'] })), undefined, 'a quote for break screens');
assert.ok(packageProblem(widget({ slots: ['breaks'] })));
assert.equal(packageProblem({ ...base, quotes: [{ text: 'إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا', author: 'Ash-Sharh 94:6', translation: 'With hardship comes ease.', language: 'ar' }] }), undefined);
assert.ok(packageProblem({ ...base, quotes: [{ text: 'Hi', author: 'A', language: 'Arabic' }] }));
assert.equal(packageProblem({ ...widget({ slots: ['shareCard'] }), assets: { 'sky.png': png } }), undefined);
assert.ok(packageProblem({ ...widget({ slots: ['shareCard'] }), assets: { 'sky.jpg': png } }), 'bytes must match the extension');
assert.ok(packageProblem({ ...widget({ slots: ['shareCard'] }), assets: { 'Sky.png': png } }));
assert.ok(packageProblem({ ...widget({ slots: ['shareCard'] }), assets: { 'sky.svg': png } }));

// The gallery's review, on top of Masa's rules.
const script = (s, permissions = []) => reviewProblems({ ...base, widget: { slots: ['today'], permissions, script: s } });
assert.deepEqual(script("function render(input) {\n  return ui.text(input.focus.state);\n}", ['focus']), []);
for (const bad of [
  'function render() { return eval("1"); }', 'function render() { return ui.constructor.constructor("return this")(); }',
  "function render() { fetch('https://x.example'); }", 'function render() { return ui.text(atob("aGk=")); }',
  'function render() { while (true) {} }', 'function render() { return ui.text("\\x41"); }', 'function render() { return globalThis; }',
  'function render() { import("x"); }', 'function render() { setTimeout(() => 0); }', `function render() { return ${'"a"+'.repeat(60)}"a"; }`,
  `function render() { return "${'QUJD'.repeat(40)}"; }`
]) assert.ok(script(bad).length, bad);
assert.ok(script('function render() { return null; }', ['agents']).some((p) => p.includes('agents')), 'an unused permission');
assert.ok(script('function render() { return null; }', ['settings.idleDetection']).length, 'an unused settings permission');
assert.ok(script('function render() { return null; }', ['notifications']).length, 'an unused notifications permission');
assert.ok(reviewProblems({ ...base, name: { en: 'Safe\u202Eexe.txt' } }).length, 'bidi controls');
assert.ok(reviewProblems({ ...base, blockedSites: ['masa.lazycatlabs.com'] }).length, 'blocks updates');
assert.ok(reviewProblems({ ...base, blockedSites: ['apple.com'] }).length);
assert.deepEqual(reviewProblems({ ...base, blockedSites: ['example.com'] }), []);
const pngEnd = [0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82];
const clean = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...pngEnd]).toString('base64');
const card = (asset) => reviewProblems({ ...base, widget: { slots: ['shareCard'], script: 'function render() {\n  return null;\n}' }, assets: { 'sky.png': asset } });
assert.deepEqual(card(clean), []);
assert.ok(card(Buffer.concat([Buffer.from(clean, 'base64'), Buffer.from('<?php evil ?>')]).toString('base64')).length, 'data after IEND');

// Sounds: only with notifications, and walked to their last byte by the review.
import { audioProblem } from '../lib/audio-review.ts';
const le32 = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
const wav = (seconds) => {
  const samples = 8000 * seconds;
  return Buffer.from([...Buffer.from('RIFF'), ...le32(36 + samples), ...Buffer.from('WAVEfmt '), ...le32(16), 1, 0, 1, 0, ...le32(8000), ...le32(8000), 1, 0, 8, 0,
    ...Buffer.from('data'), ...le32(samples), ...new Array(samples).fill(0x80)]);
};
const frame = [0xff, 0xfb, 0x90, 0x64, ...new Array(413).fill(0)];
const mp3 = (frames) => Buffer.from(Array.from({ length: frames }, () => frame).flat());
const be32 = (n) => [(n >>> 24) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255];
const box = (type, body) => [...be32(8 + body.length), ...Buffer.from(type), ...body];
const mvhd = (seconds) => box('mvhd', [0, 0, 0, 0, ...be32(0), ...be32(0), ...be32(1000), ...be32(seconds * 1000), ...new Array(80).fill(0)]);
const track = (handler) => box('trak', box('mdia', box('hdlr', [0, 0, 0, 0, ...be32(0), ...Buffer.from(handler), ...new Array(12).fill(0), 0])));
const m4a = (seconds, moov = [...mvhd(seconds), ...track('soun')]) => Buffer.from([...box('ftyp', [...Buffer.from('M4A '), 0, 0, 0, 0]),
  ...box('moov', moov), ...box('mdat', [1, 2, 3])]);
// A moov with the 16-byte header of an extended size.
const wide = (seconds) => {
  const body = [...mvhd(seconds), ...track('soun')];
  return Buffer.from([...box('ftyp', [...Buffer.from('M4A '), 0, 0, 0, 0]), ...be32(1), ...Buffer.from('moov'), ...be32(0), ...be32(16 + body.length), ...body,
    ...box('mdat', [1, 2, 3])]);
};
assert.equal(audioProblem('a.wav', wav(2)), undefined);
assert.equal(audioProblem('a.mp3', mp3(10)), undefined);
assert.equal(audioProblem('a.mp3', Buffer.concat([mp3(10), Buffer.from('TAG'), Buffer.alloc(125)])), undefined, 'an ID3v1 tag at the end');
const id3 = (version, flags, size, extra = []) => Buffer.from([...Buffer.from('ID3'), version, 0, flags, 0, 0, 0, size, ...new Array(size).fill(0), ...extra]);
assert.equal(audioProblem('a.mp3', Buffer.concat([id3(3, 0, 20), mp3(3)])), undefined, 'an ID3v2.3 tag');
assert.equal(audioProblem('a.mp3', Buffer.concat([id3(4, 0x10, 20, [...Buffer.from('3DI'), 4, 0, 0x10, 0, 0, 0, 20]), mp3(3)])), undefined, 'a v2.4 tag with its footer');
assert.ok(audioProblem('a.mp3', Buffer.concat([id3(4, 0x10, 20, new Array(10).fill(0)), mp3(3)]))?.includes('footer'), 'a footer that isn’t one');
assert.ok(audioProblem('a.mp3', Buffer.concat([id3(9, 0, 20), mp3(3)]))?.includes('version'));
assert.ok(audioProblem('a.mp3', id3(3, 0, 120).subarray(0, 40))?.includes('past the end'), 'a tag longer than the file');
// Exactly ten minutes at 24 kHz (MPEG-2, 8 kbps): 25,000 frames of 576 samples. One more frame is over.
const mpeg2 = (frames) => Buffer.from(Array.from({ length: frames }, () => [0xff, 0xf3, 0x14, 0x64, ...new Array(20).fill(0)]).flat());
assert.equal(audioProblem('a.mp3', mpeg2(25000)), undefined, 'exactly ten minutes');
assert.ok(audioProblem('a.mp3', mpeg2(25001))?.includes('minutes'), 'one frame over');
assert.equal(audioProblem('a.m4a', m4a(180)), undefined);
assert.equal(audioProblem('a.m4a', wide(180)), undefined, 'a moov with an extended size');
assert.ok(audioProblem('a.m4a', m4a(180, mvhd(180)))?.includes('audio track'), 'no track');
assert.ok(audioProblem('a.m4a', m4a(180, [...mvhd(180), ...track('vide')]))?.includes('audio track'), 'a video track only');
assert.ok(audioProblem('a.m4a', m4a(10, [...box('mvhd', [0, 0, 0, 0, 1, 2, 3]), ...track('soun')]))?.includes('too short'), 'a short movie header');
assert.ok(audioProblem('a.m4a', m4a(10, [...be32(4000), ...Buffer.from('mvhd'), 0]))?.includes('fit'), 'a box larger than its parent');
assert.ok(audioProblem('a.wav', Buffer.concat([wav(1), Buffer.from('<?php evil ?>')])), 'data after the end');
const lying = wav(700);
lying.writeUInt32LE(16000 * 100, 28);
assert.ok(audioProblem('a.wav', lying)?.includes('agree'), 'a byte rate that understates its length');
assert.ok(audioProblem('a.mp3', Buffer.concat([mp3(3), Buffer.from('PK\x03\x04 zip')])), 'a zip after the frames');
assert.ok(audioProblem('a.mp3', mp3(3).subarray(0, 900)), 'cut short');
assert.ok(audioProblem('a.m4a', Buffer.concat([m4a(10), Buffer.from(box('evil', [1]))])), 'an unknown box');
assert.ok(audioProblem('a.m4a', m4a(601))?.includes('minutes'), 'over ten minutes');
assert.ok(audioProblem('a.wav', wav(601))?.includes('minutes'));
const withSound = (permissions, sound = wav(1), name = 'adhan.wav') => ({ ...base, widget: { slots: ['today'], permissions, script: 'function render(input) {\n  return { notifications: [] };\n}' }, assets: { [name]: sound.toString('base64') } });
assert.equal(packageProblem(withSound(['notifications'])), undefined);
assert.ok(packageProblem(withSound([]))?.includes('notifications'), 'a sound needs the notifications permission');
assert.ok(packageProblem(withSound(['notifications'], Buffer.concat([mp3(1)]))), 'bytes must match the extension');
const crc = Buffer.from([0xff, 0xfa, 0x90, 0x64, ...new Array(413).fill(0)]);
assert.equal(packageProblem(withSound(['notifications'], crc, 'adhan.mp3')), undefined, 'an MP3 whose first frame has a CRC');
assert.equal(packageProblem(withSound(['notifications'], mpeg2(5), 'adhan.mp3')), undefined, 'an MPEG-2 MP3');
assert.ok(packageProblem(withSound(['notifications'], Buffer.from([0xff, 0xfd, 0x90, 0x64]), 'adhan.mp3')), 'layer II isn’t an MP3');
assert.deepEqual(reviewProblems(withSound(['notifications'])), []);
assert.ok(reviewProblems(withSound(['notifications'], Buffer.concat([wav(1), Buffer.from('MZ')]))).length);
assert.equal(packageProblem(widget({ settings: [{ key: 'adhan', title: { en: 'Adhan' }, audio: true }] })), undefined);
assert.ok(packageProblem(widget({ settings: [{ key: 'adhan', title: { en: 'Adhan' }, audio: true, toggle: true }] })));

// Real files, where macOS can make them: only a missing afconvert skips this.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
const dir = mkdtempSync(tmpdir() + '/sound-');
try {
  writeFileSync(dir + '/a.wav', wav(3));
  let converted = true;
  try {
    execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', dir + '/a.wav', dir + '/a.m4a']);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    converted = false;
  }
  if (converted) assert.equal(audioProblem('a.m4a', readFileSync(dir + '/a.m4a')), undefined, 'an M4A from afconvert');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log('plugin rules agree');
