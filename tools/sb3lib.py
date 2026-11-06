"""
sb3lib.py - small helpers for generating Scratch 3 project files (.sb3) from Python.

A game's games/<id>/build_project.py imports this, describes sprites with these helpers,
and calls write_sb3(). Blocks are plain dicts; every block helper returns the new block's id.

    import os, sys
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', 'tools'))
    import sb3lib as S

Notes
  * A block's opcode for an extension block is "<extension id>_<opcode>", e.g. quantumcoinflip_lastResult.
  * Scratch coordinates: x -240..240 (left to right), y -180..180 (bottom to top).
    Backdrop/costume SVGs are 480x360 pixels with y pointing DOWN.
  * Always call fix_parents(blocks) once a sprite's block dict is complete.
"""
import hashlib
import itertools
import json
import zipfile

_counter = itertools.count(1)
assets = {}


def nid(prefix='blk'):
    return f'{prefix}{next(_counter)}'


# ------------------------------------------------------------------ blocks
def blk(blocks, opcode, inputs=None, fields=None, shadow=False, mutation=None):
    bid = nid()
    blocks[bid] = {'opcode': opcode, 'next': None, 'parent': None, 'inputs': inputs or {},
                   'fields': fields or {}, 'shadow': shadow, 'topLevel': False}
    if mutation:
        blocks[bid]['mutation'] = mutation
    return bid


def chain(blocks, ids):
    """Link blocks one after another; returns the first id."""
    for a, b in zip(ids, ids[1:]):
        blocks[a]['next'] = b
    return ids[0]


def top(blocks, bid, x, y):
    blocks[bid]['topLevel'] = True
    blocks[bid]['x'] = x
    blocks[bid]['y'] = y


def fix_parents(blocks):
    for bid, b in blocks.items():
        if b['next']:
            blocks[b['next']]['parent'] = bid
        for val in b['inputs'].values():
            for item in val[1:]:
                if isinstance(item, str) and item in blocks:
                    blocks[item]['parent'] = bid


def script(blocks, hat, body, x=20, y=20):
    """hat + a list of block ids -> a finished top-level script. Returns the hat id."""
    chain(blocks, [hat] + list(body))
    top(blocks, hat, x, y)
    return hat


# ------------------------------------------------------------------ inputs
def num(v, t=4):
    """A typed literal for a number input (4 = number, 6 = positive int, 10 = text)."""
    return [1, [t, str(v)]]


def text(v):
    return [1, [10, str(v)]]


def slot(block_id, default=None):
    """A reporter dropped into an input slot."""
    return [3, block_id, default or [10, '']]


def cond(block_id):
    """A boolean block used as a condition."""
    return [2, block_id]


def sub(block_id):
    """A stack of blocks inside a C-block."""
    return [2, block_id]


# ------------------------------------------------------------------ variables / messages
def var_get(b, name, vid):
    return blk(b, 'data_variable', fields={'VARIABLE': [name, vid]})


def set_var(b, name, vid, value):
    return blk(b, 'data_setvariableto', {'VALUE': [1, [10, str(value)]]}, {'VARIABLE': [name, vid]})


def change_var(b, name, vid, value=1):
    return blk(b, 'data_changevariableby', {'VALUE': num(value)}, {'VARIABLE': [name, vid]})


def broadcast(b, name, bid):
    return blk(b, 'event_broadcast', {'BROADCAST_INPUT': [1, [11, name, bid]]})


def broadcast_wait(b, name, bid):
    return blk(b, 'event_broadcastandwait', {'BROADCAST_INPUT': [1, [11, name, bid]]})


def when_receive(b, name, bid):
    return blk(b, 'event_whenbroadcastreceived', fields={'BROADCAST_OPTION': [name, bid]})


def when_flag(b):
    return blk(b, 'event_whenflagclicked')


def when_clicked(b):
    return blk(b, 'event_whenthisspriteclicked')


# ------------------------------------------------------------------ control / operators
def wait(b, secs):
    return blk(b, 'control_wait', {'DURATION': num(secs)})


def wait_until(b, condition):
    return blk(b, 'control_wait_until', {'CONDITION': cond(condition)})


def repeat(b, times, body):
    return blk(b, 'control_repeat', {'TIMES': times if isinstance(times, list) else num(times, 6),
                                     'SUBSTACK': sub(chain(b, body))})


def forever(b, body):
    return blk(b, 'control_forever', {'SUBSTACK': sub(chain(b, body))})


def if_(b, condition, body):
    return blk(b, 'control_if', {'CONDITION': cond(condition), 'SUBSTACK': sub(chain(b, body))})


def if_else(b, condition, body, else_body):
    return blk(b, 'control_if_else', {'CONDITION': cond(condition), 'SUBSTACK': sub(chain(b, body)),
                                      'SUBSTACK2': sub(chain(b, else_body))})


def stop_all(b):
    return blk(b, 'control_stop', fields={'STOP_OPTION': ['all', None]},
               mutation={'tagName': 'mutation', 'children': [], 'hasnext': 'false'})


def key_pressed(b, key='space'):
    menu = blk(b, 'sensing_keyoptions', fields={'KEY_OPTION': [key, None]}, shadow=True)
    return blk(b, 'sensing_keypressed', {'KEY_OPTION': [1, menu]})


def not_(b, condition):
    return blk(b, 'operator_not', {'OPERAND': cond(condition)})


def wait_for_key(b, key='space'):
    """Wait until the key is pressed AND released (one clean press). Returns a list of block ids."""
    return [wait_until(b, key_pressed(b, key)), wait_until(b, not_(b, key_pressed(b, key)))]


def equals(b, left, right):
    """left/right are inputs made with num/text/slot."""
    return blk(b, 'operator_equals', {'OPERAND1': left, 'OPERAND2': right})


def var_equals(b, name, vid, value):
    return equals(b, slot(var_get(b, name, vid), [10, '']), text(value))


# ------------------------------------------------------------------ looks
def say_for(b, message_input, secs):
    return blk(b, 'looks_sayforsecs', {'MESSAGE': message_input, 'SECS': num(secs)})


def say(b, message_input):
    return blk(b, 'looks_say', {'MESSAGE': message_input})


def set_size(b, percent):
    return blk(b, 'looks_setsizeto', {'SIZE': num(percent)})


def show(b):
    return blk(b, 'looks_show')


def hide(b):
    return blk(b, 'looks_hide')


def goto_xy(b, x, y):
    return blk(b, 'motion_gotoxy', {'X': num(x), 'Y': num(y)})


def switch_costume(b, name):
    """Switch to a costume by fixed name."""
    menu = blk(b, 'looks_costume', fields={'COSTUME': [name, None]}, shadow=True)
    return blk(b, 'looks_switchcostumeto', {'COSTUME': [1, menu]})


def switch_costume_to(b, reporter_id, fallback='x'):
    """Switch to the costume whose name a reporter block gives (e.g. 'heads')."""
    menu = blk(b, 'looks_costume', fields={'COSTUME': [fallback, None]}, shadow=True)
    return blk(b, 'looks_switchcostumeto', {'COSTUME': [3, reporter_id, menu]})


def switch_backdrop(b, name):
    menu = blk(b, 'looks_backdrops', fields={'BACKDROP': [name, None]}, shadow=True)
    return blk(b, 'looks_switchbackdropto', {'BACKDROP': [1, menu]})


# ------------------------------------------------------------------ art + targets
def add_asset(svg_text):
    data = svg_text.encode('utf-8')
    md5 = hashlib.md5(data).hexdigest()
    assets[f'{md5}.svg'] = data
    return md5


def costume(name, svg_text, cx, cy):
    md5 = add_asset(svg_text)
    return {'assetId': md5, 'name': name, 'md5ext': f'{md5}.svg', 'dataFormat': 'svg',
            'rotationCenterX': cx, 'rotationCenterY': cy}


def sprite(name, blocks, costumes, x=0, y=0, size=100, layer=1, visible=True, variables=None):
    fix_parents(blocks)
    return {'isStage': False, 'name': name, 'variables': variables or {}, 'lists': {},
            'broadcasts': {}, 'blocks': blocks, 'comments': {}, 'currentCostume': 0,
            'costumes': costumes, 'sounds': [], 'volume': 100, 'layerOrder': layer,
            'visible': visible, 'x': x, 'y': y, 'size': size, 'direction': 90,
            'draggable': False, 'rotationStyle': 'all around'}


def stage(blocks, backdrops, variables=None, broadcasts=None):
    fix_parents(blocks)
    return {'isStage': True, 'name': 'Stage', 'variables': variables or {}, 'lists': {},
            'broadcasts': broadcasts or {}, 'blocks': blocks, 'comments': {}, 'currentCostume': 0,
            'costumes': backdrops, 'sounds': [], 'volume': 100, 'layerOrder': 0, 'tempo': 60,
            'videoTransparency': 50, 'videoState': 'on', 'textToSpeechLanguage': None}


def monitor(vid, name, x, y, visible=True):
    """A variable readout on the stage. x, y are pixels from the stage's top-left corner."""
    return {'id': vid, 'mode': 'default', 'opcode': 'data_variable', 'params': {'VARIABLE': name},
            'spriteName': None, 'value': 0, 'width': 0, 'height': 0, 'x': x, 'y': y,
            'visible': visible, 'sliderMin': 0, 'sliderMax': 100, 'isDiscrete': True}


def write_sb3(path, targets, extensions, monitors=None):
    project = {'targets': targets, 'monitors': monitors or [], 'extensions': extensions,
               'meta': {'semver': '3.0.0', 'vm': '0.2.0', 'agent': 'ScratchQuantum sb3lib'}}
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('project.json', json.dumps(project))
        for name, data in assets.items():
            z.writestr(name, data)
    print('wrote', path)
    for t in targets:
        print(' ', t['name'], len(t['blocks']), 'blocks')
