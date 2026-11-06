# Regenerates project.sb3 for Vault Cracker:
#     python3 games/vault_cracker/build_project.py
# Like the ball sorting game: no text, just a race. A vault has 8 switches and a secret code.
#   Press 1: the regular computer tests the switches one at a time (8 steps).
#   Press 2: the quantum computer (real Qiskit Aer, Bernstein-Vazirani) finds the whole code in 1 step.
#   Green flag: a new vault.
# Scratch coordinates: x = svg_x - 240, y = 180 - svg_y.
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'tools'))
import sb3lib as S  # noqa: E402

EXT = 'vaultcracker'
OUT = os.path.join(HERE, 'project.sb3')
N = 8

CSTEPS = ('var_csteps', 'Classical steps')
QSTEPS = ('var_qsteps', 'Quantum steps')
STEP = ('var_step', 'step')
BUSY = ('var_busy', 'busy')
BC = {n: 'bc_' + n for n in ('resetLamps', 'testLamp', 'glow', 'quantumReveal', 'done')}


def sv(b, v, value=0):
    return S.set_var(b, v[1], v[0], value)


def cv(b, v):
    return S.change_var(b, v[1], v[0])


def gv(b, v):
    return S.slot(S.var_get(b, v[1], v[0]), [4, '0'])


def ext(b, opcode, inputs=None):
    return S.blk(b, f'{EXT}_{opcode}', inputs or {})


def when_key(b, key):
    return S.blk(b, 'event_whenkeypressed', fields={'KEY_OPTION': [key, None]})


# ---- art -------------------------------------------------------------------
FONT = 'font-family="Helvetica, Arial, sans-serif"'


def backdrop(error=False):
    if error:
        return ('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360">'
                '<rect width="480" height="360" fill="#1A1F3A"/>'
                f'<text x="240" y="170" text-anchor="middle" {FONT} font-size="26" font-weight="bold" fill="#FF8A80">'
                'Start the quantum server first</text>'
                f'<text x="240" y="204" text-anchor="middle" {FONT} font-size="16" fill="#B0BEC5">(see the README)</text></svg>')
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360">'
        '<rect width="480" height="360" fill="#1A1F3A"/><rect width="480" height="8" fill="#FFC107"/>'
        '<rect x="14" y="118" width="452" height="136" rx="18" fill="#263250" stroke="#5C6BC0" stroke-width="3"/>'
        # key badges
        '<rect x="30" y="278" width="190" height="62" rx="14" fill="#1565C0" stroke="#FFFFFF" stroke-width="3"/>'
        f'<text x="62" y="322" text-anchor="middle" {FONT} font-size="40" font-weight="bold" fill="#FFFFFF">1</text>'
        f'<text x="140" y="316" text-anchor="middle" {FONT} font-size="17" font-weight="bold" fill="#FFFFFF">REGULAR</text>'
        '<rect x="260" y="278" width="190" height="62" rx="14" fill="#7C4DFF" stroke="#FFFFFF" stroke-width="3"/>'
        f'<text x="292" y="322" text-anchor="middle" {FONT} font-size="40" font-weight="bold" fill="#FFFFFF">2</text>'
        f'<text x="370" y="316" text-anchor="middle" {FONT} font-size="17" font-weight="bold" fill="#FFFFFF">QUANTUM</text>'
        '</svg>')


def switch_svg(i, state):
    lamp, mark = {
        'off': ('#78909C', f'<text x="26" y="21" text-anchor="middle" {FONT} font-size="17" font-weight="bold" fill="#ECEFF1">?</text>'),
        'yes': ('#43A047', '<path d="M17 14 L24 21 L36 7" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'),
        'no': ('#E53935', '<path d="M18 8 L34 22 M34 8 L18 22" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>'),
        'glow': ('url(#g)', '<circle cx="8" cy="8" r="2.5" fill="#FFFFFF"/><circle cx="46" cy="28" r="2.5" fill="#FFFFFF"/>'),
    }[state]
    defs = ('<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0.5" stop-color="#43A047"/>'
            '<stop offset="0.5" stop-color="#E53935"/></linearGradient></defs>')
    knob_y = {'yes': 48, 'glow': 61}.get(state, 74)
    knob = '#FFC107' if state == 'yes' else ('#CE93D8' if state == 'glow' else '#B0BEC5')
    halo = '<circle cx="26" cy="15" r="19" fill="#B39DFF" opacity="0.6"/>' if state == 'glow' else ''
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="52" height="100" viewBox="0 0 52 100">' + defs + halo +
            '<rect x="4" y="34" width="44" height="64" rx="10" fill="#37474F" stroke="#90A4AE" stroke-width="2"/>'
            f'<circle cx="26" cy="15" r="14" fill="{lamp}" stroke="#ECEFF1" stroke-width="2"/>{mark}'
            '<rect x="20" y="44" width="12" height="38" rx="6" fill="#1C2331"/>'
            f'<circle cx="26" cy="{knob_y}" r="9" fill="{knob}" stroke="#ECEFF1" stroke-width="2"/>'
            f'<text x="26" y="94" text-anchor="middle" {FONT} font-size="12" font-weight="bold" fill="#ECEFF1">{i}</text></svg>')


def door(open_):
    rim = '#43A047' if open_ else '#90A4AE'
    inner = '#1B5E20' if open_ else '#546E7A'
    label = (f'<text x="45" y="52" text-anchor="middle" {FONT} font-size="17" font-weight="bold" fill="#FFFFFF">OPEN!</text>'
             '<circle cx="14" cy="16" r="3" fill="#FFEB3B"/><circle cx="78" cy="70" r="3" fill="#FFEB3B"/>'
             '<circle cx="76" cy="14" r="2" fill="#FFFFFF"/>') if open_ else (
        '<circle cx="45" cy="45" r="14" fill="none" stroke="#CFD8DC" stroke-width="4"/>'
        '<path d="M45 31 V59 M31 45 H59 M35 35 L55 55 M55 35 L35 55" stroke="#CFD8DC" stroke-width="3"/>'
        '<rect x="39" y="40" width="12" height="11" rx="2" fill="#E53935"/>'
        '<path d="M41 40 V36 A4 4 0 0 1 49 36 V40" fill="none" stroke="#E53935" stroke-width="2.5"/>')
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90" viewBox="0 0 90 90">'
            f'<circle cx="45" cy="45" r="42" fill="{inner}" stroke="{rim}" stroke-width="5"/>{label}</svg>')


def at(svg_x, svg_y):
    return svg_x - 240, 180 - svg_y


# ---- scripts ---------------------------------------------------------------
def stage_blocks():
    b = {}
    S.script(b, S.when_flag(b), [
        S.switch_backdrop(b, 'Vault'), sv(b, CSTEPS), sv(b, QSTEPS), sv(b, STEP), sv(b, BUSY),
        ext(b, 'newVault', {'COUNT': S.num(N)}), S.broadcast(b, 'resetLamps', BC['resetLamps'])], 20, 20)
    # Press 1: the regular computer tests one switch at a time
    S.script(b, when_key(b, '1'), [S.if_(b, S.equals(b, gv(b, BUSY), S.text(0)), [
        sv(b, BUSY, 1), S.broadcast_wait(b, 'resetLamps', BC['resetLamps']), sv(b, CSTEPS), sv(b, STEP),
        S.repeat(b, N, [cv(b, STEP), cv(b, CSTEPS), S.broadcast(b, 'testLamp', BC['testLamp']), S.wait(b, 0.6)]),
        S.broadcast(b, 'done', BC['done']), sv(b, BUSY, 0)])], 20, 200)
    # Press 2: the quantum computer (Qiskit Aer) finds the whole code in one step
    S.script(b, when_key(b, '2'), [S.if_(b, S.equals(b, gv(b, BUSY), S.text(0)), [
        sv(b, BUSY, 1), S.broadcast_wait(b, 'resetLamps', BC['resetLamps']), sv(b, QSTEPS),
        S.broadcast(b, 'glow', BC['glow']), S.wait(b, 0.8), ext(b, 'quantumScan'),
        S.if_else(b, ext(b, 'serverFailed'), [
            S.switch_backdrop(b, 'Server'), S.wait(b, 3), S.switch_backdrop(b, 'Vault'),
            S.broadcast_wait(b, 'resetLamps', BC['resetLamps'])], [
            cv(b, QSTEPS), S.broadcast(b, 'quantumReveal', BC['quantumReveal']), S.wait(b, 0.5),
            S.broadcast(b, 'done', BC['done'])]),
        sv(b, BUSY, 0)])], 20, 420)
    return b


def lamp_blocks(i):
    b = {}
    S.script(b, S.when_flag(b), [S.switch_costume(b, 'off')], 20, 20)
    S.script(b, S.when_receive(b, 'resetLamps', BC['resetLamps']), [S.switch_costume(b, 'off')], 20, 120)
    S.script(b, S.when_receive(b, 'testLamp', BC['testLamp']), [
        S.if_(b, S.equals(b, gv(b, STEP), S.text(i)), [
            S.if_else(b, ext(b, 'isInCode', {'SWITCH': S.num(i)}),
                      [S.switch_costume(b, 'yes')], [S.switch_costume(b, 'no')])])], 20, 220)
    S.script(b, S.when_receive(b, 'glow', BC['glow']), [S.switch_costume(b, 'glow')], 20, 380)
    S.script(b, S.when_receive(b, 'quantumReveal', BC['quantumReveal']), [
        S.if_else(b, ext(b, 'quantumFound', {'SWITCH': S.num(i)}),
                  [S.switch_costume(b, 'yes')], [S.switch_costume(b, 'no')])], 20, 480)
    return b


def door_blocks():
    b = {}
    S.script(b, S.when_flag(b), [S.switch_costume(b, 'locked')], 20, 20)
    S.script(b, S.when_receive(b, 'resetLamps', BC['resetLamps']), [S.switch_costume(b, 'locked')], 20, 120)
    S.script(b, S.when_receive(b, 'done', BC['done']), [S.switch_costume(b, 'open')], 20, 220)
    return b


# ---- assemble --------------------------------------------------------------
variables = {v[0]: [v[1], 0] for v in (CSTEPS, QSTEPS, STEP, BUSY)}
stage = S.stage(stage_blocks(), [S.costume('Vault', backdrop(), 240, 180), S.costume('Server', backdrop(True), 240, 180)],
                variables, {bid: name for name, bid in BC.items()})
sprites = [S.sprite('Vault door', door_blocks(), [S.costume('locked', door(False), 45, 45),
                                                     S.costume('open', door(True), 45, 45)],
                    *at(240, 68), size=110, layer=2)]
for i in range(1, N + 1):
    sprites.append(S.sprite(f'Switch {i}', lamp_blocks(i), [
        S.costume('off', switch_svg(i, 'off'), 26, 50), S.costume('yes', switch_svg(i, 'yes'), 26, 50),
        S.costume('no', switch_svg(i, 'no'), 26, 50), S.costume('glow', switch_svg(i, 'glow'), 26, 50)],
        *at(240 + (i - 4.5) * 54, 186), size=100, layer=3))

monitors = [S.monitor(CSTEPS[0], CSTEPS[1], 5, 5), S.monitor(QSTEPS[0], QSTEPS[1], 5, 32)]
S.write_sb3(OUT, [stage] + sprites, [EXT], monitors)
