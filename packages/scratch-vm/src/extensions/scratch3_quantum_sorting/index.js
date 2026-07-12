const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');
const TargetType = require('../../extension-support/target-type');
const Cast = require('../../util/cast');
const formatMessage = require('format-message');
const Sprite = require('../../sprites/sprite');

/**
 * Icon svg for the extension
 * @type {string}
 */
const blockIconURI = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgdmlld0JveD0iMCAwIDQwIDQwIj48Y2lyY2xlIGN4PSIyMCIgY3k9IjIwIiByPSIxNiIgZmlsbD0iIzlCNEQ5NiIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIiLz48Y2lyY2xlIGN4PSIxNCIgY3k9IjE0IiByPSIyIiBmaWxsPSIjZmZmIi8+PGNpcmNsZSBjeD0iMjYiIGN5PSIxNCIgcj0iMiIgZmlsbD0iI2ZmZiIvPjxjaXJjbGUgY3g9IjE0IiBjeT0iMjYiIHI9IjIiIGZpbGw9IiNmZmYiLz48Y2lyY2xlIGN4PSIyNiIgY3k9IjI2IiByPSIyIiBmaWxsPSIjZmZmIi8+PHBvbHlsaW5lIHBvaW50cz0iMjAgMTAgMjAgMzAiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBvbHlsaW5lIHBvaW50cz0iMTAgMjAgMzAgMjAiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIyIi8+PC9zdmc+';

// Bin grid: each bin holds sorted balls in a 4-wide grid, filling the bottom
// row first. Row count and cell size scale with how many balls exist (see
// _gridRows/_cellSize) so bigger ball counts pack in smaller, not taller.
const GRID_COLS = 4;
const BASE_CELL_SIZE = 48;
const BASE_GRID_ROWS = 2;

// Extra vertical space below each bin's bracket for its color label.
const LABEL_HEIGHT = 24;

// How long "classically sort ball" pauses the script before the next block
// runs, so kids can actually watch each ball move one at a time.
const CLASSICAL_SORT_DELAY_MS = 500;

// "Calculate Probability" fades the correct-bin sprite in and the wrong-bin
// phantom out over this many calls, starting from this many-percent ghost.
const SUPERPOSITION_STEPS = 3;
const SUPERPOSITION_START_GHOST = 50;

// How long "Calculate Probability" pauses the script before the next block
// runs, so kids can watch each step of the fade happen.
const CALCULATE_PROBABILITY_DELAY_MS = 500;

class Scratch3QuantumSorting {
    constructor (runtime) {
        this.runtime = runtime;
        this.gameState = {
            balls: [],
            bins: {
                red: [],
                blue: []
            },
            score: 0,
            measurements: 0,
            binSprites: {},
            ballSprites: {},
            phantomSprites: {},
            ballsPerColor: 4
        };

        // Bin centers on stage - grid slots are laid out relative to these.
        this.binPositions = {
            red: {x: -130, y: -60},
            blue: {x: 130, y: -60}
        };

        // Scattered starting positions for the 8 balls, above the bins.
        this.ballStartPositions = [
            {x: -190, y: 110},
            {x: -80, y: 150},
            {x: -30, y: 95},
            {x: 60, y: 145},
            {x: 150, y: 100},
            {x: -140, y: 55},
            {x: 95, y: 55},
            {x: 190, y: 150}
        ];
    }

    getInfo () {
        return {
            id: 'quantumSorting',
            name: formatMessage({
                id: 'quantumSorting.categoryName',
                default: 'Quantum Sorting Lab',
                description: 'Label for the quantum sorting extension category'
            }),
            blockIconURI: blockIconURI,
            blocks: [
                {
                    opcode: 'createBalls',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'quantumSorting.createBalls',
                        default: 'create 4 red balls and 4 blue balls',
                        description: 'Create the 8 sorting balls, 4 of each color'
                    }),
                    arguments: {}
                },
                {
                    opcode: 'createManyBalls',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'quantumSorting.createManyBalls',
                        default: 'create 8 red balls and 8 blue balls',
                        description: 'Create 16 sorting balls, 8 of each color, sized to fit the bins'
                    }),
                    arguments: {}
                },
                {
                    opcode: 'createBins',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'quantumSorting.createBins',
                        default: 'create red bin and blue bin',
                        description: 'Create the two sorting bins'
                    }),
                    arguments: {}
                },
                {
                    opcode: 'classicalSort',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'quantumSorting.classicalSort',
                        default: 'classically sort ball [BALL_ID]',
                        description: 'Check a ball\'s real color and put it into the matching bin'
                    }),
                    arguments: {
                        BALL_ID: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 1
                        }
                    },
                    filter: [TargetType.SPRITE]
                },
                {
                    opcode: 'superposeAllBalls',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'quantumSorting.superposeAllBalls',
                        default: 'put all balls into superposition',
                        description: 'Put every ball into superposition across both bins at once'
                    }),
                    arguments: {}
                },
                {
                    opcode: 'calculateProbability',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'quantumSorting.calculateProbability',
                        default: 'Calculate Probability',
                        description: 'Advance every superposed ball one step toward its correct bin'
                    }),
                    arguments: {}
                },
                {
                    opcode: 'getBallPosition',
                    blockType: BlockType.REPORTER,
                    text: formatMessage({
                        id: 'quantumSorting.getBallPosition',
                        default: 'position of ball [BALL_ID]',
                        description: 'Get current position of a ball'
                    }),
                    arguments: {
                        BALL_ID: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 1
                        }
                    },
                    filter: [TargetType.SPRITE]
                },
                {
                    opcode: 'getSuperpositionOpacity',
                    blockType: BlockType.REPORTER,
                    text: formatMessage({
                        id: 'quantumSorting.getSuperpositionOpacity',
                        default: 'opacity of ball [BALL_ID] in bin [BIN]',
                        description: 'Get the opacity percentage for a ball in superposition'
                    }),
                    arguments: {
                        BALL_ID: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 1
                        },
                        BIN: {
                            type: ArgumentType.STRING,
                            menu: 'binMenu',
                            defaultValue: 'red'
                        }
                    },
                    filter: [TargetType.SPRITE]
                },
                {
                    opcode: 'getScore',
                    blockType: BlockType.REPORTER,
                    text: formatMessage({
                        id: 'quantumSorting.getScore',
                        default: 'current sorting score',
                        description: 'Get current score'
                    }),
                    arguments: {},
                    filter: [TargetType.SPRITE]
                },
                {
                    opcode: 'getBallColor',
                    blockType: BlockType.REPORTER,
                    text: formatMessage({
                        id: 'quantumSorting.getBallColor',
                        default: 'color of ball [BALL_ID]',
                        description: 'Get the actual color of a ball'
                    }),
                    arguments: {
                        BALL_ID: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 1
                        }
                    },
                    filter: [TargetType.SPRITE]
                },
                {
                    opcode: 'resetGame',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'quantumSorting.resetGame',
                        default: 'reset quantum sorting game',
                        description: 'Reset the entire game'
                    }),
                    arguments: {},
                    filter: [TargetType.SPRITE]
                },
                {
                    opcode: 'clearVisuals',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'quantumSorting.clearVisuals',
                        default: 'clear all bins and balls',
                        description: 'Remove all visual elements'
                    }),
                    arguments: {},
                    filter: [TargetType.SPRITE]
                }
            ],
            menus: {
                binMenu: {
                    acceptReporters: true,
                    items: ['red', 'blue']
                }
            }
        };
    }

    // --- Sprite creation plumbing ---------------------------------------
    // Extensions don't get a "create a new sprite" API handed to them, so we
    // build one the same way the rest of scratch-vm does: a Sprite whose
    // first clone is registered with the runtime (see
    // src/blocks/scratch3_control.js#createClone and
    // src/sprites/sprite.js#createClone).

    _createNewSpriteTarget (name) {
        const sprite = new Sprite(null, this.runtime);
        sprite.name = name;
        const target = sprite.createClone();
        this.runtime.addTarget(target);
        return target;
    }

    // Builds a costume directly from an SVG string via the renderer, the
    // same way src/import/load-costume.js does for real projects, instead
    // of the asset/storage pipeline (which is unnecessary for costumes we
    // generate in memory). An explicit rotationCenter can be passed to pin
    // where the sprite's x/y anchors within the image (used by bins, so
    // adding a label below the bracket doesn't shift the bracket itself);
    // otherwise it's auto-computed from the image bounds as before.
    _setSvgCostume (target, svgString, costumeName, rotationCenter) {
        const skinId = this.runtime.renderer.createSVGSkin(svgString, rotationCenter);
        const resolvedCenter = rotationCenter || this.runtime.renderer.getSkinRotationCenter(skinId);
        target.addCostume({
            name: costumeName,
            bitmapResolution: 1,
            skinId: skinId,
            size: this.runtime.renderer.getSkinSize(skinId),
            rotationCenterX: resolvedCenter[0],
            rotationCenterY: resolvedCenter[1],
            dataFormat: 'svg'
        });
        target.setCostume(target.getCostumes().length - 1);
    }

    // How many grid rows a bin needs to hold every ball (superposition puts
    // every ball in every bin, so this scales with total ball count, not
    // just balls-per-color). At today's default (4 per color / 8 total)
    // this is 2, matching the original fixed grid exactly.
    _gridRows () {
        const total = (this.gameState.ballsPerColor || 4) * 2;
        return Math.ceil(total / GRID_COLS);
    }

    // Cell size shrinks as rows grow, so the bin's overall footprint stays
    // about the same height regardless of ball count.
    _cellSize () {
        return Math.round((BASE_CELL_SIZE * BASE_GRID_ROWS) / this._gridRows());
    }

    // Ball sprite scale (Scratch "size" %) matching the current cell size.
    _ballScalePercent () {
        return Math.round((this._cellSize() / BASE_CELL_SIZE) * 100);
    }

    // Starting scatter position for ball index i (0-based). Uses the
    // hand-placed positions for the original 8 balls unchanged, and a
    // formula for any beyond that (only ever needed by createManyBalls).
    _ballStartPosition (index) {
        if (index < this.ballStartPositions.length) {
            return this.ballStartPositions[index];
        }
        const extra = index - this.ballStartPositions.length;
        const col = extra % 4;
        const row = Math.floor(extra / 4);
        return {
            x: -170 + (col * 110),
            y: 175 - (row * 30)
        };
    }

    _disposeSprite (target) {
        if (!target) return;
        this.runtime.stopForTarget(target);
        this.runtime.disposeTarget(target);
    }

    _clearBallSprites () {
        Object.values(this.gameState.ballSprites).forEach(target => this._disposeSprite(target));
        this.gameState.ballSprites = {};
    }

    _clearPhantomSprites () {
        Object.values(this.gameState.phantomSprites).forEach(target => this._disposeSprite(target));
        this.gameState.phantomSprites = {};
    }

    _clearBinSprites () {
        Object.values(this.gameState.binSprites).forEach(target => this._disposeSprite(target));
        this.gameState.binSprites = {};
    }

    generateBallSVG (color) {
        const ballColor = color === 'red' ? '#FF4444' : '#4444FF';
        const highlightColor = color === 'red' ? '#FF8888' : '#8888FF';
        return `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="18" fill="${ballColor}" stroke="#000000" stroke-width="2"/>
            <circle cx="14" cy="14" r="3" fill="${highlightColor}"/>
            <circle cx="26" cy="26" r="2" fill="${highlightColor}"/>
        </svg>`;
    }

    // Open-top bracket sized to contain the sorting grid, with a color
    // label below it so the two otherwise-identical bins are distinguishable.
    generateBinSVG (color) {
        const w = (GRID_COLS * this._cellSize()) + 20;
        const bracketH = (this._gridRows() * this._cellSize()) + 20;
        const totalH = bracketH + LABEL_HEIGHT;
        const labelColor = color === 'red' ? '#CC2222' : '#2222CC';
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${totalH}" viewBox="0 0 ${w} ${totalH}">
            <polyline points="6,6 6,${bracketH - 6} ${w - 6},${bracketH - 6} ${w - 6},6"
                fill="none" stroke="#000000" stroke-width="6" stroke-linecap="square"/>
            <text x="${w / 2}" y="${bracketH + LABEL_HEIGHT - 6}" text-anchor="middle"
                font-family="sans-serif" font-size="18" font-weight="bold"
                fill="${labelColor}">${color.toUpperCase()}</text>
        </svg>`;
    }

    // Center of the bracket portion only (excludes the label strip below
    // it), used to pin the bin's rotation center so the label doesn't shift
    // the bracket's on-screen position relative to the grid math.
    _binRotationCenter () {
        const w = (GRID_COLS * this._cellSize()) + 20;
        const bracketH = (this._gridRows() * this._cellSize()) + 20;
        return [w / 2, bracketH / 2];
    }

    // --- Blocks -----------------------------------------------------------

    createBalls () {
        return this._generateBalls(4);
    }

    createManyBalls () {
        return this._generateBalls(8);
    }

    // Shared by createBalls (4 per color) and createManyBalls (8 per color).
    _generateBalls (ballsPerColor) {
        this._clearBallSprites();
        this._clearPhantomSprites();
        this.gameState.ballsPerColor = ballsPerColor;

        const colors = [];
        for (let i = 0; i < ballsPerColor; i++) colors.push('red');
        for (let i = 0; i < ballsPerColor; i++) colors.push('blue');
        for (let i = colors.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [colors[i], colors[j]] = [colors[j], colors[i]];
        }

        this.gameState.balls = colors.map((color, i) => ({
            id: i + 1,
            color: color,
            correctBin: color,
            currentBin: null,
            inSuperposition: false,
            probabilitySteps: 0
        }));
        this.gameState.bins = {red: [], blue: []};
        this.gameState.score = 0;
        this.gameState.measurements = 0;

        const scalePercent = this._ballScalePercent();
        this.gameState.balls.forEach((ball, i) => {
            const startPos = this._ballStartPosition(i);
            const target = this._createNewSpriteTarget(`ball_${ball.id}`);
            this._setSvgCostume(target, this.generateBallSVG(ball.color), `${ball.color}_ball_costume`);
            target.setSize(scalePercent);
            target.setXY(startPos.x, startPos.y);
            target.setVisible(true);
            this.gameState.ballSprites[ball.id] = target;
            ball.spriteId = target.id;
        });

        // Bins drawn before this point were sized for whatever ball count
        // was current then - redraw them now that the count may have changed.
        if (this.gameState.binSprites.red || this.gameState.binSprites.blue) {
            this.createBins();
        }

        return true;
    }

    createBins () {
        this._clearBinSprites();

        ['red', 'blue'].forEach(color => {
            const target = this._createNewSpriteTarget(`${color}_bin`);
            this._setSvgCostume(
                target, this.generateBinSVG(color), `${color}_bin_costume`, this._binRotationCenter()
            );
            const pos = this.binPositions[color];
            target.setXY(pos.x, pos.y);
            target.setVisible(true);
            this.gameState.binSprites[color] = target;
        });

        return true;
    }

    // Classical sort: look at the ball's real color and drop it in the
    // matching bin. No guessing, no bin argument - that's the point.
    classicalSort (args) {
        const ballId = Cast.toNumber(args.BALL_ID);
        const ball = this.gameState.balls.find(b => b.id === ballId);
        if (!ball) return false;

        const targetBin = ball.color;

        if (ball.currentBin) {
            const binIndex = this.gameState.bins[ball.currentBin].indexOf(ballId);
            if (binIndex !== -1) this.gameState.bins[ball.currentBin].splice(binIndex, 1);
        }

        ball.currentBin = targetBin;
        this.gameState.bins[targetBin].push(ballId);
        this.gameState.score++;

        this._placeBallInBin(ball.id, targetBin);

        // Returning a Promise makes the sequencer hold here before running
        // the next block, so the sort is visible one ball at a time instead
        // of all 8 snapping into place in the same frame.
        return new Promise(resolve => {
            setTimeout(() => resolve(true), CLASSICAL_SORT_DELAY_MS);
        });
    }

    // Put every ball into superposition: each ball's own sprite stays in its
    // true-colored bin, and a "phantom" copy of it appears in the other bin
    // too, both half-transparent - the ball is in both bins at once.
    superposeAllBalls () {
        this.gameState.balls.forEach((ball, i) => {
            if (ball.currentBin) {
                const binIndex = this.gameState.bins[ball.currentBin].indexOf(ball.id);
                if (binIndex !== -1) this.gameState.bins[ball.currentBin].splice(binIndex, 1);
            }
            ball.currentBin = null;
            ball.inSuperposition = true;
            ball.probabilitySteps = 0;

            const correctBin = ball.color;
            const wrongBin = correctBin === 'red' ? 'blue' : 'red';

            const ballSprite = this.gameState.ballSprites[ball.id];
            if (ballSprite) {
                const pos = this._binSlotPosition(correctBin, i);
                if (pos) ballSprite.setXY(pos.x, pos.y);
                ballSprite.setEffect('ghost', SUPERPOSITION_START_GHOST);
            }

            this._disposeSprite(this.gameState.phantomSprites[ball.id]);
            const phantom = this._createNewSpriteTarget(`ball_${ball.id}_phantom`);
            this._setSvgCostume(phantom, this.generateBallSVG(ball.color), `${ball.color}_ball_costume`);
            phantom.setSize(this._ballScalePercent());
            const wrongPos = this._binSlotPosition(wrongBin, i);
            if (wrongPos) phantom.setXY(wrongPos.x, wrongPos.y);
            phantom.setVisible(true);
            phantom.setEffect('ghost', SUPERPOSITION_START_GHOST);
            this.gameState.phantomSprites[ball.id] = phantom;
        });

        return true;
    }

    // Step→ghost-effect formula shared by calculateProbability (setting the
    // effect) and getSuperpositionOpacity (reporting it back).
    _superpositionGhost (steps) {
        const n = Math.min(steps, SUPERPOSITION_STEPS);
        return {
            correct: Math.round((SUPERPOSITION_START_GHOST * (SUPERPOSITION_STEPS - n)) / SUPERPOSITION_STEPS),
            wrong: Math.round(SUPERPOSITION_START_GHOST + ((SUPERPOSITION_START_GHOST * n) / SUPERPOSITION_STEPS))
        };
    }

    // Nudges every superposed ball one step closer to certainty: its real
    // sprite (in the correct bin) gets less transparent, its phantom (in the
    // wrong bin) gets more transparent. After 3 calls the real sprite is
    // fully visible and the phantom is fully invisible.
    calculateProbability () {
        // Wait first, then do the work - so the half-second is a pause
        // before this step's fade happens, not a pause after it.
        return new Promise(resolve => {
            setTimeout(() => {
                this.gameState.balls.forEach(ball => {
                    if (!ball.inSuperposition) return;
                    if (ball.probabilitySteps >= SUPERPOSITION_STEPS) return;

                    ball.probabilitySteps++;
                    const ghost = this._superpositionGhost(ball.probabilitySteps);

                    const ballSprite = this.gameState.ballSprites[ball.id];
                    if (ballSprite) ballSprite.setEffect('ghost', ghost.correct);

                    const phantom = this.gameState.phantomSprites[ball.id];
                    if (phantom) phantom.setEffect('ghost', ghost.wrong);

                    if (ball.probabilitySteps >= SUPERPOSITION_STEPS) {
                        ball.inSuperposition = false;
                        ball.currentBin = ball.color;
                        this.gameState.score++;
                    }
                });

                resolve(true);
            }, CALCULATE_PROBABILITY_DELAY_MS);
        });
    }

    _binSlotPosition (bin, slotIndex) {
        const anchor = this.binPositions[bin];
        const rows = this._gridRows();
        const cellSize = this._cellSize();
        if (!anchor || slotIndex < 0 || slotIndex >= GRID_COLS * rows) return null;

        const col = slotIndex % GRID_COLS;
        const row = Math.floor(slotIndex / GRID_COLS);
        const gridWidth = GRID_COLS * cellSize;
        const gridHeight = rows * cellSize;

        return {
            x: (anchor.x - (gridWidth / 2)) + (cellSize / 2) + (col * cellSize),
            y: (anchor.y - (gridHeight / 2)) + (cellSize / 2) + (row * cellSize)
        };
    }

    _placeBallInBin (ballId, bin) {
        const sprite = this.gameState.ballSprites[ballId];
        if (!sprite || !this.gameState.bins[bin]) return false;

        const slotIndex = this.gameState.bins[bin].indexOf(ballId);
        const pos = this._binSlotPosition(bin, slotIndex);
        if (!pos) return false;

        sprite.setXY(pos.x, pos.y);
        return true;
    }

    getBallPosition (args) {
        const ballId = Cast.toNumber(args.BALL_ID);
        const ball = this.gameState.balls.find(b => b.id === ballId);

        if (!ball) return 'unknown';
        if (ball.inSuperposition) return 'superposition';
        return ball.currentBin || 'unplaced';
    }

    getSuperpositionOpacity (args) {
        const ballId = Cast.toNumber(args.BALL_ID);
        const bin = args.BIN;
        const ball = this.gameState.balls.find(b => b.id === ballId);
        if (!ball) return 0;

        const isCorrectSide = bin === ball.color;

        if (ball.inSuperposition || ball.probabilitySteps > 0) {
            const ghost = this._superpositionGhost(ball.probabilitySteps);
            return 100 - (isCorrectSide ? ghost.correct : ghost.wrong);
        }

        return isCorrectSide && ball.currentBin === bin ? 100 : 0;
    }

    getScore () {
        return this.gameState.score;
    }

    getBallColor (args) {
        const ballId = Cast.toNumber(args.BALL_ID);
        const ball = this.gameState.balls.find(b => b.id === ballId);
        return ball ? ball.color : 'unknown';
    }

    resetGame () {
        this.clearVisuals();
        // Generate balls first: if bins existed before clearVisuals, this
        // would trigger a redundant redraw of them, so create bins after
        // instead, once the ball count for this reset is settled.
        this._generateBalls(this.gameState.ballsPerColor || 4);
        this.createBins();
        return true;
    }

    clearVisuals () {
        this._clearBallSprites();
        this._clearPhantomSprites();
        this._clearBinSprites();
    }
}

module.exports = Scratch3QuantumSorting;
