const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');
const Cast = require('../../util/cast');

// Shared helpers (installed from games/_shared by tools/sync_games.py)
const {postJson} = require('../quantum_common/server');
const {lessonAt} = require('../quantum_common/lessons');

// Lesson text lives in lessons.json next to this file. Edit it there, not here.
// 1 = hello, 2 = regular coin, 3 = superposition, 4 = measuring, 5 = collapse + flip again,
// 6 = same or different, 7 = measuring 1000, 8 = wrap-up, 9 = "server not running".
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
                    opcode: 'headsBar',
                    blockType: BlockType.REPORTER,
                    text: 'heads bar [STEP]',
                    arguments: {
                        STEP: {type: ArgumentType.NUMBER, defaultValue: 0}
                    }
                },
                {
                    opcode: 'tailsBar',
                    blockType: BlockType.REPORTER,
                    text: 'tails bar [STEP]',
                    arguments: {
                        STEP: {type: ArgumentType.NUMBER, defaultValue: 0}
                    }
                },
                {
                    opcode: 'batchMessage',
                    blockType: BlockType.REPORTER,
                    text: 'batch message'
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

    // Bar costume name ('bar0'..'bar20') for one side. STEP counts up 0..20 so the bar grows
    // until it reaches its final height (the share of all measurements, 50% = bar10).
    _bar (count, step) {
        const total = this._batch.heads + this._batch.tails;
        const finalHeight = total ? Math.round(20 * count / total) : 0;
        const now = Math.min(Math.max(0, Math.round(Cast.toNumber(step))), finalHeight);
        return `bar${now}`;
    }

    headsBar (args) {
        return this._bar(this._batch.heads, args.STEP);
    }

    tailsBar (args) {
        return this._bar(this._batch.tails, args.STEP);
    }

    batchMessage () {
        const {heads, tails} = this._batch;
        return `${heads} heads and ${tails} tails out of ${heads + tails}. Every single flip was a surprise, ` +
            'but together they make a pattern: about half and half. That is probability! (Press SPACE)';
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
}

module.exports = Scratch3QuantumTutorial2Blocks;
