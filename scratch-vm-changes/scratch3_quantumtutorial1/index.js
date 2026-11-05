const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');
const Cast = require('../../util/cast');
const log = require('../../util/log');

const blockIconURI = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIyMCIgY3k9IjIwIiByPSIxOCIgZmlsbD0iIzRDOTdGRiIvPjwvc3ZnPg==';

const QUANTUM_SERVER_URL = 'http://localhost:5000';
const COLORS = ['red', 'blue', 'green', 'yellow'];
const MAX_BALLS = 16; // the stage layout fits 16 balls in one row

// Kid-friendly lesson text. Edit these lines to change what the robot says.
// 1 = definition, 2-4 = the 3 areas, 5-7 = the 3 outcomes, 8-10 = game steps.
const LESSONS = [
    '',
    'Hi, I\'m Qubit! Today you will learn about Quantum Information Science, or QIS. It is the study of how tiny quantum things, like atoms and light, can store, send and measure information in new ways. (Press SPACE)',
    'QIS Area 1: Quantum COMPUTING. A normal computer checks a library one book at a time. A quantum computer can use special tricks to find the right book with far fewer checks. You will see this in the game! (Press SPACE)',
    'QIS Area 2: Quantum COMMUNICATION. Think of a spy letter that self-destructs if anyone peeks. Quantum messages change when someone looks at them, so a snooper gets caught. (Press SPACE)',
    'QIS Area 3: Quantum SENSING. A normal sensor is like a bright flashlight. A quantum sensor is like feeling in the dark with super-sensitive fingertips: it can notice tiny changes. (Press SPACE)',
    'Outcome 1: QIS has already helped create technology you use. Quantum atomic clocks keep the time that GPS needs to find your location. (Press SPACE)',
    'Outcome 2: QIS is creating new STEM careers! Physicists, coders, engineers and codemakers all work together on quantum technology. (Press SPACE)',
    'Outcome 3: Learning QIS helps you understand modern science and explore jobs of the future. Now let\'s try a quantum computing search! (Press SPACE)',
    'Your turn! Click every RED ball. Each click counts as one step. Try to take as few steps as you can!',
    'Great job! Now watch a regular computer find the red balls. It checks one ball at a time, like reading every book in the library.',
    'Now the quantum computer! It uses a quantum trick called Grover\'s search, running on a real quantum simulator, to find the red balls in just a few steps.'
];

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
        const requested = Math.round(Cast.toNumber(args.COUNT));
        const count = Math.min(MAX_BALLS, Math.max(1, requested));
        this._balls = [];
        for (let i = 0; i < count; i++) {
            this._balls.push(COLORS[Math.floor(Math.random() * COLORS.length)]);
        }
        // Make sure every color appears at least once, so there is always
        // something to find (needs at least as many balls as colors).
        if (count >= COLORS.length) {
            const spots = [];
            for (let i = 0; i < count; i++) spots.push(i);
            for (let i = spots.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [spots[i], spots[j]] = [spots[j], spots[i]];
            }
            COLORS.forEach((color, k) => {
                this._balls[spots[k]] = color;
            });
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

    countColor (args) {
        const color = Cast.toString(args.COLOR);
        return this._balls.filter(c => c === color).length;
    }

    lessonText (args) {
        const n = Math.round(Cast.toNumber(args.NUMBER));
        return LESSONS[n] || '';
    }

    resultMessage (args) {
        const you = Math.round(Cast.toNumber(args.YOU));
        const classical = Math.round(Cast.toNumber(args.CLASSICAL));
        const quantum = Math.round(Cast.toNumber(args.QUANTUM));
        const verdict = quantum < classical ?
            'The quantum computer was faster! With more balls, the gap gets even bigger.' :
            'This time the quantum computer did not save steps. Try again!';
        return `You took ${you} steps. A regular computer took ${classical}. ` +
            `The quantum computer took ${quantum}. ${verdict} Click the green flag to play again.`;
    }

    getSteps () {
        return this._steps;
    }

    getFoundCount () {
        return this._found.length;
    }
}

module.exports = Scratch3QuantumTutorial1Blocks;
