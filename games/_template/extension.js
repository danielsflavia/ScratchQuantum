const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');
const Cast = require('../../util/cast');

// Shared helpers (installed from games/_shared by tools/sync_games.py). Use what you need:
//   balls.js    makeBalls, classicalSearch, countColor, COLORS
//   server.js   groverSearch(balls, color), postJson(path, body)   <- talks to the Python server
//   lessons.js  lessonAt(lessons, n), resultMessage(you, classical, quantum)
const {lessonAt} = require('../quantum_common/lessons');

// Lesson text lives in lessons.json next to this file. Edit it there.
const LESSONS = require('./lessons.json');

const blockIconURI = '__ICON__';

class __CLASS__ {
    constructor (runtime) {
        this.runtime = runtime;
    }

    getInfo () {
        return {
            id: '__EXT_ID__',
            name: '__TITLE__',
            blockIconURI: blockIconURI,
            blocks: [
                {
                    opcode: 'lessonText',
                    blockType: BlockType.REPORTER,
                    text: 'lesson text [NUMBER]',
                    arguments: {
                        NUMBER: {type: ArgumentType.NUMBER, defaultValue: 1}
                    }
                }
                // Add this game's own blocks here (each needs a method below with the same opcode name).
            ]
        };
    }

    lessonText (args) {
        return lessonAt(LESSONS, Math.round(Cast.toNumber(args.NUMBER)));
    }
}

module.exports = __CLASS__;
