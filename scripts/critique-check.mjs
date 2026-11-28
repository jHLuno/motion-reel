#!/usr/bin/env node
// critique-check.mjs: decides whether the film is finished. Run it from the film's folder after every round:
//   node critique-check.mjs [CRITIQUE.md]
// Reads the bar from the first line of CRITIQUE.md ("bar: <id>: hook 8 · idea 8 · ...") and the last "Scores:" line.
// DONE (exit 0)     every line >= 8 and none more than 1 below the bar
// NOT DONE (exit 1) prints the open lines and how many rounds remain; keep going
// STOP (exit 2)     5 rounds done and still open: report the open lines to the user verbatim from this output
// A film is reported as finished only after DONE. Running out of time is not a reason to stop: say it, don't decide it.
import { readFileSync, existsSync } from 'node:fs';

const file = process.argv[2] || 'CRITIQUE.md';
if (!existsSync(file)) { console.log(`NOT DONE: no ${file} yet. Score round 1 first (references/critique.md).`); process.exit(1); }
const text = readFileSync(file, 'utf8');
const LINES = ['hook', 'idea', 'reference', 'composition', 'type', 'motion', 'rhythm', 'transitions', 'sound', 'finish'];
const parse = s => Object.fromEntries([...String(s).matchAll(/([a-z]+)\s+(\d+(?:\.\d+)?)/gi)].map(([, k, v]) => [k.toLowerCase(), +v]).filter(([k]) => LINES.includes(k)));
const head = text.split('\n')[0];
const barM = head.match(/bar:\s*([\w-]+)\s*:\s*(.*)$/i);
const bar = barM ? parse(barM[2]) : null;
const rounds = (text.match(/^##\s*Round\s+\d+/gmi) || []).length;
const scoreLines = [...text.matchAll(/^Scores:\s*(.*)$/gm)];
if (!bar || Object.keys(bar).length < LINES.length) { console.log('NOT DONE: the first line of CRITIQUE.md must name the bar and its 10 scores, e.g.\n# Critique: <film>   (bar: <library id>: hook 8 · idea 8 · reference 9 · composition 9 · type 9 · motion 9 · rhythm 9 · transitions 9 · sound 7 · finish 9)'); process.exit(1); }
if (!scoreLines.length) { console.log(`NOT DONE: no "Scores:" line yet (bar ${barM[1]}).`); process.exit(1); }
const last = parse(scoreLines[scoreLines.length - 1][1]);
const missing = LINES.filter(k => !(k in last));
if (missing.length) { console.log(`NOT DONE: the last Scores line lacks ${missing.join(', ')}.`); process.exit(1); }
const open = LINES.filter(k => last[k] < 8 || last[k] < bar[k] - 1).map(k => `${k} ${last[k]} (bar ${bar[k]}; need ${Math.max(8, bar[k] - 1)})`);
console.log(`bar ${barM[1]} · round ${rounds} of 5 · ${LINES.map(k => `${k} ${last[k]}/${bar[k]}`).join(' · ')}`);
if (!open.length) { console.log('DONE: every line 8+ and within 1 of the bar.'); process.exit(0); }
if (rounds >= 5) { console.log(`STOP after 5 rounds. Report these open lines to the user as they are:\n- ${open.join('\n- ')}`); process.exit(2); }
console.log(`NOT DONE: ${5 - rounds} round(s) left. Fix the worst three, re-render, re-score:\n- ${open.join('\n- ')}`);
process.exit(1);
