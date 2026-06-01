const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');
const Cast = require('../../util/cast');

// Reusing the lock icon from the password cracker extension
const blockIconURI = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgdmlld0JveD0iMCAwIDQwIDQwIj48cmVjdCB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHJ4PSI2IiBmaWxsPSIjMUExQTJFIi8+PHJlY3QgeD0iMTIiIHk9IjgiIHdpZHRoPSIxNiIgaGVpZ2h0PSIxMiIgcng9IjMiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0ZGRDcwMCIgc3Ryb2tlLXdpZHRoPSIyLjUiLz48cmVjdCB4PSI4IiB5PSIxOCIgd2lkdGg9IjI0IiBoZWlnaHQ9IjE2IiByeD0iMyIgZmlsbD0iI0ZGRDcwMCIvPjxjaXJjbGUgY3g9IjIwIiBjeT0iMjYiIHI9IjMiIGZpbGw9IiMxQTFBMkUiLz48L3N2Zz4=';

class Scratch3PostQuantumCryptology {
    constructor (runtime) {
        this.runtime = runtime;
        this.secretData = '';
        this.originalSecretData = '';
        this.hashedData = '';
        this.hashBits = 8;
        this.classicalSteps = 0;
        this.quantumSteps = 0;
        this.decryptTime = '0 seconds';
    }

    getInfo () {
        return {
            id: 'postQuantumCryptology',
            name: 'Post Quantum Cryptology',
            blockIconURI: blockIconURI,
            color1: '#1A1A2E',
            color2: '#16213E',
            blocks: [
                {
                    opcode: 'createSecretData',
                    blockType: BlockType.COMMAND,
                    text: 'create secret data [DATA]',
                    arguments: {
                        DATA: {type: ArgumentType.STRING, defaultValue: 'my secret'}
                    }
                },
                {
                    opcode: 'setNormalComplexity',
                    blockType: BlockType.COMMAND,
                    text: 'set to normal hash complexity'
                },
                {
                    opcode: 'setIncreasedComplexity',
                    blockType: BlockType.COMMAND,
                    text: 'increase hash bits to [BITS]',
                    arguments: {
                        BITS: {type: ArgumentType.STRING, menu: 'hashBits', defaultValue: '8'}
                    }
                },
                {
                    opcode: 'quantumDeceptionAttempt',
                    blockType: BlockType.COMMAND,
                    text: 'deception attempt using quantum computing'
                },
                {
                    opcode: 'getSecretData',
                    blockType: BlockType.REPORTER,
                    text: 'secret data'
                },
                {
                    opcode: 'getHashBits',
                    blockType: BlockType.REPORTER,
                    text: 'current hash bits'
                },
                {
                    opcode: 'getClassicalSteps',
                    blockType: BlockType.REPORTER,
                    text: 'classical attack steps'
                },
                {
                    opcode: 'getQuantumSteps',
                    blockType: BlockType.REPORTER,
                    text: 'quantum attack steps'
                },
                {
                    opcode: 'getDecryptTime',
                    blockType: BlockType.REPORTER,
                    text: 'time to crack hash'
                }
            ],
            menus: {
                hashBits: {
                    acceptReporters: false,
                    items: ['1', '2', '4', '8', '16', '32', '64', '128', '256']
                }
            }
        };
    }

    createSecretData (args) {
        this.secretData = Cast.toString(args.DATA);
        this.originalSecretData = this.secretData;
        this.hashedData = '';
    }

    setNormalComplexity () {
        this.hashBits = 8;
        this._recalcAttackSteps();
        this.hashedData = this._hashData(this.originalSecretData || this.secretData, this.hashBits);
    }

    setIncreasedComplexity (args) {
        const bits = parseInt(Cast.toString(args.BITS), 10);
        this.hashBits = isNaN(bits) ? 8 : bits;
        this._recalcAttackSteps();
        this.hashedData = this._hashData(this.originalSecretData || this.secretData, this.hashBits);
    }

    // Classical tries every possible hash value: 2^bits operations
    // Quantum (Grover's algorithm) needs only sqrt(2^bits) = 2^(bits/2) operations
    _recalcAttackSteps () {
        this.classicalSteps = Math.pow(2, this.hashBits);
        this.quantumSteps = Math.round(Math.pow(2, this.hashBits / 2));
        this.decryptTime = this._stepsToTime(this.quantumSteps);
    }

    // djb2-style hash with seeding to fill as many hex digits as hashBits requires
    _hashData (data, bits) {
        const hexDigits = Math.ceil(bits / 4);
        let result = '';
        let seed = 0;
        while (result.length < hexDigits) {
            let h = (seed ^ 5381) >>> 0;
            for (let i = 0; i < data.length; i++) {
                h = (Math.imul(h, 33) ^ data.charCodeAt(i)) >>> 0;
            }
            result += h.toString(16).padStart(8, '0');
            seed++;
        }
        return '0x' + result.substring(0, hexDigits).toUpperCase();
    }

    // Assumes a quantum computer running 1 billion operations per second
    _stepsToTime (steps) {
        const seconds = steps / 1e9;
        if (seconds < 1e-6) return `${(seconds * 1e9).toFixed(2)} nanoseconds`;
        if (seconds < 1e-3) return `${(seconds * 1e6).toFixed(2)} microseconds`;
        if (seconds < 1)    return `${(seconds * 1e3).toFixed(2)} milliseconds`;
        if (seconds < 60)   return `${seconds.toFixed(2)} seconds`;
        if (seconds < 3600) return `${(seconds / 60).toFixed(2)} minutes`;
        if (seconds < 86400)     return `${(seconds / 3600).toFixed(2)} hours`;
        if (seconds < 31536000)  return `${(seconds / 86400).toFixed(2)} days`;
        if (seconds < 3.154e13)  return `${(seconds / 31536000).toFixed(2)} years`;
        return `${(seconds / 31536000).toExponential(2)} years`;
    }

    quantumDeceptionAttempt () {
        this._recalcAttackSteps();
        if (this.hashedData) {
            this.hashedData = '';
        }
    }

    getSecretData ()       { return this.hashedData || this.secretData; }
    getHashBits ()         { return this.hashBits; }
    getClassicalSteps ()   { return this.classicalSteps; }
    getQuantumSteps ()     { return this.quantumSteps; }
    getDecryptTime ()      { return this.decryptTime; }
}

module.exports = Scratch3PostQuantumCryptology;
