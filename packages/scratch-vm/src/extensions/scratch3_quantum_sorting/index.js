const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');
const TargetType = require('../../extension-support/target-type');
const Cast = require('../../util/cast');
const formatMessage = require('format-message');

/**
 * Icon svg for the extension
 * @type {string}
 */
const blockIconURI = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgdmlld0JveD0iMCAwIDQwIDQwIj48Y2lyY2xlIGN4PSIyMCIgY3k9IjIwIiByPSIxNiIgZmlsbD0iIzlCNEQ5NiIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIiLz48Y2lyY2xlIGN4PSIxNCIgY3k9IjE0IiByPSIyIiBmaWxsPSIjZmZmIi8+PGNpcmNsZSBjeD0iMjYiIGN5PSIxNCIgcj0iMiIgZmlsbD0iI2ZmZiIvPjxjaXJjbGUgY3g9IjE0IiBjeT0iMjYiIHI9IjIiIGZpbGw9IiNmZmYiLz48Y2lyY2xlIGN4PSIyNiIgY3k9IjI2IiByPSIyIiBmaWxsPSIjZmZmIi8+PHBvbHlsaW5lIHBvaW50cz0iMjAgMTAgMjAgMzAiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBvbHlsaW5lIHBvaW50cz0iMTAgMjAgMzAgMjAiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIyIi8+PC9zdmc+';

class Scratch3QuantumSorting {
    constructor(runtime) {
        this.runtime = runtime;
        this.gameState = {
            mode: 'classical',
            balls: [],
            bins: {
                red: [],
                blue: []
            },
            score: 0,
            measurements: 0,
            binSprites: {},
            ballSprites: {}
        };
        
        this.probabilityMatrix = {
            red: { red: 0.95, blue: 0.05 },
            blue: { red: 0.05, blue: 0.95 }
        };
        
        // Bin positions on stage
        this.binPositions = {
            red: { x: -150, y: -30 },
            blue: { x: 150, y: -30 }
        };
        
        // Starting positions for balls
        this.ballStartPositions = [];
        for (let i = 0; i < 20; i++) {
            this.ballStartPositions.push({
                x: -200 + (i * 25),
                y: 100
            });
        }
    }

    getInfo() {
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
                    opcode: 'initGame',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'quantumSorting.initGame',
                        default: 'initialize quantum sorting game with [COUNT] balls',
                        description: 'Initialize game with specified number of balls'
                    }),
                    arguments: {
                        COUNT: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 10
                        }
                    }
                },
                {
                    opcode: 'createVisualElements',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'quantumSorting.createVisualElements',
                        default: 'create sorting bins and balls',
                        description: 'Create visual elements for sorting'
                    }),
                    arguments: {}
                },
                {
                    opcode: 'setMode',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'quantumSorting.setMode',
                        default: 'set mode to [MODE]',
                        description: 'Set the game mode to classical or quantum'
                    }),
                    arguments: {
                        MODE: {
                            type: ArgumentType.STRING,
                            menu: 'modeMenu',
                            defaultValue: 'classical'
                        }
                    }
                },
                {
                    opcode: 'classicalSort',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'quantumSorting.classicalSort',
                        default: 'classically sort ball [BALL_ID] to [BIN]',
                        description: 'Sort a ball to a bin in classical mode'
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
                    opcode: 'createSuperposition',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'quantumSorting.createSuperposition',
                        default: 'put ball [BALL_ID] into superposition',
                        description: 'Put a ball into quantum superposition'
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
                    opcode: 'updateQuantumState',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'quantumSorting.updateQuantumState',
                        default: 'evolve quantum state for ball [BALL_ID]',
                        description: 'Evolve the quantum state of a ball'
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
                    opcode: 'measureAllBalls',
                    blockType: BlockType.REPORTER,
                    text: formatMessage({
                        id: 'quantumSorting.measureAllBalls',
                        default: 'measure all balls and return correct count',
                        description: 'Measure all balls and get correct count'
                    }),
                    arguments: {},
                    filter: [TargetType.SPRITE]
                },
                {
                    opcode: 'positionBall',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'quantumSorting.positionBall',
                        default: 'position ball [BALL_ID] at bin [BIN]',
                        description: 'Position a ball at a bin'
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
                modeMenu: {
                    acceptReporters: true,
                    items: ['classical', 'quantum']
                },
                binMenu: {
                    acceptReporters: true,
                    items: ['red', 'blue']
                },
                colorMenu: {
                    acceptReporters: true,
                    items: ['red', 'blue']
                }
            }
        };
    }

    initGame(args) {
        const count = Math.min(Math.max(1, Cast.toNumber(args.COUNT)), 20);
        
        this.gameState.balls = [];
        for (let i = 0; i < count; i++) {
            const isRed = Math.random() < 0.5;
            this.gameState.balls.push({
                id: i + 1,
                color: isRed ? 'red' : 'blue',
                correctBin: isRed ? 'red' : 'blue',
                currentBin: null,
                quantumState: {
                    redProb: 0.5,
                    blueProb: 0.5,
                    collapsed: false
                }
            });
        }
        
        this.gameState.bins = { red: [], blue: [] };
        this.gameState.score = 0;
        this.gameState.measurements = 0;
        
        return count;
    }

    createVisualElements(args, util) {
        // Create bins
        this.createBinElements(util);
        // Create balls
        this.createBallElements(util);
        return true;
    }

    createBinElements(util) {
        const runtime = this.runtime;
        
        // Create red bin
        const redBinSprite = this.createBinSprite('red', this.binPositions.red.x, this.binPositions.red.y);
        // Create blue bin
        const blueBinSprite = this.createBinSprite('blue', this.binPositions.blue.x, this.binPositions.blue.y);
        
        // Store bin references in game state
        this.gameState.binSprites = {
            red: redBinSprite,
            blue: blueBinSprite
        };
    }

    createBinSprite(color, x, y) {
        const runtime = this.runtime;
        const targetName = `${color}_bin_${Date.now()}`;
        
        try {
            // Create a new target (sprite) for the bin
            const newTarget = runtime.createTarget(targetName);
            
            // Add costume with bin SVG
            const binSVG = this.generateBinSVG(color);
            const costumeName = `${color}_bin_costume`;
            
            newTarget.addCostume(costumeName, {
                assetId: `${color}_bin_${Date.now()}`,
                dataFormat: 'svg',
                asset: {
                    data: binSVG
                },
                name: costumeName
            });
            
            newTarget.setCostume(costumeName, 0);
            newTarget.setXY(x, y);
            newTarget.setVisible(true);
            
            return newTarget;
        } catch (e) {
            console.error('Error creating bin sprite:', e);
            return null;
        }
    }

    generateBinSVG(color) {
        const binColor = color === 'red' ? '#FF4444' : '#4444FF';
        const strokeColor = color === 'red' ? '#AA2222' : '#2222AA';
        return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="150" viewBox="0 0 100 150">
            <rect x="20" y="30" width="60" height="100" fill="${binColor}" stroke="${strokeColor}" stroke-width="3"/>
            <rect x="30" y="10" width="40" height="20" fill="${binColor}" stroke="${strokeColor}" stroke-width="3"/>
            <text x="50" y="120" text-anchor="middle" fill="white" font-size="16" font-weight="bold">${color.toUpperCase()}</text>
        </svg>`;
    }

    createBallElements(util) {
        // Clear existing ball sprites
        this.clearBallSprites();
        
        // Create ball sprites for each ball in the game state
        for (let i = 0; i < this.gameState.balls.length; i++) {
            const ball = this.gameState.balls[i];
            const startPos = this.ballStartPositions[i % this.ballStartPositions.length];
            this.createBallSprite(ball.color, ball.id, startPos.x, startPos.y);
        }
    }

    createBallSprite(color, ballId, x, y) {
        const runtime = this.runtime;
        const targetName = `ball_${ballId}_${Date.now()}`;
        
        try {
            // Create a new target (sprite) for the ball
            const newTarget = runtime.createTarget(targetName);
            
            // Add costume with ball SVG
            const ballSVG = this.generateBallSVG(color);
            const costumeName = `${color}_ball_costume`;
            
            newTarget.addCostume(costumeName, {
                assetId: `ball_${ballId}_${Date.now()}`,
                dataFormat: 'svg',
                asset: {
                    data: ballSVG
                },
                name: costumeName
            });
            
            newTarget.setCostume(costumeName, 0);
            newTarget.setXY(x, y);
            newTarget.setVisible(true);
            
            // Store reference to the sprite
            this.gameState.ballSprites[ballId] = newTarget;
            
            // Store the ball's sprite ID for later reference
            const ball = this.gameState.balls.find(b => b.id === ballId);
            if (ball) {
                ball.spriteId = newTarget.id;
            }
            
            return newTarget;
        } catch (e) {
            console.error('Error creating ball sprite:', e);
            return null;
        }
    }

    generateBallSVG(color) {
        const ballColor = color === 'red' ? '#FF4444' : '#4444FF';
        const highlightColor = color === 'red' ? '#FF8888' : '#8888FF';
        return `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="18" fill="${ballColor}" stroke="#000000" stroke-width="2"/>
            <circle cx="14" cy="14" r="3" fill="${highlightColor}"/>
            <circle cx="26" cy="26" r="2" fill="${highlightColor}"/>
        </svg>`;
    }

    positionBall(args, util) {
        const ballId = Cast.toNumber(args.BALL_ID);
        const targetBin = args.BIN;
        const ballSprite = this.gameState.ballSprites[ballId];
        
        if (ballSprite && this.binPositions[targetBin]) {
            const pos = this.binPositions[targetBin];
            
            // Animate the ball movement
            ballSprite.setXY(pos.x, pos.y + 20);
            ballSprite.setXY(pos.x, pos.y);
            
            // Update game state
            const ball = this.gameState.balls.find(b => b.id === ballId);
            if (ball) {
                ball.currentBin = targetBin;
                ball.quantumState.collapsed = true;
            }
            
            return true;
        }
        
        return false;
    }

    setMode(args) {
        this.gameState.mode = args.MODE;
        return args.MODE;
    }

    classicalSort(args) {
        const ballId = Cast.toNumber(args.BALL_ID);
        const targetBin = args.BIN;
        
        const ball = this.gameState.balls.find(b => b.id === ballId);
        if (!ball) return false;
        
        if (ball.currentBin) {
            const binIndex = this.gameState.bins[ball.currentBin].indexOf(ballId);
            if (binIndex !== -1) this.gameState.bins[ball.currentBin].splice(binIndex, 1);
        }
        
        ball.currentBin = targetBin;
        this.gameState.bins[targetBin].push(ballId);
        
        const isCorrect = (ball.correctBin === targetBin);
        if (isCorrect) {
            this.gameState.score++;
        } else {
            this.gameState.score = Math.max(0, this.gameState.score - 1);
        }
        
        // Position the ball sprite
        this.positionBall({ BALL_ID: ballId, BIN: targetBin }, null);
        
        return isCorrect;
    }

    createSuperposition(args) {
        const ballId = Cast.toNumber(args.BALL_ID);
        const ball = this.gameState.balls.find(b => b.id === ballId);
        
        if (ball && this.gameState.mode === 'quantum') {
            ball.quantumState = {
                redProb: 0.5,
                blueProb: 0.5,
                collapsed: false
            };
            ball.currentBin = null;
            
            // Remove from physical bins
            if (ball.currentBin) {
                const binIndex = this.gameState.bins[ball.currentBin].indexOf(ballId);
                if (binIndex !== -1) this.gameState.bins[ball.currentBin].splice(binIndex, 1);
            }
            
            // Position ball in center for superposition
            const ballSprite = this.gameState.ballSprites[ballId];
            if (ballSprite) {
                ballSprite.setXY(0, 50);
                ballSprite.setEffect('ghost', 50);
            }
            
            return true;
        }
        return false;
    }

    updateQuantumState(args) {
        const ballId = Cast.toNumber(args.BALL_ID);
        const ball = this.gameState.balls.find(b => b.id === ballId);
        
        if (ball && this.gameState.mode === 'quantum' && !ball.quantumState.collapsed) {
            if (ball.color === 'red') {
                ball.quantumState.redProb = Math.min(1, ball.quantumState.redProb + 0.1);
                ball.quantumState.blueProb = Math.max(0, ball.quantumState.blueProb - 0.1);
            } else {
                ball.quantumState.blueProb = Math.min(1, ball.quantumState.blueProb + 0.1);
                ball.quantumState.redProb = Math.max(0, ball.quantumState.redProb - 0.1);
            }
            
            const sum = ball.quantumState.redProb + ball.quantumState.blueProb;
            if (sum > 0) {
                ball.quantumState.redProb /= sum;
                ball.quantumState.blueProb /= sum;
            }
            
            // Update visual opacity based on probability
            const ballSprite = this.gameState.ballSprites[ballId];
            if (ballSprite) {
                const redOpacity = Math.round(ball.quantumState.redProb * 100);
                const blueOpacity = Math.round(ball.quantumState.blueProb * 100);
                // For simplicity, set ghost effect based on average
                const avgOpacity = (redOpacity + blueOpacity) / 2;
                ballSprite.setEffect('ghost', 100 - avgOpacity);
            }
            
            return true;
        }
        return false;
    }

    measureAllBalls(args) {
        if (this.gameState.mode !== 'quantum') {
            return this.gameState.score;
        }
        
        let correctCount = 0;
        
        for (const ball of this.gameState.balls) {
            if (!ball.quantumState.collapsed) {
                const random = Math.random();
                const correctProb = this.probabilityMatrix[ball.color][ball.color];
                
                let targetBin;
                if (random < correctProb) {
                    targetBin = ball.correctBin;
                    correctCount++;
                } else {
                    targetBin = ball.correctBin === 'red' ? 'blue' : 'red';
                }
                
                ball.currentBin = targetBin;
                this.gameState.bins[targetBin].push(ball.id);
                ball.quantumState.collapsed = true;
                
                // Position the ball at its measured bin
                this.positionBall({ BALL_ID: ball.id, BIN: targetBin }, null);
                
                // Reset ghost effect
                const ballSprite = this.gameState.ballSprites[ball.id];
                if (ballSprite) {
                    ballSprite.setEffect('ghost', 0);
                }
            } else if (ball.currentBin === ball.correctBin) {
                correctCount++;
            }
        }
        
        this.gameState.score = correctCount;
        this.gameState.measurements++;
        
        return correctCount;
    }

    getBallPosition(args) {
        const ballId = Cast.toNumber(args.BALL_ID);
        const ball = this.gameState.balls.find(b => b.id === ballId);
        
        if (!ball) return 'unknown';
        if (ball.quantumState && !ball.quantumState.collapsed && this.gameState.mode === 'quantum') {
            return 'superposition';
        }
        return ball.currentBin || 'unplaced';
    }

    getSuperpositionOpacity(args) {
        const ballId = Cast.toNumber(args.BALL_ID);
        const bin = args.BIN;
        const ball = this.gameState.balls.find(b => b.id === ballId);
        
        if (ball && ball.quantumState && !ball.quantumState.collapsed && this.gameState.mode === 'quantum') {
            const opacity = bin === 'red' ? ball.quantumState.redProb : ball.quantumState.blueProb;
            return Math.round(opacity * 100);
        }
        
        return ball && ball.currentBin === bin ? 100 : 0;
    }

    getScore() {
        return this.gameState.score;
    }

    getBallColor(args) {
        const ballId = Cast.toNumber(args.BALL_ID);
        const ball = this.gameState.balls.find(b => b.id === ballId);
        return ball ? ball.color : 'unknown';
    }

    resetGame() {
        const count = this.gameState.balls.length || 10;
        this.clearVisuals();
        this.initGame({ COUNT: count });
        this.createVisualElements(null, null);
        return true;
    }

    clearVisuals() {
        // Clear all ball sprites
        this.clearBallSprites();
        
        // Clear bin sprites
        if (this.gameState.binSprites) {
            Object.values(this.gameState.binSprites).forEach(sprite => {
                if (sprite && sprite.remove) {
                    sprite.remove();
                }
            });
            this.gameState.binSprites = {};
        }
    }

    clearBallSprites() {
        if (this.gameState.ballSprites) {
            Object.values(this.gameState.ballSprites).forEach(sprite => {
                if (sprite && sprite.remove) {
                    sprite.remove();
                }
            });
            this.gameState.ballSprites = {};
        }
    }
}

module.exports = Scratch3QuantumSorting;