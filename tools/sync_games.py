#!/usr/bin/env python3
"""
sync_games.py - install every game listed in games/manifest.json.

Run from the repo root (~/Desktop/scratch-gui-new):
    python3 tools/sync_games.py            # install / update everything
    python3 tools/sync_games.py --check    # only report what would change

For each game in the manifest it:
  * copies games/_shared/*.js        -> scratch-vm/src/extensions/quantum_common/
  * copies the game's extension      -> scratch-vm/src/extensions/scratch3_<id>/index.js (+ lessons.json)
  * registers the extension in scratch-vm's extension-manager.js and the GUI's Extensions picker
  * copies the game's project.sb3    -> scratch-gui-develop/projects/
  * writes scratch-gui-develop/projects/games.json (the in-editor "Quantum Games" menu list)
  * mirrors scratch-vm changes into scratch-vm-changes/ (scratch-vm is the official repo, so this
    mirror is what gets committed)
Games marked "legacy": true (the first ball sorting game) are only listed in the menu; their files
are never touched. Backups of edited files are saved as *.bak the first time.

If something is not as expected it prints "STOPPED:" and changes nothing.
"""
import json
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAMES = os.path.join(ROOT, 'games')
VM = os.path.join(ROOT, 'scratch-vm')
GUI = os.path.join(ROOT, 'scratch-gui-develop')
MIRROR = os.path.join(ROOT, 'scratch-vm-changes')
EXT_DIR = os.path.join(VM, 'src', 'extensions')
MANAGER = os.path.join(VM, 'src', 'extension-support', 'extension-manager.js')
PICKER = os.path.join(GUI, 'src', 'lib', 'libraries', 'extensions', 'index.jsx')
PROJECTS = os.path.join(GUI, 'projects')
CHECK = '--check' in sys.argv
changes = []


def die(msg):
    print('\nSTOPPED: ' + msg)
    print('Nothing was changed. Paste this message to Claude.')
    sys.exit(1)


def note(msg):
    changes.append(msg)
    print(('would: ' if CHECK else '') + msg)


def read(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def write(p, text):
    if CHECK:
        return
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        f.write(text)


def copy(src, dst):
    if os.path.exists(dst) and open(src, 'rb').read() == open(dst, 'rb').read():
        return
    note('copy %s -> %s' % (os.path.relpath(src, ROOT), os.path.relpath(dst, ROOT)))
    if not CHECK:
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(src, dst)


def backup(p):
    if not CHECK and not os.path.exists(p + '.bak'):
        shutil.copy2(p, p + '.bak')


# ---------------------------------------------------------------- load + check
for p in (GAMES, VM, GUI, MANAGER, PICKER):
    if not os.path.exists(p):
        die('missing ' + p)
manifest = json.load(open(os.path.join(GAMES, 'manifest.json')))
games = manifest.get('games', [])
seen = set()
for g in games:
    for key in ('id', 'title', 'project'):
        if not g.get(key):
            die('a game in manifest.json is missing "%s": %s' % (key, g))
    if g['id'] in seen:
        die('duplicate game id in manifest.json: ' + g['id'])
    seen.add(g['id'])
    if g.get('legacy'):
        if not os.path.exists(os.path.join(PROJECTS, g['project'])):
            die('legacy game %s: %s not found in scratch-gui-develop/projects/' % (g['id'], g['project']))
        continue
    folder = os.path.join(GAMES, g.get('folder', g['id']))
    if not os.path.exists(os.path.join(folder, 'project.sb3')):
        die('%s: missing project.sb3 in games/%s/' % (g['id'], g.get('folder', g['id'])))
    ext = g.get('extension')
    if ext and not os.path.exists(os.path.join(folder, 'extension.js')):
        die('%s: missing extension.js in games/%s/' % (g['id'], g.get('folder', g['id'])))

# ------------------------------------------------------------ shared + games
shared = os.path.join(GAMES, '_shared')
for name in sorted(os.listdir(shared)):
    if name.endswith('.js'):
        copy(os.path.join(shared, name), os.path.join(EXT_DIR, 'quantum_common', name))
        copy(os.path.join(shared, name), os.path.join(MIRROR, 'quantum_common', name))

extensions = []
for g in games:
    if g.get('legacy'):
        continue
    folder = os.path.join(GAMES, g.get('folder', g['id']))
    copy(os.path.join(folder, 'project.sb3'), os.path.join(PROJECTS, g['project']))
    ext = g.get('extension')
    if not ext:
        continue
    extensions.append(ext)
    for src_name, dst_name in (('extension.js', 'index.js'), ('lessons.json', 'lessons.json')):
        src = os.path.join(folder, src_name)
        if os.path.exists(src):
            copy(src, os.path.join(EXT_DIR, ext['folder'], dst_name))
            copy(src, os.path.join(MIRROR, ext['folder'], dst_name))

# ----------------------------------------------------- extension-manager.js
mgr = read(MANAGER)
mgr_new = mgr
for ext in extensions:
    if re.search(r'^[ \t]*' + re.escape(ext['id']) + r':', mgr_new, re.M):
        continue
    lines = list(re.finditer(r"^([ \t]*)[a-z0-9]+: \(\) => require\('\.\./extensions/scratch3_quantum[a-z0-9_]*'\)[ \t]*,?[ \t]*$",
                             mgr_new, re.M))
    if not lines:
        die("could not find an existing quantum line like  quantum: () => require('../extensions/scratch3_quantum')"
            " in extension-manager.js")
    last = lines[-1]
    indent = last.group(1)
    text = last.group(0)
    if not text.rstrip().endswith(','):
        mgr_new = mgr_new[:last.end()] + ',' + mgr_new[last.end():]
        last_end = last.end() + 1
    else:
        last_end = last.end()
    new_line = "\n%s%s: () => require('../extensions/%s')," % (indent, ext['id'], ext['folder'])
    mgr_new = mgr_new[:last_end] + new_line + mgr_new[last_end:]
    note('register %s in extension-manager.js' % ext['id'])

# --------------------------------------------------------------- picker
picker = read(PICKER)
picker_new = picker


def picker_block(ind, ext):
    i2, i3, i4 = ind + '    ', ind + '        ', ind + '            '
    name, desc, eid = ext['name'], ext.get('description', ext['name']), ext['id']
    return (
        f"{ind}{{\n{i2}name: (\n{i3}<FormattedMessage\n"
        f"{i4}defaultMessage=\"{name}\"\n"
        f"{i4}description=\"Name for the '{name}' extension\"\n"
        f"{i4}id=\"gui.extension.{eid}.name\"\n{i3}/>\n{i2}),\n"
        f"{i2}extensionId: '{eid}',\n"
        f"{i2}iconURL: quantumIconURL,\n"
        f"{i2}insetIconURL: quantumInsetIconURL,\n"
        f"{i2}description: (\n{i3}<FormattedMessage\n"
        f"{i4}defaultMessage=\"{desc}\"\n"
        f"{i4}description=\"Description for the '{name}' extension\"\n"
        f"{i4}id=\"gui.extension.{eid}.description\"\n{i3}/>\n{i2}),\n"
        f"{i2}featured: true\n{ind}}},\n"
    )


for ext in extensions:
    if "extensionId: '%s'" % ext['id'] in picker_new:
        continue
    ms = list(re.finditer(r"extensionId: 'quantum[a-z0-9_]*'", picker_new))
    if not ms:
        die("could not find an existing quantum block in the Extensions picker (index.jsx)")
    m = ms[-1]
    starts = list(re.finditer(r"\n([ \t]*)\{\n[ \t]*name: \(", picker_new[:m.start()]))
    if not starts:
        die("could not find the start of the quantum block in index.jsx")
    ind = starts[-1].group(1)
    end = re.compile(r"\n" + re.escape(ind) + r"\},?[ \t]*\n").search(picker_new, m.end())
    if not end:
        die("could not find the end of the quantum block in index.jsx")
    insert_at = end.end()
    if "}," not in end.group(0):  # last block had no comma
        picker_new = picker_new[:end.start()] + "\n" + ind + "},\n" + picker_new[end.end():]
        insert_at = end.start() + len("\n" + ind + "},\n")
    picker_new = picker_new[:insert_at] + picker_block(ind, ext) + picker_new[insert_at:]
    note('add %s to the Extensions picker' % ext['id'])

# --------------------------------------------------------------- write
if mgr_new != mgr:
    backup(MANAGER)
    write(MANAGER, mgr_new)
if picker_new != picker:
    backup(PICKER)
    write(PICKER, picker_new)
if not CHECK:
    mirror_mgr = os.path.join(MIRROR, 'extension-manager.js')
    if not os.path.exists(mirror_mgr) or read(mirror_mgr) != read(MANAGER):
        note('mirror extension-manager.js -> scratch-vm-changes/')
        os.makedirs(MIRROR, exist_ok=True)
        shutil.copy2(MANAGER, mirror_mgr)

# menu list for the editor
menu = {'games': [{'id': g['id'], 'title': g['title'], 'description': g.get('description', ''),
                   'file': g['project']} for g in games]}
menu_text = json.dumps(menu, indent=4) + '\n'
menu_path = os.path.join(PROJECTS, 'games.json')
if not os.path.exists(menu_path) or read(menu_path) != menu_text:
    note('write scratch-gui-develop/projects/games.json (%d games)' % len(games))
    write(menu_path, menu_text)

print('\n%s. %d change(s).' % ('Check finished' if CHECK else 'Done', len(changes)))
if not CHECK:
    print('Restart the editor (Ctrl+C, then ./start.sh or npm start) so the build picks up the changes.')
