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


if __name__ == '__main__':
    app.run(port=5000, debug=True)
