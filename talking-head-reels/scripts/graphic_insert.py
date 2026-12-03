#!/usr/bin/env python3
"""Hand one insert of the reel to the motion-reel skill as a graphic (chart, number, process, UI, comparison).

  python3 scripts/graphic_insert.py DIR --id growth --t0 12.32 --t1 14.08 [--layout full|split] [--what "revenue x3 in a year"]

Writes PROJECT/graphics/<id>/ with:
  insert.json   size, fps, duration, the reel's colours and font roles, the spoken words with times relative to the
                insert, and the zones the reel's own text uses (keep them calm in the graphic)
  insert.js     the same as window.INSERT, for motion-reel's index.html (load it before scene.js)
  assets/fonts/<role>.ttf   the reel's fonts as files (faces extracted from .ttc collections)
and prints the motion-reel commands and the EDL insert to paste once the graphic is rendered.
The graphic is rendered silent at the reel's size and fps; its sound cues go to the reel's SFX pass (cues.json).
"""
import argparse
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import die, load_json, project_config, save_json  # noqa: E402
import fontmetrics  # noqa: E402

DEFAULT_STYLE = {"accent": "#ED3B22", "text_color": "#FFFFFF", "ui_bg": "#161216", "bw_black": "#0E0C0E",
                 "bw_white": "#EDE6DE",
                 "fonts": {"anton": "Anton-Regular", "serif": "Didot-Bold", "didot": "Didot", "sub": "HelveticaNeue-Medium"}}
ROLES = {"anton": "display", "serif": "accent", "didot": "accent_thin", "sub": "text"}


def find_face(ps, extra):
    for f, i, face in fontmetrics.installed(extra):
        if face.get('ps') == ps:
            return f, i
    return None, None


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('project')
    ap.add_argument('--id', required=True)
    ap.add_argument('--t0', type=float, required=True, help='program seconds where the insert starts')
    ap.add_argument('--t1', type=float, required=True)
    ap.add_argument('--layout', choices=['full', 'split'], default='full')
    ap.add_argument('--what', default='', help='what the graphic must show, in one line')
    a = ap.parse_args()
    P = os.path.abspath(a.project)
    if a.t1 <= a.t0:
        die('--t1 must be after --t0')
    cfg = project_config(P)
    W, H, fps = int(cfg.get('W', 1080)), int(cfg.get('H', 1920)), cfg.get('fps', 25)
    h = H // 2 if a.layout == 'split' else H

    sp = os.path.join(P, 'style.json')
    style = dict(DEFAULT_STYLE, **(load_json(sp) if os.path.exists(sp) else {}))
    if not os.path.exists(sp):
        print('note: no style.json; using the default preset (editorial red)')

    words = []
    wp = os.path.join(P, 'analysis', 'program_words.json')
    if os.path.exists(wp):
        for w in load_json(wp):
            if w['e'] > a.t0 and w['s'] < a.t1:
                words.append(dict(w=w['w'].strip(), s=round(max(0.0, w['s'] - a.t0), 3), e=round(min(a.t1, w['e']) - a.t0, 3)))
    else:
        print('note: no analysis/program_words.json yet; run cut_pauses.py first for word times')

    G = os.path.join(P, 'graphics', a.id)
    os.makedirs(os.path.join(G, 'assets', 'fonts'), exist_ok=True)
    extra = [os.path.join(P, f) for f in style.get('font_files', [])]
    fonts, missing = {}, []
    for key, ps in style['fonts'].items():
        f, i = find_face(ps, extra)
        role = ROLES.get(key, key)
        if not f:
            missing.append(ps)
            continue
        dst = os.path.join(G, 'assets', 'fonts', role + '.ttf')
        if f.lower().endswith('.ttc'):
            tmp = os.path.join(G, 'assets', 'fonts', '_ttc')
            os.makedirs(tmp, exist_ok=True)
            src = fontmetrics.extract_faces(f, tmp).get(ps)
            if not src:
                missing.append(ps)
                continue
            shutil.move(src, dst)
            shutil.rmtree(tmp, ignore_errors=True)
        else:
            shutil.copyfile(f, dst)
        fonts[role] = {"file": 'assets/fonts/' + role + '.ttf', "family": 'reel-' + role, "ps": ps}

    # zones the reel's own text uses over this insert (style-guide.md): keep them calm and free of the graphic's type
    if a.layout == 'full':
        zones = {"big_word": [700, 1200], "subtitle": [1020, 1140], "bottom_fifth": [int(H * 0.8), H]}
    else:
        zones = {"seam_text": [h - 140, h]}
    ins = {"id": a.id, "t0": a.t0, "t1": a.t1, "layout": a.layout, "what": a.what,
           "width": W, "height": h, "fps": fps, "duration": round(a.t1 - a.t0, 3),
           "colors": {"accent": style['accent'], "text": style['text_color'], "ui_bg": style['ui_bg'],
                      "black": style['bw_black'], "white": style['bw_white']},
           "fonts": fonts, "words": words, "keep_clear_y": zones,
           "look": style.get('look', {}), "broll_color": bool(style.get('broll_color'))}
    save_json(ins, os.path.join(G, 'insert.json'))
    import json
    with open(os.path.join(G, 'insert.js'), 'w') as fh:
        fh.write('// generated by talking-head-reels/scripts/graphic_insert.py\nwindow.INSERT = %s;\n' % json.dumps(ins, ensure_ascii=False))

    fmt = '%dx%d' % (W, h)
    print('graphics/%s: %s %.2f s at %s fps, %d words, fonts %s' % (a.id, fmt, ins['duration'], fps, len(words), ', '.join(fonts) or 'none'))
    if missing:
        print('MISSING fonts (not found on this Mac): %s - the graphic falls back to its own fonts' % ', '.join(missing))
    print('\nNext (motion-reel, see its references/inserts.md):')
    print('  cd "%s" && cp -Rn ~/.agents/skills/motion-reel/engine/. .' % G)
    print('  # build scene.js from insert.json, then:')
    print('  node ~/.agents/skills/motion-reel/scripts/render.mjs --video   # -> out/%s-%s.mp4' % (a.id, fmt))
    print('\nEDL insert once rendered:')
    print('  {"id": "%s", "t0": %s, "t1": %s, "kind": "full", "layout": "%s", "trans": "cut",' % (a.id, a.t0, a.t1, a.layout))
    print('   "clips": [{"src": "graphics/%s/out/%s-%s.mp4", "raw": true, "zoom": [1, 1]}]}' % (a.id, a.id, fmt))


if __name__ == '__main__':
    main()
