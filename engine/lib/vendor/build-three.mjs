#!/usr/bin/env node
// build-three.mjs: turns the pinned three.js ES-module build plus a few addons into ONE classic script (three.js here)
// that sets window.THREE. Why: the engine loads classic <script>s so index.html works straight from file:// in any
// browser; ES modules over file:// are blocked by Chrome's CORS rules outside the renderer.
//
//   node build-three.mjs [version]     downloads from cdn.jsdelivr.net and rewrites three.js (default: VERSION below)
//
// Addons land on THREE too: THREE.RoomEnvironment, THREE.GLTFLoader, THREE.RoundedBoxGeometry,
// THREE.BufferGeometryUtils.*, THREE.SkeletonUtils.*. Add one by listing it in ADDONS (its imports must come from
// 'three' or from another listed addon).
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = process.argv[2] || '0.186.1';
const CDN = `https://cdn.jsdelivr.net/npm/three@${VERSION}`;
const ADDONS = [ // [path, namespace or null (exports go straight onto THREE)]
  ['examples/jsm/utils/BufferGeometryUtils.js', 'BufferGeometryUtils'],
  ['examples/jsm/utils/SkeletonUtils.js', 'SkeletonUtils'],
  ['examples/jsm/environments/RoomEnvironment.js', null],
  ['examples/jsm/geometries/RoundedBoxGeometry.js', null],
  ['examples/jsm/loaders/GLTFLoader.js', null],
];
const get = async p => { const r = await fetch(`${CDN}/${p}`); if (!r.ok) throw new Error(`${p}: HTTP ${r.status}`); return r.text(); };

// `a as b, c` -> [['a','b'],['c','c']]
const specs = s => s.split(',').map(x => x.trim()).filter(Boolean).map(x => { const m = x.split(/\s+as\s+/); return [m[0], m[1] || m[0]]; });
// import {a as b} from 'x'  ->  const {a: b} = <src>;
function rewrite(code, resolveFrom) {
  code = code.replace(/^\s*\*.*@three_import.*$/gm, ''); // doc comments that show import lines
  code = code.replace(/import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["'];?/g, (_, list, from) =>
    `const {${specs(list).map(([a, b]) => a === b ? a : `${a}: ${b}`).join(', ')}} = ${resolveFrom(from)};`);
  code = code.replace(/export\s*\{[^}]*\}\s*from\s*["'][^"']+["'];?/g, ''); // re-exports: THREE merges core anyway
  const exp = []; code = code.replace(/export\s*\{([^}]*)\};?/g, (_, list) => { exp.push(...specs(list)); return ''; });
  if (/^\s*(import|export)\b/m.test(code)) throw new Error('unhandled import/export form');
  return { code, exp };
}
const wrap = ({ code, exp }) => `(() => {\n${code}\nreturn {${exp.map(([a, b]) => `${JSON.stringify(b)}: ${a}`).join(', ')}};\n})()`;

const strip = s => s.replace(/\/\/# sourceMappingURL=.*$/m, '');
const core = rewrite(strip(await get('build/three.core.min.js')), f => { throw new Error('core imports ' + f); });
const mod = rewrite(strip(await get('build/three.module.min.js')), f => { if (!/three\.core/.test(f)) throw new Error('module imports ' + f); return '__core'; });
let out = `/* three.js r${VERSION.split('.')[1]} (npm three@${VERSION}), MIT licence: see LICENSE. Built by build-three.mjs from\n` +
  ` ${CDN}/build/three.core.min.js + three.module.min.js and addons; do not edit, re-run the script. */\n` +
  `(() => {\nconst __core = ${wrap(core)};\nconst THREE = Object.assign({}, __core, ${wrap(mod)});\n`;
for (const [p, ns] of ADDONS) {
  const r = rewrite(await get(p), f => {
    if (f === 'three') return 'THREE';
    const hit = ADDONS.find(([q]) => q.endsWith(f.replace(/^\.\.?\//, '').replace(/^\.\.\//, '')));
    if (!hit || !hit[1]) throw new Error(`${p} imports ${f}: add it to ADDONS with a namespace`); return `THREE.${hit[1]}`;
  });
  out += `// ${p}\n` + (ns ? `THREE.${ns} = ${wrap(r)};\n` : `Object.assign(THREE, ${wrap(r)});\n`);
}
out += `THREE.VERSION_PINNED = ${JSON.stringify(VERSION)};\nwindow.THREE = THREE;\n})();\n`;
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, 'three.js'), out);
writeFileSync(join(here, 'LICENSE'), await get('LICENSE'));
console.log(`three.js: three@${VERSION}, ${(out.length / 1024).toFixed(0)} KB`);
