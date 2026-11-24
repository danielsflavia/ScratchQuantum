# Regenerates project.sb3 for Quantum Tutorial 2 (Superposition):
#     python3 games/quantum_tutorial_2/build_project.py
# Flow: Qubit talks (SPACE to continue). A regular coin shows "heads OR tails"; then the quantum coin spins
# in superposition ("heads AND tails at the same time") and collapses when measured (real Qiskit Aer).
# The student flips it twice, then watches 1000 measurements grow into two bars (about half and half).
# Scratch coordinates: x = svg_x - 240, y = 180 - svg_y.
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'tools'))
import sb3lib as S  # noqa: E402

EXT = 'quantumtutorial2'
OUT = os.path.join(HERE, 'project.sb3')

SPIN, GROW = ('var_spin', 'spinning'), ('var_grow', 'bar step')
BC = {n: 'bc_' + n for n in ('showRegular', 'spinSuper', 'measure', 'collapsed', 'bars', 'barStep')}


def sv(b, v, value=0):
    return S.set_var(b, v[1], v[0], value)


def cv(b, v):
    return S.change_var(b, v[1], v[0])


def getv(b, v):
    return S.slot(S.var_get(b, v[1], v[0]), [4, '0'])


def ext(b, opcode, inputs=None):
    return S.blk(b, f'{EXT}_{opcode}', inputs or {})


def lesson(b, n):
    return ext(b, 'lessonText', {'NUMBER': S.num(n)})


def say_lesson(b, n):
    return S.say(b, S.slot(lesson(b, n)))


# ---- art -------------------------------------------------------------------
FONT = 'font-family="Helvetica, Arial, sans-serif"'


def backdrop():
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360">'
        '<rect width="480" height="360" fill="#F4F1FF"/><rect width="480" height="8" fill="#534AB7"/>'
        f'<text x="14" y="30" {FONT} font-size="20" font-weight="bold" fill="#534AB7">Quantum Tutorial 2</text>'
        f'<text x="14" y="48" {FONT} font-size="13" fill="#4A4A4A">Superposition</text>'
        '<rect x="240" y="58" width="230" height="278" rx="14" fill="#EDE7F6" stroke="#7C4DFF" stroke-width="2"/>'
        f'<text x="14" y="346" {FONT} font-size="12" fill="#666">Press SPACE to continue</text>'
        '</svg>')


def coin(letter, fill, stroke, letter_fill):
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">'
            f'<circle cx="60" cy="60" r="52" fill="{fill}" stroke="{stroke}" stroke-width="5"/>'
            f'<circle cx="60" cy="60" r="40" fill="none" stroke="{stroke}" stroke-width="2" opacity="0.6"/>'
            f'<text x="60" y="80" text-anchor="middle" {FONT} font-size="56" font-weight="bold" '
            f'fill="{letter_fill}">{letter}</text></svg>')


def glow(halo_r, halo_opacity, sparkle):
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">'
            f'<circle cx="60" cy="60" r="{halo_r}" fill="#B39DFF" opacity="{halo_opacity}"/>'
            '<path d="M60 8 A52 52 0 0 0 60 112 Z" fill="#F5C542"/>'
            '<path d="M60 8 A52 52 0 0 1 60 112 Z" fill="#81D4FA"/>'
            '<circle cx="60" cy="60" r="52" fill="none" stroke="#7C4DFF" stroke-width="5"/>'
            f'<text x="36" y="76" text-anchor="middle" {FONT} font-size="40" font-weight="bold" fill="#7A5A00">H</text>'
            f'<text x="84" y="76" text-anchor="middle" {FONT} font-size="40" font-weight="bold" fill="#01579B">T</text>'
            f'{sparkle}</svg>')


SPARK_A = '<circle cx="18" cy="22" r="3" fill="#FFFFFF"/><circle cx="102" cy="96" r="3" fill="#FFFFFF"/>'
SPARK_B = '<circle cx="100" cy="20" r="3" fill="#FFFFFF"/><circle cx="20" cy="98" r="3" fill="#FFFFFF"/>'


def caption(bg, edge, line1, line2, size1=15):
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="220" height="46" viewBox="0 0 220 46">'
            f'<rect x="1" y="1" width="218" height="44" rx="10" fill="{bg}" stroke="{edge}" stroke-width="2"/>'
            f'<text x="110" y="20" text-anchor="middle" {FONT} font-size="{size1}" font-weight="bold" fill="{edge}">{line1}</text>'
            f'<text x="110" y="37" text-anchor="middle" {FONT} font-size="12" fill="#333">{line2}</text></svg>')


QUBIT_SVG = (
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="100" viewBox="0 0 80 100">'
    '<line x1="40" y1="4" x2="40" y2="16" stroke="#534AB7" stroke-width="3"/>'
    '<circle cx="40" cy="5" r="5" fill="#EF9F27"/>'
    '<rect x="12" y="16" width="56" height="42" rx="12" fill="#CECBF6" stroke="#534AB7" stroke-width="3"/>'
    '<circle cx="28" cy="36" r="6" fill="#FFFFFF" stroke="#534AB7" stroke-width="2"/>'
    '<circle cx="52" cy="36" r="6" fill="#FFFFFF" stroke="#534AB7" stroke-width="2"/>'
    '<circle cx="29" cy="37" r="2.5" fill="#26215C"/><circle cx="53" cy="37" r="2.5" fill="#26215C"/>'
    '<path d="M28 48 Q40 56 52 48" fill="none" stroke="#534AB7" stroke-width="3" stroke-linecap="round"/>'
    '<rect x="22" y="62" width="36" height="32" rx="8" fill="#AFA9EC" stroke="#534AB7" stroke-width="3"/>'
    '<circle cx="40" cy="78" r="6" fill="#EEEDFE" stroke="#534AB7" stroke-width="2"/></svg>')

BLANK = '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2" viewBox="0 0 2 2"></svg>'
GOLD, GOLD_EDGE, SILVER, SILVER_EDGE = '#F5C542', '#B8860B', '#CFD8DC', '#607D8B'


def at(svg_x, svg_y):
    return svg_x - 240, 180 - svg_y


# ---- scripts ---------------------------------------------------------------
def stage_blocks():
    b = {}
    S.script(b, S.when_flag(b), [S.switch_backdrop(b, 'Lab'), sv(b, SPIN), sv(b, GROW)], 20, 20)
    return b


def coin_blocks():
    b = {}
    S.script(b, S.when_flag(b), [S.hide(b), S.switch_costume(b, 'start'), S.forever(b, [
        S.if_(b, S.equals(b, getv(b, SPIN), S.text(1)), [S.switch_costume(b, 'glowA')]), S.wait(b, 0.3),
        S.if_(b, S.equals(b, getv(b, SPIN), S.text(1)), [S.switch_costume(b, 'glowB')]), S.wait(b, 0.3)])], 20, 20)
    S.script(b, S.when_receive(b, 'showRegular', BC['showRegular']),
             [sv(b, SPIN, 0), S.switch_costume(b, 'heads'), S.show(b)], 20, 250)
    S.script(b, S.when_receive(b, 'spinSuper', BC['spinSuper']),
             [sv(b, SPIN, 1), S.show(b)], 20, 350)
    S.script(b, S.when_receive(b, 'bars', BC['bars']), [sv(b, SPIN, 0), S.hide(b)], 20, 550)
    S.script(b, S.when_receive(b, 'measure', BC['measure']), [
        sv(b, SPIN, 0), ext(b, 'measureQuantum'),
        S.if_(b, S.not_(b, ext(b, 'serverFailed')), [
            S.switch_costume_to(b, ext(b, 'lastResult')),
            S.broadcast(b, 'collapsed', BC['collapsed'])])], 20, 450)
    return b


def caption_blocks():
    b = {}
    S.script(b, S.when_flag(b), [S.switch_costume(b, 'blank')], 20, 20)
    for k, (msg, name) in enumerate((('showRegular', 'regular'), ('spinSuper', 'super'), ('collapsed', 'collapse'),
                                     ('bars', 'pattern'))):
        S.script(b, S.when_receive(b, msg, BC[msg]), [S.switch_costume(b, name)], 20, 120 + 100 * k)
    return b


def qubit_blocks():
    b = {}

    def fail_check():
        return S.if_(b, ext(b, 'serverFailed'), [say_lesson(b, 9), S.stop_all(b)])

    def flip():
        return [S.broadcast(b, 'spinSuper', BC['spinSuper']), S.wait(b, 1.4),
                S.broadcast_wait(b, 'measure', BC['measure']), fail_check()]

    body = [say_lesson(b, 1)] + S.wait_for_key(b) + [
        S.broadcast(b, 'showRegular', BC['showRegular']), say_lesson(b, 2)] + S.wait_for_key(b) + [
        S.broadcast(b, 'spinSuper', BC['spinSuper']), say_lesson(b, 3)] + S.wait_for_key(b) + [
        say_lesson(b, 4)] + S.wait_for_key(b) + [
        S.wait(b, 0.2), S.broadcast_wait(b, 'measure', BC['measure']), fail_check(),
        say_lesson(b, 5)] + S.wait_for_key(b) + flip() + [
        say_lesson(b, 6)] + S.wait_for_key(b) + [
        say_lesson(b, 7), S.broadcast(b, 'spinSuper', BC['spinSuper']), S.wait(b, 1.2),
        ext(b, 'measureBatch', {'COUNT': S.num(1000)}), fail_check(),
        sv(b, GROW, 0), S.broadcast(b, 'bars', BC['bars']), S.wait(b, 0.5),
        S.repeat(b, 20, [cv(b, GROW), S.broadcast(b, 'barStep', BC['barStep']), S.wait(b, 0.12)]),
        S.say(b, S.slot(ext(b, 'batchMessage')))] + S.wait_for_key(b) + [say_lesson(b, 8)]
    S.script(b, S.when_flag(b), body, 20, 20)
    return b


def bar_blocks(reporter):
    b = {}
    S.script(b, S.when_flag(b), [S.hide(b)], 20, 20)
    S.script(b, S.when_receive(b, 'bars', BC['bars']), [S.switch_costume(b, 'bar0'), S.show(b)], 20, 120)
    S.script(b, S.when_receive(b, 'barStep', BC['barStep']),
             [S.switch_costume_to(b, ext(b, reporter, {'STEP': getv(b, GROW)}))], 20, 220)
    return b


def bar_svg(h, fill, edge, letter, num_fill):
    # 60 wide; a 26px label strip at the bottom, the bar grows up from it (7px per step)
    bar = h * 7
    total = bar + 26
    rect = (f'<rect x="6" y="0" width="48" height="{bar}" rx="4" fill="{fill}" stroke="{edge}" stroke-width="2"/>'
            if bar else '')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="60" height="{total}" viewBox="0 0 60 {total}">{rect}'
            f'<text x="30" y="{total - 6}" text-anchor="middle" {FONT} font-size="20" font-weight="bold" '
            f'fill="{num_fill}">{letter}</text></svg>')


def bar_costumes(fill, edge, letter, num_fill):
    return [S.costume(f'bar{h}', bar_svg(h, fill, edge, letter, num_fill), 30, h * 7 + 26) for h in range(21)]


# ---- assemble --------------------------------------------------------------
variables = {v[0]: [v[1], 0] for v in (SPIN, GROW)}
stage = S.stage(stage_blocks(), [S.costume('Lab', backdrop(), 240, 180)], variables,
                {bid: name for name, bid in BC.items()})
coin_sprite = S.sprite('Quantum coin', coin_blocks(), [
    S.costume('start', coin('?', GOLD, GOLD_EDGE, GOLD_EDGE), 60, 60),
    S.costume('heads', coin('H', GOLD, GOLD_EDGE, '#7A5A00'), 60, 60),
    S.costume('tails', coin('T', SILVER, SILVER_EDGE, '#37474F'), 60, 60),
    S.costume('glowA', glow(58, 0.35, SPARK_A), 60, 60),
    S.costume('glowB', glow(60, 0.6, SPARK_B), 60, 60)], *at(355, 160), size=100, layer=2, visible=False)
caption_sprite = S.sprite('Caption', caption_blocks(), [
    S.costume('blank', BLANK, 1, 1),
    S.costume('regular', caption('#E3F2FD', '#1565C0', 'A REGULAR COIN', 'heads OR tails, never both'), 110, 23),
    S.costume('super', caption('#EDE7F6', '#5E35B1', 'SUPERPOSITION', 'a mix of heads and tails', 17), 110, 23),
    S.costume('collapse', caption('#E8F5E9', '#2E7D32', 'MEASURED!', 'the superposition collapsed to one answer'), 110, 23),
    S.costume('pattern', caption('#FFF8E1', '#EF9F27', 'THE PATTERN', 'about half heads, half tails'), 110, 23)],
    *at(355, 90), size=100, layer=3)
qubit = S.sprite('Qubit', qubit_blocks(), [S.costume('robot', QUBIT_SVG, 40, 50)], *at(90, 275), size=80, layer=4)

heads_bar = S.sprite('Heads bar', bar_blocks('headsBar'), bar_costumes('#F5C542', '#B8860B', 'H', '#7A5A00'),
                     *at(305, 330), size=100, layer=2, visible=False)
tails_bar = S.sprite('Tails bar', bar_blocks('tailsBar'), bar_costumes('#CFD8DC', '#607D8B', 'T', '#37474F'),
                     *at(405, 330), size=100, layer=2, visible=False)
S.write_sb3(OUT, [stage, coin_sprite, heads_bar, tails_bar, caption_sprite, qubit], [EXT])
