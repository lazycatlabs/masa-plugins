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
const m4a = (seconds) => Buffer.from([...box('ftyp', [...Buffer.from('M4A '), 0, 0, 0, 0]),
  ...box('moov', box('mvhd', [0, 0, 0, 0, ...be32(0), ...be32(0), ...be32(1000), ...be32(seconds * 1000), ...new Array(80).fill(0)])), ...box('mdat', [1, 2, 3])]);
assert.equal(audioProblem('a.wav', wav(2)), undefined);
assert.equal(audioProblem('a.mp3', mp3(10)), undefined);
assert.equal(audioProblem('a.mp3', Buffer.concat([mp3(10), Buffer.from('TAG'), Buffer.alloc(125)])), undefined, 'an ID3v1 tag at the end');
assert.equal(audioProblem('a.m4a', m4a(180)), undefined);
assert.ok(audioProblem('a.wav', Buffer.concat([wav(1), Buffer.from('<?php evil ?>')])), 'data after the end');
assert.ok(audioProblem('a.mp3', Buffer.concat([mp3(3), Buffer.from('PK\x03\x04 zip')])), 'a zip after the frames');
assert.ok(audioProblem('a.mp3', mp3(3).subarray(0, 900)), 'cut short');
assert.ok(audioProblem('a.m4a', Buffer.concat([m4a(10), Buffer.from(box('evil', [1]))])), 'an unknown box');
assert.ok(audioProblem('a.m4a', m4a(601))?.includes('minutes'), 'over ten minutes');
assert.ok(audioProblem('a.wav', wav(601))?.includes('minutes'));
const withSound = (permissions, sound = wav(1)) => ({ ...base, widget: { slots: ['today'], permissions, script: 'function render(input) {\n  return { notifications: [] };\n}' }, assets: { 'adhan.wav': sound.toString('base64') } });
assert.equal(packageProblem(withSound(['notifications'])), undefined);
assert.ok(packageProblem(withSound([]))?.includes('notifications'), 'a sound needs the notifications permission');
assert.ok(packageProblem(withSound(['notifications'], Buffer.concat([mp3(1)]))), 'bytes must match the extension');
assert.deepEqual(reviewProblems(withSound(['notifications'])), []);
assert.ok(reviewProblems(withSound(['notifications'], Buffer.concat([wav(1), Buffer.from('MZ')]))).length);
assert.equal(packageProblem(widget({ settings: [{ key: 'adhan', title: { en: 'Adhan' }, audio: true }] })), undefined);
assert.ok(packageProblem(widget({ settings: [{ key: 'adhan', title: { en: 'Adhan' }, audio: true, toggle: true }] })));

// Real files, where macOS can make them.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
try {
  const dir = mkdtempSync(tmpdir() + '/sound-');
  writeFileSync(dir + '/a.wav', wav(3));
  execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', dir + '/a.wav', dir + '/a.m4a']);
  assert.equal(audioProblem('a.m4a', readFileSync(dir + '/a.m4a')), undefined, 'an M4A from afconvert');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
console.log('plugin rules agree');
