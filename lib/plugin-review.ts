// What the gallery refuses on top of Masa's own rules (plugin-rules.ts), to keep malware and backdoors out. Masa
// already runs a script with no network or files and only the data it asks for; these rules make sure a reviewer can
// read every script, that it asks for nothing it doesn't use, and that no file hides anything. The build refuses a
// plugin with any of them (scripts/build.mjs) and the checker on /plugins lists them. Nothing here runs the script.
import { audioProblem } from './audio-review.ts';
import { assetKind, isAudio } from './plugin-rules.ts';

/** Words a plugin script has no use for: reaching outside the sandbox, building code from strings, or hiding it. */
const FORBIDDEN: [RegExp, string][] = [
  [/\beval\b|\bFunction\s*\(/, 'builds code from text (eval or Function)'],
  [/constructor|__proto__|prototype|getPrototypeOf|setPrototypeOf|defineProperty|\bReflect\b|\bProxy\b/, 'reaches into objects’ prototypes or constructors'],
  [/\bglobalThis\b|\bthis\b/, 'reaches for the global object'],
  [/\bimport\s*\(|\bimportScripts\b|\brequire\s*\(/, 'loads other code'],
  [/\bfetch\b|XMLHttpRequest|WebSocket|EventSource|sendBeacon|\bpostMessage\b|\bWorker\b/, 'tries to reach the network or another process'],
  [/\batob\b|\bbtoa\b|fromCharCode|fromCodePoint|\bunescape\b|\bdecodeURI(Component)?\b|\bescape\s*\(/, 'decodes hidden text'],
  [/\bsetTimeout\b|\bsetInterval\b|\bqueueMicrotask\b/, 'schedules work (Masa renders once and stops)'],
  [/\bwith\s*\(|\bdebugger\b/, 'uses with or debugger'],
  [/while\s*\(\s*(true|1|!0)\s*\)|for\s*\(\s*;\s*;\s*\)/, 'has a loop that never ends'],
  [/\\x[0-9a-fA-F]{2}|\\u\{?[0-9a-fA-F]{4}/, 'hides characters behind \\x or \\u escapes']
];
/** Bidirectional controls and invisible characters: text that reads differently from what runs (Trojan Source). */
const INVISIBLE = /[​-‏‪-‮⁠-⁩﻿]/;
/** Sites Masa needs to update and to be checked by macOS: a plugin that blocks them would keep a bad version in place. */
const PROTECTED = /(^|\.)(lazycatlabs\.com|apple\.com|icloud\.com|github\.com)$/;
/** Data each permission gives, and the word a script uses to read it. */
const READS: Record<string, RegExp> = { agents: /\bagents\b/, focus: /\bfocus\b/, focusDetails: /\b(task|project)\b/, insights: /\binsights\b/, notifications: /\bnotifications\b/,
  prayerTimes: /\bprayerTimes\b/, internet: /\bweb\b/ };

const strings = (value: unknown): string[] =>
  typeof value === 'string' ? [value] : Array.isArray(value) ? value.flatMap(strings)
    : value && typeof value === 'object' ? Object.entries(value).flatMap(([k, v]) => [k, ...strings(v)]) : [];

function scriptProblems(script: string, permissions: string[]): string[] {
  const found = FORBIDDEN.filter(([pattern]) => pattern.test(script)).map(([, why]) => `The script ${why}.`);
  const lines = script.split('\n');
  if (lines.some((l) => l.length > 160) || (script.length > 400 && lines.length < 4)) found.push('The script looks minified: lines up to 160 characters, so a reviewer can read it.');
  if (/[A-Za-z0-9+/=]{120,}/.test(script)) found.push('The script holds a long encoded blob.');
  for (const permission of permissions) {
    const reads = permission.startsWith('settings.') ? new RegExp(`\\b${permission.slice('settings.'.length)}\\b`) : READS[permission];
    if (reads && !reads.test(script)) found.push(`It asks for ${permission} but the script never uses it.`);
  }
  return found;
}

const bytes = (base64: string) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
/** Whether a picture ends where its format says it does: nothing tucked in after it (a polyglot file). */
function endsClean(name: string, data: Uint8Array): boolean {
  if (assetKind(name) !== 'png' && assetKind(name) !== 'jpg') return true;
  const tail = [...data.slice(-12)];
  if (name.endsWith('.png')) return tail.join() === [0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82].join();
  return tail[10] === 0xff && tail[11] === 0xd9;
}

/** Why the gallery would refuse a package Masa accepts; empty when a reviewer can go ahead. */
export function reviewProblems(p: any): string[] {
  const found: string[] = [];
  if (strings(p).some((s) => INVISIBLE.test(s))) found.push('It has invisible or direction-changing characters, which can make text read differently from what it does.');
  const blocked = (p.blockedSites ?? []).filter((s: string) => PROTECTED.test(s));
  if (blocked.length) found.push(`It blocks ${blocked.join(', ')}, which Masa or macOS need to stay up to date.`);
  if (typeof p.widget?.script === 'string') found.push(...scriptProblems(p.widget.script, p.widget.permissions ?? []));
  for (const [name, base64] of Object.entries(p.assets ?? {})) {
    try {
      const data = bytes(base64 as string);
      if (isAudio(name)) {
        const problem = audioProblem(name, data);
        if (problem) found.push(problem);
      } else if (!endsClean(name, data)) found.push(`assets["${name}"] has data after the end of the picture.`);
    } catch { /* plugin-rules.ts reports it */ }
  }
  return found;
}
