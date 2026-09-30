import math
import random
from flask import Flask, request, jsonify
from flask_cors import CORS
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator

app = Flask(__name__)
CORS(app)

COLORS = ['red', 'blue', 'green', 'yellow']


def build_oracle(qc, marked_indices, n_qubits):
    """Flip the phase of each marked basis state (the balls we're searching for)."""
    for index in marked_indices:
        bits = format(index, f'0{n_qubits}b')
        # Flip qubits that are 0 in this index, so the all-1s pattern matches it
        for i, bit in enumerate(bits):
            if bit == '0':
                qc.x(i)
        # Multi-controlled Z: flips phase only when all qubits are 1
        if n_qubits == 1:
            qc.z(0)
        else:
            qc.h(n_qubits - 1)
            qc.mcx(list(range(n_qubits - 1)), n_qubits - 1)
            qc.h(n_qubits - 1)
        # Undo the flips
        for i, bit in enumerate(bits):
            if bit == '0':
                qc.x(i)


def build_diffuser(qc, n_qubits):
    """Standard Grover diffuser: amplifies the marked states' amplitude."""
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
    count = max(1, int(data.get('count', 16)))
    target_color = data.get('color', 'red')

    # Randomly assign each ball a color (this is the "unsorted" search space)
    ball_colors = [random.choice(COLORS) for _ in range(count)]
    marked_indices = [i for i, c in enumerate(ball_colors) if c == target_color]

    if not marked_indices:
        return jsonify({'steps': 0, 'found': [], 'totalBalls': count})

    # Number of qubits needed to represent all ball positions
    n_qubits = max(1, math.ceil(math.log2(count)))
    n_states = 2 ** n_qubits
    m = len(marked_indices)

    # This is the real quantum speedup: roughly sqrt(N/M) iterations instead of N
    iterations = max(1, round((math.pi / 4) * math.sqrt(n_states / m)))

    qc = QuantumCircuit(n_qubits, n_qubits)
    qc.h(range(n_qubits))  # put all positions into superposition

    for _ in range(iterations):
        build_oracle(qc, marked_indices, n_qubits)
        build_diffuser(qc, n_qubits)

    qc.measure(range(n_qubits), range(n_qubits))

    simulator = AerSimulator()
    compiled = transpile(qc, simulator)
    result = simulator.run(compiled, shots=1024).result()
    counts = result.get_counts()

    # Read back which indices the quantum circuit actually found
    shots_total = sum(counts.values())
    found = []
    for bitstring, freq in counts.items():
        index = int(bitstring, 2)
        if index in marked_indices and (freq / shots_total) > 0.05:
            found.append(index)

    return jsonify({
        'steps': iterations,
        'found': found,
        'totalBalls': count
    })


if __name__ == '__main__':
    app.run(port=5000, debug=True)
