// Shared by every quantum game: talking to the Python quantum server.
// Installed to scratch-vm/src/extensions/quantum_common/ by tools/sync_games.py.
const log = require('../../util/log');

// One place to change the server address (for example when the server is hosted).
const SERVER_URL = 'http://localhost:5000';

// POST JSON to the server and resolve with the parsed JSON reply (rejects on any failure).
const postJson = (path, body) => fetch(`${SERVER_URL}${path}`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body)
}).then(response => {
    if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
    }
    return response.json();
});

// Grover search on the Qiskit Aer simulator. Never rejects:
// on failure it resolves {ok: false, steps: -1, found: []} so a game can show a friendly message.
const groverSearch = (balls, color) => postJson('/grover', {balls, color})
    .then(data => {
        log.log(`Quantum: ${data.steps} Grover iterations, found ${data.found.length} ${color} balls`);
        return {ok: true, steps: data.steps, found: data.found.slice().sort((a, b) => a - b)};
    })
    .catch(err => {
        log.warn('Quantum server not reachable. Is the Python server running?', err);
        return {ok: false, steps: -1, found: []};
    });

module.exports = {SERVER_URL, postJson, groverSearch};
