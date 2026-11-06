import math
import random
from flask import Flask, request, jsonify
from flask_cors import CORS
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

app = Flask(__name__)
CORS(app)

COLORS = ['red', 'blue', 'green', 'yellow']
SIMULATOR = AerSimulator()


def build_oracle(qc, marked_indices, n_qubits):
    """Flip the phase of every marked basis state (the balls we want).

    Qiskit is little-endian: qubit 0 is the least significant bit, so a ball
    index is encoded with qubit i holding bit i of the index.
    """
    for index in marked_indices:
        # X on every qubit whose bit is 0, so only this state becomes all-1s
        for i in range(n_qubits):
            if not (index >> i) & 1:
                qc.x(i)
        # Multi-controlled Z: flips the phase only when every qubit is 1
        if n_qubits == 1:
            qc.z(0)
        else:
            qc.h(n_qubits - 1)
            qc.mcx(list(range(n_qubits - 1)), n_qubits - 1)
            qc.h(n_qubits - 1)
        # Undo the X gates
        for i in range(n_qubits):
            if not (index >> i) & 1:
                qc.x(i)


def build_diffuser(qc, n_qubits):
    """Grover diffuser: reflects amplitudes about the average."""
    qc.h(range(n_qubits))
    qc.x(range(n_qubits))
    if n_qubits == 1:
        qc.z(0)
    else:
        qc.h(n_qubits - 1)
        qc.mcx(list(range(n_qubits - 1)), n_qubits - 1)
        qc.h(n_qubits - 1)
    qc.x(range(n_qubits))
    qc.h(range(n_qubits))


@app.route('/grover', methods=['POST'])
def grover():
    data = request.get_json()
    target_color = data.get('color', 'red')

    # Use the exact balls Scratch is showing. Fall back to random if none sent.
    balls = data.get('balls')
    if not balls:
        count = max(1, int(data.get('count', 16)))
        balls = [random.choice(COLORS) for _ in range(count)]

    count = len(balls)
    marked = [i for i, color in enumerate(balls) if color == target_color]

    if not marked:
        return jsonify({'steps': 0, 'found': [], 'totalBalls': count})

    n_qubits = max(1, math.ceil(math.log2(count)))
    n_states = 2 ** n_qubits
    m = len(marked)

    # Grover needs the marked share M/N to be below 1/2, otherwise it
    # over-rotates and finds the wrong answers. If half or more of the balls
    # match, add one spare qubit (extra empty slots) to bring the share down.
    if 2 * m >= n_states:
        n_qubits += 1
        n_states = 2 ** n_qubits

    # Optimal number of Grover iterations: round(pi / (4*theta) - 1/2),
    # where sin(theta) = sqrt(M / N).
    theta = math.asin(math.sqrt(m / n_states))
    iterations = max(1, round(math.pi / (4 * theta) - 0.5))

    qc = QuantumCircuit(n_qubits, n_qubits)
    qc.h(range(n_qubits))  # superposition over all ball positions

    for _ in range(iterations):
        build_oracle(qc, marked, n_qubits)
        build_diffuser(qc, n_qubits)

    qc.measure(range(n_qubits), range(n_qubits))

    compiled = transpile(qc, SIMULATOR)
    shots = 1024
    counts = SIMULATOR.run(compiled, shots=shots).result().get_counts()

    # A state counts as "found" if it was measured much more often than chance,
    # and a classical check confirms it really is a matching ball.
    found = []
    for bitstring, freq in counts.items():
        index = int(bitstring, 2)
        if index in marked and (freq / shots) > 0.5 / m:
            found.append(index)

    return jsonify({
        'steps': iterations,
        'found': sorted(found),
        'totalBalls': count
    })


@app.route('/flip', methods=['POST'])
def flip():
    """One-qubit coin for the Coin Flip game.

    A Hadamard gate puts the qubit in superposition (|0> and |1> at once); measuring it
    makes it pick one: 0 = heads, 1 = tails. shots = how many times to prepare and measure.
    Optional p_heads (0 to 1) tilts the coin with a Ry rotation instead of the Hadamard.
    """
    data = request.get_json(silent=True) or {}
    shots = max(1, min(int(data.get('shots', 1)), 1024))
    p_heads = min(1.0, max(0.0, float(data.get('p_heads', 0.5))))

    qc = QuantumCircuit(1, 1)
    if p_heads == 0.5:
        qc.h(0)
    else:
        qc.ry(2 * math.acos(math.sqrt(p_heads)), 0)  # P(measure 0) = cos^2(theta/2) = p_heads
    qc.measure(0, 0)

    result = SIMULATOR.run(transpile(qc, SIMULATOR), shots=shots, memory=True).result()
    results = ['heads' if bit == '0' else 'tails' for bit in result.get_memory()]
    return jsonify({
        'results': results,
        'heads': results.count('heads'),
        'tails': results.count('tails'),
        'shots': shots
    })


@app.route('/vault', methods=['POST'])
def vault():
    """Vault Cracker: find a secret code of switches with ONE quantum question (Bernstein-Vazirani).

    The vault answers one kind of question: "for the switches I flip, is the number that are in the code
    odd or even?" A classical computer has to ask once per switch. In the quantum circuit every switch is
    put in superposition (H gates), the vault is asked ONE time (a CNOT for every switch that is in the
    code), and the H gates turn the answer back into the whole code. Measuring gives the code directly.
    code is a string like "10110": character i is 1 when switch i+1 is in the code.
    """
    data = request.get_json(silent=True) or {}
    code = str(data.get('code', ''))
    if not code or len(code) > 12 or any(c not in '01' for c in code):
        return jsonify({'error': 'code must be a string of 0s and 1s (up to 12 switches)'}), 400
    n = len(code)

    qc = QuantumCircuit(n + 1, n)   # qubits 0..n-1 = the switches, qubit n = the vault's answer light
    qc.x(n)
    qc.h(n)                          # answer qubit starts in the |-> state
    qc.h(range(n))                   # every switch in superposition
    qc.barrier()
    for i, bit in enumerate(code):   # ONE question to the vault
        if bit == '1':
            qc.cx(i, n)
    qc.barrier()
    qc.h(range(n))                   # interference turns the answer into the code
    qc.measure(range(n), range(n))

    counts = SIMULATOR.run(transpile(qc, SIMULATOR), shots=1).result().get_counts()
    bits = next(iter(counts))[::-1]  # Qiskit prints qubit n-1 first; put switch 1 first
    return jsonify({'found': bits, 'questions': 1, 'switches': n})


if __name__ == '__main__':
    app.run(port=5000, debug=True)
