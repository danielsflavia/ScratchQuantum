# Regenerates project.sb3 for this game:  python3 games/quantum_tutorial_1/build_project.py
# (the target color, lesson count and layout are set in the constants and build_*_blocks functions below)
import hashlib
import itertools
import json
import os
import zipfile

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_FILE = os.path.join(OUT_DIR, 'project.sb3')

counter = itertools.count(1)


def nid(prefix='blk'):
    return f'{prefix}{next(counter)}'


# ---- ids for variables and broadcasts -------------------------------------
MY = 'var_myIndex'
CS = 'var_classical_steps'
QS = 'var_quantum_steps'
BC_RESET = 'bc_reset'
BC_CLASSICAL = 'bc_classical'
BC_QUANTUM = 'bc_quantum'


# ---- tiny block-building helpers ------------------------------------------
def blk(blocks, opcode, inputs=None, fields=None, shadow=False):
    bid = nid()
    blocks[bid] = {
        'opcode': opcode,
        'next': None,
        'parent': None,
        'inputs': inputs or {},
        'fields': fields or {},
        'shadow': shadow,
        'topLevel': False,
    }
    return bid


def chain(blocks, ids):
    for a, b in zip(ids, ids[1:]):
        blocks[a]['next'] = b
    return ids[0]


def top(blocks, bid, x, y):
    blocks[bid]['topLevel'] = True
    blocks[bid]['x'] = x
    blocks[bid]['y'] = y


def fix_parents(blocks):
    """Set every block's parent from the next/input links."""
    for bid, b in blocks.items():
        if b['next']:
            blocks[b['next']]['parent'] = bid
        for val in b['inputs'].values():
            for item in val[1:]:
                if isinstance(item, str) and item in blocks:
                    blocks[item]['parent'] = bid


def num(v, t=4):
    return [1, [t, str(v)]]


def slot(block_id, default=None):
    """A reporter dropped into a number/text slot (shadow primitive behind it)."""
    return [3, block_id, default or [4, '0']]


def var_get(blocks, name, vid):
    return blk(blocks, 'data_variable', fields={'VARIABLE': [name, vid]})


def x_for_index(blocks, index_block_fn):
    """((index * 30) - 255) where index comes from index_block_fn()."""
    mul = blk(blocks, 'operator_multiply',
              {'NUM1': slot(index_block_fn(), [4, '']), 'NUM2': num(30)})
    return blk(blocks, 'operator_subtract',
               {'NUM1': slot(mul, [4, '']), 'NUM2': num(255)})


def my_index(blocks):
    return lambda: var_get(blocks, 'myIndex', MY)


def found_position(blocks):
    def make():
        return blk(blocks, 'quantumtutorial1_foundPosition',
                   {'INDEX': slot(var_get(blocks, 'myIndex', MY), [4, '1'])})
    return make


def goto_row(blocks):
    sub = x_for_index(blocks, my_index(blocks))
    return blk(blocks, 'motion_gotoxy', {'X': slot(sub), 'Y': num(100)})


def broadcast_input(name, bid):
    return [1, [11, name, bid]]


def if_found_then_glide(blocks, secs):
    cond = blk(blocks, 'operator_gt', {
        'OPERAND1': slot(found_position(blocks)(), [10, '']),
        'OPERAND2': num(0, 10),
    })
    sub = x_for_index(blocks, found_position(blocks))
    glide = blk(blocks, 'motion_glidesecstoxy',
                {'SECS': num(secs), 'X': slot(sub), 'Y': num(-80)})
    return blk(blocks, 'control_if',
               {'CONDITION': [2, cond], 'SUBSTACK': [2, glide]})


# ---- extra ids --------------------------------------------------------------
YS = 'var_your_steps'
FD = 'var_found'
SM = 'var_student_mode'
DN = 'var_done'
LS = 'var_lesson'
BC_STUDENT = 'bc_student'
BC_STUDENTDONE = 'bc_studentdone'
BC_RESULTS = 'bc_results'
TARGET = 'red'


def color_menu(b, color=TARGET):
    return blk(b, 'quantumtutorial1_menu_colors', fields={'colors': [color, None]},
               shadow=True)


def kb_space(b):
    menu = blk(b, 'sensing_keyoptions', fields={'KEY_OPTION': ['space', None]},
               shadow=True)
    return blk(b, 'sensing_keypressed', {'KEY_OPTION': [1, menu]})


def lesson(b, n_input):
    return blk(b, 'quantumtutorial1_lessonText', {'NUMBER': n_input})


def set_var(b, name, vid, value):
    return blk(b, 'data_setvariableto', {'VALUE': [1, [10, str(value)]]},
               {'VARIABLE': [name, vid]})


def change_var(b, name, vid, value=1):
    return blk(b, 'data_changevariableby', {'VALUE': num(value)},
               {'VARIABLE': [name, vid]})


def broadcast(b, name, bid):
    return blk(b, 'event_broadcast', {'BROADCAST_INPUT': broadcast_input(name, bid)})


def broadcast_wait(b, name, bid):
    return blk(b, 'event_broadcastandwait',
               {'BROADCAST_INPUT': broadcast_input(name, bid)})


def when_receive(b, name, bid):
    return blk(b, 'event_whenbroadcastreceived',
               fields={'BROADCAST_OPTION': [name, bid]})


def clone_all(b):
    change = change_var(b, 'myIndex', MY)
    menu = blk(b, 'control_create_clone_of_menu',
               fields={'CLONE_OPTION': ['_myself_', None]}, shadow=True)
    clone = blk(b, 'control_create_clone_of', {'CLONE_OPTION': [1, menu]})
    chain(b, [change, clone])
    return blk(b, 'control_repeat', {'TIMES': num(16, 6), 'SUBSTACK': [2, change]})


# ---- Ball sprite -----------------------------------------------------------
def build_ball_blocks():
    b = {}

    # A: student phase begins -> deal 16 shared balls and clone them
    rcv = when_receive(b, 'student', BC_STUDENT)
    steps = [rcv,
             blk(b, 'looks_hide'),
             blk(b, 'looks_setsizeto', {'SIZE': num(70)}),
             set_var(b, 'myIndex', MY, 0),
             set_var(b, 'Your steps', YS, 0),
             set_var(b, 'Found', FD, 0),
             set_var(b, 'Student mode', SM, 1),
             blk(b, 'quantumtutorial1_makeBalls', {'COUNT': num(16)}),
             clone_all(b)]
    chain(b, steps)
    top(b, rcv, 20, 20)

    # B: clone starts -> own slot, color costume, show
    start = blk(b, 'control_start_as_clone')
    goto = goto_row(b)
    costume_menu = blk(b, 'looks_costume', fields={'COSTUME': ['red', None]},
                       shadow=True)
    color = blk(b, 'quantumtutorial1_colorOfBall',
                {'INDEX': slot(var_get(b, 'myIndex', MY), [4, '1'])})
    switch = blk(b, 'looks_switchcostumeto',
                 {'COSTUME': [3, color, costume_menu]})
    chain(b, [start, set_var(b, 'done', DN, 0), goto, switch,
              blk(b, 'looks_show')])
    top(b, start, 20, 420)

    # C: reset -> back to the top row
    rcv_reset = when_receive(b, 'reset', BC_RESET)
    chain(b, [rcv_reset, goto_row(b)])
    top(b, rcv_reset, 20, 700)

    # H: student clicks a ball
    click = blk(b, 'event_whenthisspriteclicked')
    # inner: correct ball
    got_x = x_for_index(b, lambda: var_get(b, 'Found', FD))
    glide = blk(b, 'motion_glidesecstoxy',
                {'SECS': num(0.4), 'X': slot(got_x), 'Y': num(-80)})
    all_found = blk(b, 'operator_equals', {
        'OPERAND1': slot(var_get(b, 'Found', FD), [10, '']),
        'OPERAND2': slot(blk(b, 'quantumtutorial1_countColor',
                             {'COLOR': [1, color_menu(b)]}), [10, '']),
    })
    finish = chain(b, [set_var(b, 'Student mode', SM, 0),
                       broadcast(b, 'studentdone', BC_STUDENTDONE)])
    if_all = blk(b, 'control_if',
                 {'CONDITION': [2, all_found], 'SUBSTACK': [2, finish]})
    right = chain(b, [set_var(b, 'done', DN, 1), change_var(b, 'Found', FD),
                      glide, if_all])
    # wrong ball: a little wobble
    wrong = chain(b, [blk(b, 'looks_changesizeby', {'CHANGE': num(15)}),
                      blk(b, 'control_wait', {'DURATION': num(0.1, 5)}),
                      blk(b, 'looks_changesizeby', {'CHANGE': num(-15)})])
    is_target = blk(b, 'operator_equals', {
        'OPERAND1': slot(blk(b, 'quantumtutorial1_colorOfBall', {
            'INDEX': slot(var_get(b, 'myIndex', MY), [4, '1'])}), [10, '']),
        'OPERAND2': [1, [10, TARGET]],
    })
    ifelse = blk(b, 'control_if_else', {'CONDITION': [2, is_target],
                                        'SUBSTACK': [2, right],
                                        'SUBSTACK2': [2, wrong]})
    count_step = change_var(b, 'Your steps', YS)
    chain(b, [count_step, ifelse])
    not_done = blk(b, 'operator_equals', {
        'OPERAND1': slot(var_get(b, 'done', DN), [10, '']),
        'OPERAND2': num(0, 10)})
    if_done = blk(b, 'control_if',
                  {'CONDITION': [2, not_done], 'SUBSTACK': [2, count_step]})
    in_mode = blk(b, 'operator_equals', {
        'OPERAND1': slot(var_get(b, 'Student mode', SM), [10, '']),
        'OPERAND2': num(1, 10)})
    if_mode = blk(b, 'control_if',
                  {'CONDITION': [2, in_mode], 'SUBSTACK': [2, if_done]})
    chain(b, [click, if_mode])
    top(b, click, 520, 700)

    # D: classical animation (one at a time)
    rcv_c = when_receive(b, 'classical', BC_CLASSICAL)
    minus = blk(b, 'operator_subtract',
                {'NUM1': slot(var_get(b, 'myIndex', MY), [4, '']), 'NUM2': num(1)})
    times = blk(b, 'operator_multiply',
                {'NUM1': slot(minus, [4, '']), 'NUM2': num(0.25)})
    wait_turn = blk(b, 'control_wait', {'DURATION': slot(times, [5, '1'])})
    grow = blk(b, 'looks_changesizeby', {'CHANGE': num(25)})
    wait_short = blk(b, 'control_wait', {'DURATION': num(0.1, 5)})
    shrink = blk(b, 'looks_changesizeby', {'CHANGE': num(-25)})
    chain(b, [rcv_c, wait_turn, grow, wait_short, shrink,
              if_found_then_glide(b, 0.4)])
    top(b, rcv_c, 520, 20)

    # E: quantum animation (everything shimmers, then matches drop)
    rcv_q = when_receive(b, 'quantum', BC_QUANTUM)
    g_on = blk(b, 'looks_seteffectto', {'VALUE': num(60)}, {'EFFECT': ['GHOST', None]})
    w1 = blk(b, 'control_wait', {'DURATION': num(0.2, 5)})
    g_off = blk(b, 'looks_seteffectto', {'VALUE': num(0)}, {'EFFECT': ['GHOST', None]})
    w2 = blk(b, 'control_wait', {'DURATION': num(0.2, 5)})
    chain(b, [g_on, w1, g_off, w2])
    rep_q = blk(b, 'control_repeat', {
        'TIMES': slot(var_get(b, 'Quantum steps', QS), [6, '10']),
        'SUBSTACK': [2, g_on]})
    chain(b, [rcv_q, rep_q, if_found_then_glide(b, 0.5)])
    top(b, rcv_q, 520, 360)

    # F: results -> hide the balls
    rcv_r = when_receive(b, 'results', BC_RESULTS)
    chain(b, [rcv_r, blk(b, 'looks_hide')])
    top(b, rcv_r, 20, 900)

    fix_parents(b)
    return b


# ---- Guide sprite (the teacher robot) --------------------------------------
def build_guide_blocks():
    b = {}

    # G1: green flag -> intro lessons 1..7, space to continue
    flag = blk(b, 'event_whenflagclicked')
    say = blk(b, 'looks_say', {'MESSAGE': slot(
        lesson(b, slot(var_get(b, 'lesson', LS), [4, '1'])), [10, ''])})
    wait_down = blk(b, 'control_wait_until', {'CONDITION': [2, kb_space(b)]})
    not_pressed = blk(b, 'operator_not', {'OPERAND': [2, kb_space(b)]})
    wait_up = blk(b, 'control_wait_until', {'CONDITION': [2, not_pressed]})
    nxt = change_var(b, 'lesson', LS)
    chain(b, [say, wait_down, wait_up, nxt])
    rep = blk(b, 'control_repeat', {'TIMES': num(7, 6), 'SUBSTACK': [2, say]})
    chain(b, [flag, blk(b, 'looks_show'),
              blk(b, 'motion_gotoxy', {'X': num(0), 'Y': num(-135)}),
              blk(b, 'looks_setsizeto', {'SIZE': num(80)}),
              set_var(b, 'lesson', LS, 1), rep,
              broadcast(b, 'student', BC_STUDENT),
              blk(b, 'looks_sayforsecs', {
                  'MESSAGE': slot(lesson(b, num(8)), [10, '']),
                  'SECS': num(5)})])
    top(b, flag, 20, 20)

    # G2: student finished -> classical run, then quantum run, then results
    done = when_receive(b, 'studentdone', BC_STUDENTDONE)
    chain(b, [
        done,
        blk(b, 'looks_sayforsecs', {
            'MESSAGE': slot(lesson(b, num(9)), [10, '']), 'SECS': num(4)}),
        broadcast_wait(b, 'reset', BC_RESET),
        blk(b, 'quantumtutorial1_findClassical', {'COLOR': [1, color_menu(b)]}),
        blk(b, 'data_setvariableto',
            {'VALUE': slot(blk(b, 'quantumtutorial1_getSteps'), [10, '0'])},
            {'VARIABLE': ['Classical steps', CS]}),
        broadcast_wait(b, 'classical', BC_CLASSICAL),
        blk(b, 'looks_sayforsecs', {
            'MESSAGE': slot(lesson(b, num(10)), [10, '']), 'SECS': num(5)}),
        broadcast_wait(b, 'reset', BC_RESET),
        blk(b, 'quantumtutorial1_findQuantum', {'COLOR': [1, color_menu(b)]}),
        blk(b, 'data_setvariableto',
            {'VALUE': slot(blk(b, 'quantumtutorial1_getSteps'), [10, '0'])},
            {'VARIABLE': ['Quantum steps', QS]}),
        broadcast_wait(b, 'quantum', BC_QUANTUM),
        broadcast(b, 'results', BC_RESULTS),
    ])
    top(b, done, 20, 520)

    # G3: results -> read out the comparison
    rcv = when_receive(b, 'results', BC_RESULTS)
    msg = blk(b, 'quantumtutorial1_resultMessage', {
        'YOU': slot(var_get(b, 'Your steps', YS), [4, '0']),
        'CLASSICAL': slot(var_get(b, 'Classical steps', CS), [4, '0']),
        'QUANTUM': slot(var_get(b, 'Quantum steps', QS), [4, '0'])})
    chain(b, [rcv, blk(b, 'looks_say', {'MESSAGE': slot(msg, [10, ''])})])
    top(b, rcv, 520, 20)

    fix_parents(b)
    return b


# ---- Stage -----------------------------------------------------------------
def backdrop_switch(b, name):
    menu = blk(b, 'looks_backdrops', fields={'BACKDROP': [name, None]}, shadow=True)
    return blk(b, 'looks_switchbackdropto', {'BACKDROP': [1, menu]})


def build_stage_blocks():
    b = {}
    flag = blk(b, 'event_whenflagclicked')
    chain(b, [flag, backdrop_switch(b, 'Intro'),
              set_var(b, 'Your steps', YS, 0), set_var(b, 'Found', FD, 0),
              set_var(b, 'Student mode', SM, 0),
              set_var(b, 'Classical steps', CS, 0),
              set_var(b, 'Quantum steps', QS, 0)])
    top(b, flag, 20, 20)
    r1 = when_receive(b, 'student', BC_STUDENT)
    chain(b, [r1, backdrop_switch(b, 'Play')])
    top(b, r1, 20, 320)
    r2 = when_receive(b, 'results', BC_RESULTS)
    chain(b, [r2, backdrop_switch(b, 'Results')])
    top(b, r2, 20, 460)
    fix_parents(b)
    return b


# ---- art -------------------------------------------------------------------
def backdrop_svg(bg, accent, title, subtitle, extra='', big=False):
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" '
        'viewBox="0 0 480 360">'
        f'<rect width="480" height="360" fill="{bg}"/>'
        f'<rect y="0" width="480" height="8" fill="{accent}"/>'
        f'<text x="240" y="{ "128" if big else "30"}" text-anchor="middle" '
        f'font-family="Helvetica, Arial, sans-serif" font-size="{ "36" if big else "18"}" '
        f'font-weight="bold" fill="{accent}">{title}</text>'
        f'<text x="240" y="{ "160" if big else "48"}" text-anchor="middle" '
        'font-family="Helvetica, Arial, sans-serif" font-size="15" '
        f'fill="#4A4A4A">{subtitle}</text>{extra}</svg>'
    )


PLAY_EXTRA = (
    '<rect x="8" y="60" width="464" height="40" rx="8" fill="#FFFFFF" opacity="0.7"/>'
    '<text x="14" y="56" font-family="Helvetica, Arial, sans-serif" font-size="11" fill="#666">Mixed balls</text>'
    '<rect x="8" y="240" width="464" height="40" rx="8" fill="#FFFFFF" opacity="0.7"/>'
    '<text x="14" y="236" font-family="Helvetica, Arial, sans-serif" font-size="11" fill="#666">Found red balls</text>'
)

INTRO_EXTRA = (
    '<circle cx="70" cy="270" r="22" fill="#E53935"/><circle cx="130" cy="290" r="22" fill="#1E88E5"/>'
    '<circle cx="350" cy="290" r="22" fill="#43A047"/><circle cx="410" cy="270" r="22" fill="#FDD835"/>'
)

GUIDE_SVG = (
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="100" viewBox="0 0 80 100">'
    '<line x1="40" y1="4" x2="40" y2="16" stroke="#534AB7" stroke-width="3"/>'
    '<circle cx="40" cy="5" r="5" fill="#EF9F27"/>'
    '<rect x="12" y="16" width="56" height="42" rx="12" fill="#CECBF6" stroke="#534AB7" stroke-width="3"/>'
    '<circle cx="28" cy="36" r="6" fill="#FFFFFF" stroke="#534AB7" stroke-width="2"/>'
    '<circle cx="52" cy="36" r="6" fill="#FFFFFF" stroke="#534AB7" stroke-width="2"/>'
    '<circle cx="29" cy="37" r="2.5" fill="#26215C"/><circle cx="53" cy="37" r="2.5" fill="#26215C"/>'
    '<path d="M28 48 Q40 56 52 48" fill="none" stroke="#534AB7" stroke-width="3" stroke-linecap="round"/>'
    '<rect x="22" y="62" width="36" height="32" rx="8" fill="#AFA9EC" stroke="#534AB7" stroke-width="3"/>'
    '<circle cx="40" cy="78" r="6" fill="#EEEDFE" stroke="#534AB7" stroke-width="2"/>'
    '</svg>'
)

BALLS = {
    'red': ('#E53935', '#7F1D1D'),
    'blue': ('#1E88E5', '#0D47A1'),
    'green': ('#43A047', '#1B5E20'),
    'yellow': ('#FDD835', '#F9A825'),
}


def ball_svg(fill, stroke):
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" '
        'viewBox="0 0 40 40">'
        f'<circle cx="20" cy="20" r="18" fill="{fill}" stroke="{stroke}" '
        'stroke-width="2"/>'
        '<circle cx="14" cy="13" r="5" fill="#FFFFFF" opacity="0.35"/></svg>'
    )


assets = {}


def add_asset(svg_text):
    data = svg_text.encode('utf-8')
    md5 = hashlib.md5(data).hexdigest()
    assets[f'{md5}.svg'] = data
    return md5


def costume(name, svg_text, cx, cy):
    md5 = add_asset(svg_text)
    return {'assetId': md5, 'name': name, 'md5ext': f'{md5}.svg',
            'dataFormat': 'svg', 'rotationCenterX': cx, 'rotationCenterY': cy}


def sprite(name, variables, blocks, costumes, layer, visible, x, y, size):
    return {
        'isStage': False, 'name': name, 'variables': variables, 'lists': {},
        'broadcasts': {}, 'blocks': blocks, 'comments': {},
        'currentCostume': 0, 'costumes': costumes, 'sounds': [], 'volume': 100,
        'layerOrder': layer, 'visible': visible, 'x': x, 'y': y, 'size': size,
        'direction': 90, 'draggable': False, 'rotationStyle': 'all around',
    }


stage = {
    'isStage': True, 'name': 'Stage',
    'variables': {CS: ['Classical steps', 0], QS: ['Quantum steps', 0],
                  YS: ['Your steps', 0], FD: ['Found', 0],
                  SM: ['Student mode', 0]},
    'lists': {},
    'broadcasts': {BC_RESET: 'reset', BC_CLASSICAL: 'classical',
                   BC_QUANTUM: 'quantum', BC_STUDENT: 'student',
                   BC_STUDENTDONE: 'studentdone', BC_RESULTS: 'results'},
    'blocks': build_stage_blocks(), 'comments': {}, 'currentCostume': 0,
    'costumes': [
        costume('Intro', backdrop_svg('#EEEDFE', '#534AB7', 'Quantum Ball Sorter',
                                      'Learn how quantum computers search', INTRO_EXTRA, big=True), 240, 180),
        costume('Play', backdrop_svg('#E6F1FB', '#185FA5', 'Find the red balls',
                                     'Click every red ball', PLAY_EXTRA), 240, 180),
        costume('Results', backdrop_svg('#EAF3DE', '#3B6D11', 'Results',
                                        'Regular computer vs quantum computer',
                                        '', big=True), 240, 180),
    ],
    'sounds': [], 'volume': 100, 'layerOrder': 0, 'tempo': 60,
    'videoTransparency': 50, 'videoState': 'on', 'textToSpeechLanguage': None,
}

ball = sprite('Ball', {MY: ['myIndex', 0], DN: ['done', 0]}, build_ball_blocks(),
              [costume(n, ball_svg(f, s), 20, 20) for n, (f, s) in BALLS.items()],
              1, False, 0, 0, 70)
guide = sprite('Guide', {LS: ['lesson', 1]}, build_guide_blocks(),
               [costume('robot', GUIDE_SVG, 40, 50)], 2, True, 0, -135, 80)


def monitor(vid, name, y, visible=True):
    return {'id': vid, 'mode': 'default', 'opcode': 'data_variable',
            'params': {'VARIABLE': name}, 'spriteName': None, 'value': 0,
            'width': 0, 'height': 0, 'x': 5, 'y': y, 'visible': visible,
            'sliderMin': 0, 'sliderMax': 100, 'isDiscrete': True}


project = {
    'targets': [stage, ball, guide],
    'monitors': [monitor(YS, 'Your steps', 5)],
    'extensions': ['quantumtutorial1'],
    'meta': {'semver': '3.0.0', 'vm': '0.2.0',
             'agent': 'Claude generated project'},
}

os.makedirs(OUT_DIR, exist_ok=True)
with zipfile.ZipFile(OUT_FILE, 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('project.json', json.dumps(project))
    for name, data in assets.items():
        z.writestr(name, data)

print('wrote', OUT_FILE)
for t in project['targets']:
    print(t['name'], len(t['blocks']), 'blocks')
