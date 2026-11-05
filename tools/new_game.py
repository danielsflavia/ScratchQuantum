#!/usr/bin/env python3
"""
new_game.py - start a new game from the template.

    python3 tools/new_game.py quantum_encryption_1 "Quantum Encryption 1"

Creates games/<id>/ with extension.js and lessons.json, and adds the game to games/manifest.json.
The extension id is the game id without underscores (quantumencryption1). Then:
  1. write the lessons in games/<id>/lessons.json (keep each line under about 330 characters)
  2. add the game's blocks in games/<id>/extension.js
  3. build or save the Scratch project as games/<id>/project.sb3
  4. python3 tools/sync_games.py   (installs everything, adds the game to the Quantum Games menu)
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAMES = os.path.join(ROOT, 'games')

if len(sys.argv) < 3:
    sys.exit('Usage: python3 tools/new_game.py <game_id> "<Title>"')
game_id, title = sys.argv[1], sys.argv[2]
if not re.fullmatch(r'[a-z][a-z0-9_]*', game_id):
    sys.exit('STOPPED: the game id must be lowercase letters, numbers and underscores, e.g. quantum_encryption_1')

manifest_path = os.path.join(GAMES, 'manifest.json')
manifest = json.load(open(manifest_path))
if any(g['id'] == game_id for g in manifest['games']):
    sys.exit('STOPPED: a game with id %s already exists in games/manifest.json' % game_id)
folder = os.path.join(GAMES, game_id)
if os.path.exists(folder):
    sys.exit('STOPPED: games/%s already exists' % game_id)

ext_id = game_id.replace('_', '')
cls = 'Scratch3' + ''.join(p.capitalize() for p in game_id.split('_')) + 'Blocks'
icon = re.search(r"const blockIconURI = '([^']+)';",
                 open(os.path.join(GAMES, 'quantum_tutorial_1', 'extension.js')).read()).group(1)

template = open(os.path.join(GAMES, '_template', 'extension.js')).read()
template = (template.replace('__CLASS__', cls).replace('__EXT_ID__', ext_id)
            .replace('__TITLE__', title.replace("'", "\\'")).replace('__ICON__', icon))
os.makedirs(folder)
open(os.path.join(folder, 'extension.js'), 'w').write(template)
json.dump(["", "Write the first lesson here. (Press SPACE)"], open(os.path.join(folder, 'lessons.json'), 'w'), indent=2)
open(os.path.join(folder, 'lessons.json'), 'a').write('\n')

manifest['games'].append({
    'id': game_id, 'title': title, 'description': 'TODO: one sentence for the menu.',
    'folder': game_id, 'project': game_id + '.sb3',
    'extension': {'id': ext_id, 'folder': 'scratch3_' + ext_id, 'name': title,
                  'description': 'TODO: one sentence for the Extensions picker.'}
})
json.dump(manifest, open(manifest_path, 'w'), indent=4)
open(manifest_path, 'a').write('\n')

print('Created games/%s/ (extension id: %s) and added it to games/manifest.json.' % (game_id, ext_id))
print('Next: edit lessons.json and extension.js, put the Scratch project at games/%s/project.sb3,' % game_id)
print('fill in the two TODO descriptions in manifest.json, then run: python3 tools/sync_games.py')
