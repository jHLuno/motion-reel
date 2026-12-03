#!/usr/bin/env python3
"""Check the chosen fonts exist and can draw the words of this reel, or search installed fonts.

    python3 scripts/style_check.py PROJECT_DIR [--text "Привет, мир"]   # roles from PROJECT/style.json
    python3 scripts/style_check.py --find didot [--text "Привет"]       # installed faces matching a name

Characters are taken from --text, else from the transcript (analysis/program_words.json) and edl.json.
A missing glyph would render as a blank or a substitute font, so treat MISS as a blocker.
"""
import argparse
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fontmetrics import coverage, installed  # noqa: E402

DEFAULTS = dict(anton='Anton-Regular', serif='Didot-Bold', didot='Didot', sub='HelveticaNeue-Medium')
ROLES = dict(anton='display (big words)', serif='accent (soft half of a phrase)', didot='thin accent', sub='subtitles and labels')


def read(path):
    if os.path.exists(path):
        with open(path, encoding='utf-8') as fh:
            return json.load(fh)
    return None


def missing(chars, path, index):
    have = coverage(path, index)
    return ''.join(sorted(c for c in chars if ord(c) not in have))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('project', nargs='?')
    ap.add_argument('--text', default='')
    ap.add_argument('--find')
    a = ap.parse_args()
    P = a.project or '.'
    style = read(os.path.join(P, 'style.json')) or {}
    extra = [os.path.expanduser(f if os.path.isabs(os.path.expanduser(f)) else os.path.join(P, f)) for f in style.get('font_files') or []]
    text = a.text
    if not text:
        text = ' '.join(str(w.get('w') or w.get('word') or '') for w in read(os.path.join(P, 'analysis', 'program_words.json')) or [])
        text += ' '.join(t.get('text', '') for t in (read(os.path.join(P, 'edl.json')) or {}).get('text', []))
    chars = set(text + text.upper()) - set(' \n\t\r')
    if a.find:
        seen = set()
        for f, i, face in installed(extra):
            ps = face.get('ps') or ''
            if a.find.lower() in ps.lower() and ps not in seen:
                seen.add(ps)
                m = missing(chars, f, i)
                print('%-40s %s %s' % (ps, 'MISS ' + m[:30] if m else 'ok  ', f))
        return 0 if seen else 1
    if not chars:
        print('no text to check yet: pass --text "sample in the reel language"')
        return 2
    found = {}
    for f, i, face in installed(extra):
        found.setdefault(face.get('ps'), (f, i))
    bad = 0
    used = {t.get('font') for t in (read(os.path.join(P, 'edl.json')) or {}).get('text', [])}    # empty before the EDL
    for role, ps in dict(DEFAULTS, **(style.get('fonts') or {})).items():
        unused = bool(used) and role not in used
        m = missing(chars, *found[ps]) if ps in found else ''
        problem = 'not installed (add its file to "font_files")' if ps not in found else ('no glyphs for: ' + m[:40] if m else '')
        state = 'ok  ' if not problem else ('warn' if unused else 'MISS')
        bad += state == 'MISS'
        print('%s %-6s %-28s %s%s%s' % (state, role, ps, ROLES.get(role, ''), '  ' + problem if problem else '',
                                        '  (role not used in edl.json)' if problem and unused else ''))
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
