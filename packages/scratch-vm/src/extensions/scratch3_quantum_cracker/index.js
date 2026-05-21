const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');
const Cast = require('../../util/cast');

const blockIconURI = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgdmlld0JveD0iMCAwIDQwIDQwIj48cmVjdCB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHJ4PSI2IiBmaWxsPSIjMUExQTJFIi8+PHJlY3QgeD0iMTIiIHk9IjgiIHdpZHRoPSIxNiIgaGVpZ2h0PSIxMiIgcng9IjMiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGRDcwMCIgc3Ryb2tlLXdpZHRoPSIyLjUiLz48cmVjdCB4PSI4IiB5PSIxOCIgd2lkdGg9IjI0IiBoZWlnaHQ9IjE2IiByeD0iMyIgZmlsbD0iI0ZGRDcwMCIvPjxjaXJjbGUgY3g9IjIwIiBjeT0iMjYiIHI9IjMiIGZpbGw9IiMxQTFBMkUiLz48L3N2Zz4=';

class Scratch3QuantumCracker {
    constructor (runtime) {
        this.runtime = runtime;
        this.password = '1234';
        this.classicalGuesses = 0;
        this.quantumGuesses = 0;
    }

    getInfo () {
        return {
            id: 'quantumCracker',
            name: 'Password Cracker',
            blockIconURI: blockIconURI,
            color1: '#1A1A2E',
            color2: '#16213E',
            blocks: [
                {
                    opcode: 'setPassword',
                    blockType: BlockType.COMMAND,
                    text: 'set secret password to [PASS]',
                    arguments: {
                        PASS: { type: ArgumentType.STRING, defaultValue: '1234' }
                    }
                },
                {
                    opcode: 'classicalCrack',
                    blockType: BlockType.COMMAND,
                    text: 'classical computer: crack it'
                },
                {
                    opcode: 'quantumCrack',
                    blockType: BlockType.COMMAND,
                    text: 'quantum computer: crack it'
                },
                {
                    opcode: 'getClassicalGuesses',
                    blockType: BlockType.REPORTER,
                    text: 'classical guesses'
                },
                {
                    opcode: 'getQuantumGuesses',
                    blockType: BlockType.REPORTER,
                    text: 'quantum guesses'
                }
            ],
            menus: {}
        };
    }

    setPassword (args) {
        this.password = Cast.toString(args.PASS).slice(0, 4).padStart(4, '0');
        this.classicalGuesses = 0;
        this.quantumGuesses = 0;
    }

    // Classical: tries every combo from 0000 upward one by one
    classicalCrack () {
        this.classicalGuesses = 0;
        let found = false;
        for (let i = 0; i <= 9999; i++) {
            this.classicalGuesses++;
            if (String(i).padStart(4, '0') === this.password) {
                found = true;
                break;
            }
        }
    }

    // Quantum (Grover's simulation): finds it in ~sqrt(10000) = ~100 steps
    quantumCrack () {
        const target = parseInt(this.password, 10);
        const total = 10000;
        const sqrtTotal = Math.sqrt(total); // ~100
        this.quantumGuesses = 0;
        let found = false;
        while (!found) {
            this.quantumGuesses++;
            const ratio = this.quantumGuesses / sqrtTotal;
            const probability = Math.min(0.99, ratio * ratio);
            if (Math.random() < probability) {
                found = true;
            }
        }
    }

    getClassicalGuesses () { return this.classicalGuesses; }
    getQuantumGuesses ()   { return this.quantumGuesses; }
}

module.exports = Scratch3QuantumCracker;
