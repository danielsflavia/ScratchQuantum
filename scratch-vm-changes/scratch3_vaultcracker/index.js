const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');
const Cast = require('../../util/cast');

// Shared helpers (installed from games/_shared by tools/sync_games.py)
const {postJson} = require('../quantum_common/server');

const MAX_SWITCHES = 8;

const blockIconURI = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIyMCIgY3k9IjIwIiByPSIxOCIgZmlsbD0iIzRDOTdGRiIvPjwvc3ZnPg==';

// Vault Cracker blocks. Kids only need these:
//   make a new vault, is switch in the code?, quantum scan, quantum scan found switch?, server not reachable?
class Scratch3VaultCrackerBlocks {
    constructor (runtime) {
        this.runtime = runtime;
        this._code = [];      // the secret: true = this switch is in the code
        this._found = [];     // what the quantum scan found
        this._failed = false; // true if the quantum server could not be reached
    }

    getInfo () {
        return {
            id: 'vaultcracker',
            name: 'Vault Cracker',
            blockIconURI: blockIconURI,
            blocks: [
                {
                    opcode: 'newVault',
                    blockType: BlockType.COMMAND,
                    text: 'make a new vault with [COUNT] switches',
                    arguments: {
                        COUNT: {type: ArgumentType.NUMBER, defaultValue: 8}
                    }
                },
                {
                    opcode: 'isInCode',
                    blockType: BlockType.BOOLEAN,
                    text: 'is switch [SWITCH] in the code? (classical test)',
                    arguments: {
                        SWITCH: {type: ArgumentType.NUMBER, defaultValue: 1}
                    }
                },
                {
                    opcode: 'quantumScan',
                    blockType: BlockType.COMMAND,
                    text: 'quantum scan the vault'
                },
                {
                    opcode: 'quantumFound',
                    blockType: BlockType.BOOLEAN,
                    text: 'did the quantum scan find switch [SWITCH]?',
                    arguments: {
                        SWITCH: {type: ArgumentType.NUMBER, defaultValue: 1}
                    }
                },
                {
                    opcode: 'serverFailed',
                    blockType: BlockType.BOOLEAN,
                    text: 'quantum server not reachable?'
                }
            ]
        };
    }

    // Pick a new secret code. At least one switch is in the code and (with 3+ switches) at least one is not.
    newVault (args) {
        const count = Math.min(MAX_SWITCHES, Math.max(1, Math.round(Cast.toNumber(args.COUNT))));
        let code;
        do {
            code = Array.from({length: count}, () => Math.random() < 0.5);
        } while (!code.some(Boolean) || (count > 2 && code.every(Boolean)));
        this._code = code;
        this._found = [];
        this._failed = false;
    }

    // Pressing a key before the green flag still works: make a vault if there is none yet.
    _ensureVault () {
        if (this._code.length === 0) {
            this.newVault({COUNT: 8});
        }
    }

    // The classical way: test one switch. This takes one try per switch.
    isInCode (args) {
        this._ensureVault();
        return this._code[Math.round(Cast.toNumber(args.SWITCH)) - 1] === true;
    }

    // The quantum way: the Python server runs the Bernstein-Vazirani circuit on the Qiskit Aer
    // simulator. Every switch is in superposition, the vault is asked ONE question, and the
    // measurement gives the whole code at once.
    quantumScan () {
        this._ensureVault();
        const code = this._code.map(on => (on ? '1' : '0')).join('');
        return postJson('/vault', {code})
            .then(data => {
                this._found = data.found.split('').map(c => c === '1');
                this._failed = this._found.length !== this._code.length;
            })
            .catch(() => {
                this._found = [];
                this._failed = true;
            });
    }

    quantumFound (args) {
        return this._found[Math.round(Cast.toNumber(args.SWITCH)) - 1] === true;
    }

    serverFailed () {
        return this._failed;
    }
}

module.exports = Scratch3VaultCrackerBlocks;
