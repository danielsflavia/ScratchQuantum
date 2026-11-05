const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');
const Cast = require('../../util/cast');
const log = require('../../util/log');

// Shared helpers (installed from games/_shared by tools/sync_games.py)
const {COLORS, makeBalls, classicalSearch, countColor} = require('../quantum_common/balls');
const {groverSearch} = require('../quantum_common/server');
const {lessonAt, resultMessage} = require('../quantum_common/lessons');

// Lesson text lives in lessons.json next to this file. Edit it there, not here.
// 1 = definition, 2-4 = the 3 areas, 5-7 = the 3 outcomes, 8-10 = game steps.
const LESSONS = require('./lessons.json');

const blockIconURI = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIyMCIgY3k9IjIwIiByPSIxOCIgZmlsbD0iIzRDOTdGRiIvPjwvc3ZnPg==';

class Scratch3QuantumTutorial1Blocks {
    constructor (runtime) {
        this.runtime = runtime;
        this._balls = [];   // e.g. ['red', 'blue', 'red', ...]
        this._found = [];   // 0-based indices of balls the last search found
        this._steps = 0;
    }

    getInfo () {
        return {
            id: 'quantumtutorial1',
            name: 'Quantum Tutorial 1 (Ball Sorting)',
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
                    opcode: 'countColor',
                    blockType: BlockType.REPORTER,
                    text: 'how many [COLOR] balls',
                    arguments: {
                        COLOR: {type: ArgumentType.STRING, menu: 'colors', defaultValue: 'red'}
                    }
                },
                {
                    opcode: 'lessonText',
                    blockType: BlockType.REPORTER,
                    text: 'lesson text [NUMBER]',
                    arguments: {
                        NUMBER: {type: ArgumentType.NUMBER, defaultValue: 1}
                    }
                },
                {
                    opcode: 'resultMessage',
                    blockType: BlockType.REPORTER,
                    text: 'result message you [YOU] classical [CLASSICAL] quantum [QUANTUM]',
                    arguments: {
                        YOU: {type: ArgumentType.NUMBER, defaultValue: 0},
                        CLASSICAL: {type: ArgumentType.NUMBER, defaultValue: 16},
                        QUANTUM: {type: ArgumentType.NUMBER, defaultValue: 1}
                    }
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
        this._balls = makeBalls(Math.round(Cast.toNumber(args.COUNT)));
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
        const result = classicalSearch(this._balls, color);
        this._steps = result.steps;
        this._found = result.found;
        log.log(`Classical: ${result.steps} steps, found ${result.found.length} ${color} balls`);
    }

    // Quantum search: send the SAME balls to the Python server, which runs
    // Grover's algorithm on the Qiskit Aer simulator.
    findQuantum (args) {
        const color = Cast.toString(args.COLOR);
        return groverSearch(this._balls, color).then(result => {
            this._steps = result.steps;
            this._found = result.found;
        });
    }

    // 0 = this ball was not found. 1, 2, 3... = its spot in the "found" tray.
    foundPosition (args) {
        const index = Cast.toNumber(args.INDEX) - 1;
        return this._found.indexOf(index) + 1;
    }

    countColor (args) {
        return countColor(this._balls, Cast.toString(args.COLOR));
    }

    lessonText (args) {
        return lessonAt(LESSONS, Math.round(Cast.toNumber(args.NUMBER)));
    }

    resultMessage (args) {
        return resultMessage(
            Math.round(Cast.toNumber(args.YOU)),
            Math.round(Cast.toNumber(args.CLASSICAL)),
            Math.round(Cast.toNumber(args.QUANTUM))
        );
    }

    getSteps () {
        return this._steps;
    }

    getFoundCount () {
        return this._found.length;
    }
}

module.exports = Scratch3QuantumTutorial1Blocks;
