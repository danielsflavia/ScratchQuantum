const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');
const Cast = require('../../util/cast');

// Shared helpers (installed from games/_shared by tools/sync_games.py)
const {postJson} = require('../quantum_common/server');
const {lessonAt} = require('../quantum_common/lessons');

// Lesson text lives in lessons.json next to this file. Edit it there, not here.
// 1 = hello, 2 = regular coin, 3 = superposition, 4 = measuring, 5 = collapse, 6 = your turn,
// 7 = measure 1000 times, 8 = wrap-up, 9 = "server not running".
const LESSONS = require('./lessons.json');

const blockIconURI = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIyMCIgY3k9IjIwIiByPSIxOCIgZmlsbD0iIzRDOTdGRiIvPjwvc3ZnPg==';

class Scratch3QuantumTutorial2Blocks {
    constructor (runtime) {
        this.runtime = runtime;
        this._last = '';      // 'heads', 'tails' or '' (nothing yet)
        this._failed = false; // true if the quantum server could not be reached
        this._batch = {heads: 0, tails: 0};
    }

    getInfo () {
        return {
            id: 'quantumtutorial2',
            name: 'Quantum Tutorial 2 (Superposition)',
            blockIconURI: blockIconURI,
            blocks: [
                {
                    opcode: 'measureQuantum',
                    blockType: BlockType.COMMAND,
                    text: 'measure the quantum coin'
                },
                {
                    opcode: 'measureBatch',
                    blockType: BlockType.COMMAND,
                    text: 'measure the quantum coin [COUNT] times at once',
                    arguments: {
                        COUNT: {type: ArgumentType.NUMBER, defaultValue: 1000}
                    }
                },
                {
                    opcode: 'lastResult',
                    blockType: BlockType.REPORTER,
                    text: 'last result'
                },
                {
                    opcode: 'serverFailed',
                    blockType: BlockType.BOOLEAN,
                    text: 'quantum server not reachable?'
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
                    opcode: 'batchHeads',
                    blockType: BlockType.REPORTER,
                    text: 'heads in batch'
                },
                {
                    opcode: 'batchTails',
                    blockType: BlockType.REPORTER,
                    text: 'tails in batch'
                },
                {
                    opcode: 'batchMessage',
                    blockType: BlockType.REPORTER,
                    text: 'batch message'
                },
                {
                    opcode: 'summaryMessage',
                    blockType: BlockType.REPORTER,
                    text: 'summary message heads [HEADS] tails [TAILS]',
                    arguments: {
                        HEADS: {type: ArgumentType.NUMBER, defaultValue: 0},
                        TAILS: {type: ArgumentType.NUMBER, defaultValue: 0}
                    }
                }
            ]
        };
    }

    // Ask the Python server to put one qubit in superposition (a Hadamard gate) and
    // measure it. The real Qiskit Aer simulator picks heads (0) or tails (1).
    measureQuantum () {
        return postJson('/flip', {shots: 1})
            .then(data => {
                this._last = data.results[0] || '';
                this._failed = this._last === '';
            })
            .catch(() => {
                this._last = '';
                this._failed = true;
            });
    }

    // Many measurements in one request (each one is a fresh qubit put in superposition and measured).
    measureBatch (args) {
        const count = Math.min(1024, Math.max(1, Math.round(Cast.toNumber(args.COUNT))));
        return postJson('/flip', {shots: count})
            .then(data => {
                this._batch = {heads: data.heads, tails: data.tails};
                this._failed = false;
            })
            .catch(() => {
                this._batch = {heads: 0, tails: 0};
                this._failed = true;
            });
    }

    batchHeads () {
        return this._batch.heads;
    }

    batchTails () {
        return this._batch.tails;
    }

    batchMessage () {
        const {heads, tails} = this._batch;
        return `${heads + tails} measurements: ${heads} heads and ${tails} tails. Every single flip was a ` +
            'surprise, but the pattern is close to half and half. That is probability! (Press SPACE)';
    }

    lastResult () {
        return this._last;
    }

    serverFailed () {
        return this._failed;
    }

    lessonText (args) {
        return lessonAt(LESSONS, Math.round(Cast.toNumber(args.NUMBER)));
    }

    summaryMessage (args) {
        const heads = Math.round(Cast.toNumber(args.HEADS));
        const tails = Math.round(Cast.toNumber(args.TAILS));
        return `You measured ${heads + tails} times and got ${heads} heads and ${tails} tails. ` +
            'With only a few flips the counts can be uneven, and you could not predict any single one. (Press SPACE)';
    }
}

module.exports = Scratch3QuantumTutorial2Blocks;
