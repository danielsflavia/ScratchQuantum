const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');
const Cast = require('../../util/cast');

const blockIconURI = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgdmlld0JveD0iMCAwIDQwIDQwIj48Y2lyY2xlIGN4PSIyMCIgY3k9IjIwIiByPSIxOCIgZmlsbD0iIzU5MzhCMiIvPjx0ZXh0IHg9IjIwIiB5PSIyNiIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2ZmZiIgZm9udC1zaXplPSIyMCIgZm9udC1mYW1pbHk9Im1vbm9zcGFjZSIgZm9udC13ZWlnaHQ9ImJvbGQiPlE8L3RleHQ+PC9zdmc+';

class Scratch3QubitBlocks {
    constructor (runtime) {
        this.runtime = runtime;
        this.qubit = '0';
    }

    getInfo () {
        return {
            id: 'qubit',
            name: 'Quantum Qubit',
            blockIconURI: blockIconURI,
            color1: '#5938B2',
            color2: '#4C2FA0',
            blocks: [
                {
                    opcode: 'setQubit',
                    blockType: BlockType.COMMAND,
                    text: 'set qubit to [VALUE]',
                    arguments: {
                        VALUE: {
                            type: ArgumentType.STRING,
                            menu: 'qubitValues',
                            defaultValue: '0'
                        }
                    }
                },
                {
                    opcode: 'superposition',
                    blockType: BlockType.COMMAND,
                    text: 'put qubit in superposition'
                },
                {
                    opcode: 'measure',
                    blockType: BlockType.COMMAND,
                    text: 'measure qubit (collapse it!)'
                },
                {
                    opcode: 'getQubit',
                    blockType: BlockType.REPORTER,
                    text: 'qubit value'
                },
                {
                    opcode: 'isSuperposition',
                    blockType: BlockType.BOOLEAN,
                    text: 'qubit is in superposition?'
                }
            ],
            menus: {
                qubitValues: {
                    acceptReporters: false,
                    items: [
                        { text: '0', value: '0' },
                        { text: '1', value: '1' }
                    ]
                }
            }
        };
    }

    setQubit (args) {
        this.qubit = Cast.toString(args.VALUE);
    }

    superposition () {
        this.qubit = 'superposition';
    }

    measure () {
        if (this.qubit === 'superposition') {
            this.qubit = Math.random() < 0.5 ? '0' : '1';
        }
    }

    getQubit ()        { return this.qubit; }
    isSuperposition () { return this.qubit === 'superposition'; }
}

module.exports = Scratch3QubitBlocks;
