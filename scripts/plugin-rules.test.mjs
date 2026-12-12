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
console.log('plugin rules agree');
