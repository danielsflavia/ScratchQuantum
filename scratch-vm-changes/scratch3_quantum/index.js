const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');
const Cast = require('../../util/cast');
const log = require('../../util/log');

const blockIconURI = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIyMCIgY3k9IjIwIiByPSIxOCIgZmlsbD0iIzRDOTdGRiIvPjwvc3ZnPg==';

const QUANTUM_SERVER_URL = 'http://localhost:5000';
const COLORS = ['red', 'blue', 'green', 'yellow'];
const MAX_BALLS = 16; // the stage layout fits 16 balls in one row

class Scratch3QuantumBlocks {
    constructor (runtime) {
        this.runtime = runtime;
        this._balls = [];   // e.g. ['red', 'blue', 'red', ...]
        this._found = [];   // 0-based indices of balls the last search found
        this._steps = 0;
    }

    getInfo () {
        return {
            id: 'quantum',
            name: 'Quantum Ball Sorter',
            blockIconURI: blockIconURI,
            blocks: [
                {
                    opcode: 'makeBalls',
                    blockType: BlockType.COMMAND,
                    text: 'create [COUNT] random balls',
                    arguments: {
                        COUNT: {type: ArgumentType.NUMBER, defaultValue: 16}
                    }
                },
                {
                    opcode: 'colorOfBall',
                    blockType: BlockType.REPORTER,
                    text: 'color of ball [INDEX]',
                    arguments: {
                        INDEX: {type: ArgumentType.NUMBER, defaultValue: 1}
                    }
                },
                {
                    opcode: 'findClassical',
                    blockType: BlockType.COMMAND,
                    text: 'find [COLOR] balls using regular computer',
                    arguments: {
                        COLOR: {type: ArgumentType.STRING, menu: 'colors', defaultValue: 'red'}
                    }
                },
                {
                    opcode: 'findQuantum',
                    blockType: BlockType.COMMAND,
                    text: 'find [COLOR] balls using quantum computer',
                    arguments: {
                        COLOR: {type: ArgumentType.STRING, menu: 'colors', defaultValue: 'red'}
                    }
                },
                {
                    opcode: 'foundPosition',
                    blockType: BlockType.REPORTER,
                    text: 'found position of ball [INDEX]',
                    arguments: {
                        INDEX: {type: ArgumentType.NUMBER, defaultValue: 1}
                    }
                },
                {
                    opcode: 'getSteps',
                    blockType: BlockType.REPORTER,
                    text: 'steps taken'
                },
                {
                    opcode: 'getFoundCount',
                    blockType: BlockType.REPORTER,
                    text: 'balls found'
                }
            ],
            menus: {
                colors: {
                    acceptReporters: true,
                    items: COLORS
                }
            }
        };
    }

    // Create one shared set of balls that both searches (and the sprites) use.
    makeBalls (args) {
        const requested = Math.round(Cast.toNumber(args.COUNT));
        const count = Math.min(MAX_BALLS, Math.max(1, requested));
        this._balls = [];
        for (let i = 0; i < count; i++) {
            this._balls.push(COLORS[Math.floor(Math.random() * COLORS.length)]);
        }
        this._found = [];
        this._steps = 0;
    }

    // Ball numbers are 1-based in Scratch, 0-based in JavaScript.
    colorOfBall (args) {
        const index = Cast.toNumber(args.INDEX) - 1;
        return this._balls[index] || '';
    }

    // Classical search: look at balls one at a time, so N balls = N steps.
    findClassical (args) {
        const color = Cast.toString(args.COLOR);
        let steps = 0;
        const found = [];
        for (let i = 0; i < this._balls.length; i++) {
            steps++;
            if (this._balls[i] === color) {
                found.push(i);
            }
        }
        this._steps = steps;
        this._found = found;
        log.log(`Classical: ${steps} steps, found ${found.length} ${color} balls`);
    }

    // Quantum search: send the SAME balls to the Python server, which runs
    // Grover's algorithm on the Qiskit Aer simulator.
    findQuantum (args) {
        const color = Cast.toString(args.COLOR);
        return fetch(`${QUANTUM_SERVER_URL}/grover`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({balls: this._balls, color: color})
        })
            .then(response => {
                if (!response.ok) {
                    throw new Error(`Server returned ${response.status}`);
                }
                return response.json();
            })
            .then(data => {
                this._steps = data.steps;
                this._found = data.found.slice().sort((a, b) => a - b);
                log.log(`Quantum: ${data.steps} Grover iterations, found ${data.found.length} ${color} balls`);
            })
            .catch(err => {
                log.warn('Quantum server not reachable. Is the Python server running?', err);
                this._steps = -1;
                this._found = [];
            });
    }

    // 0 = this ball was not found. 1, 2, 3... = its spot in the "found" tray.
    foundPosition (args) {
        const index = Cast.toNumber(args.INDEX) - 1;
        return this._found.indexOf(index) + 1;
    }

    getSteps () {
        return this._steps;
    }

    getFoundCount () {
        return this._found.length;
    }
}

module.exports = Scratch3QuantumBlocks;
