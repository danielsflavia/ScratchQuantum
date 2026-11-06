# ScratchQuantum

A Scratch 3 editor that teaches quantum computing to middle schoolers. Quantum blocks call a real
Qiskit Aer simulator through a small local Python server; everything else is plain JavaScript.
Games and tutorials are picked from a **Quantum Games** menu inside the editor (or a `?game=` link).

## Run it

```
./start.sh
```

Starts the quantum server (`http://127.0.0.1:5000`) and the editor (`http://localhost:8601`).
Press Ctrl+C once to stop both. The first run creates the Python environment and installs the
editor packages, so it takes a few minutes. Needs `python3` and Node.js.

A lesson link opens a game directly: `http://localhost:8601/?game=quantum_tutorial_1`

## Where things live

| Folder | What it is |
| --- | --- |
| `games/` | **The source of truth for every game.** One folder per game, plus `manifest.json`, `_shared/` and `_template/`. |
| `games/<id>/` | `extension.js` (the game's blocks), `lessons.json` (what the robot says), `project.sb3` (the Scratch project), `build_project.py` (regenerates the `.sb3`). |
| `games/_shared/` | Code every game can use: `server.js` (talk to the Python server), `balls.js`, `lessons.js`. |
| `tools/` | `sync_games.py` installs the games into the editor; `new_game.py` starts a new one; `sb3lib.py` is the helper library a game's `build_project.py` uses to generate its Scratch project. |
| `quantum-server/` | The Flask + Qiskit server (`server.py`, `requirements.txt`). |
| `scratch-gui-develop/` | The Scratch editor. Our changes: the Quantum Games menu and `projects/` (copied to `static/games/`). |
| `scratch-vm/` | The Scratch engine (the official repo, so we cannot push to it). |
| `scratch-vm-changes/` | A copy of our `scratch-vm` changes. **This is what gets committed.** Written by `sync_games.py`. |

## Add a game

```
python3 tools/new_game.py quantum_encryption_1 "Quantum Encryption 1"
```

Then edit `games/quantum_encryption_1/lessons.json` and `extension.js`, put the Scratch project at
`games/quantum_encryption_1/project.sb3`, fill in the two TODO descriptions in `games/manifest.json`,
and run:

```
python3 tools/sync_games.py
```

Restart the editor (`./start.sh`). The game now appears in the **Quantum Games** menu, in the Extensions
picker, and at `?game=quantum_encryption_1`. Commit `games/`, `scratch-vm-changes/` and the files under
`scratch-gui-develop` that the tool changed.

`python3 tools/sync_games.py --check` shows what it would change without changing anything.
Games marked `"legacy": true` in the manifest (the first ball sorting game) are listed in the menu but
their files are never touched.

## How a game runs

1. The menu or `?game=<id>` loads the project from `scratch-gui-develop/projects/` (no download).
2. The project's blocks use the game's extension (`quantumtutorial1_...`), registered in
   `scratch-vm/src/extension-support/extension-manager.js`.
3. Quantum blocks send JSON to the Python server (`games/_shared/server.js`): `/grover` for the ball
   search, `/flip` for the one-qubit coin. The server runs the circuit on Qiskit Aer and the result
   comes back to the block.
4. If the server is not running, a quantum search reports `-1` steps.

## Troubleshooting

- **Port 5000 already in use:** `lsof -ti :5000 | xargs kill`, then `./start.sh`.
- **Menu or game missing:** run `python3 tools/sync_games.py`, then restart the editor.
- **Quantum search shows -1 steps:** the Python server is not running.
