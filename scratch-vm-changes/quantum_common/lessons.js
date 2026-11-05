// Shared by every tutorial: lesson text and the end-of-game message.

// lessons is an array: index 0 is empty, then 1, 2, 3... (see each game's lessons.json).
const lessonAt = (lessons, n) => lessons[n] || '';

const resultMessage = (you, classical, quantum) => {
    const verdict = quantum < classical ?
        'The quantum computer was faster! With more balls, the gap gets even bigger.' :
        'This time the quantum computer did not save steps. Try again!';
    return `You took ${you} steps. A regular computer took ${classical}. ` +
        `The quantum computer took ${quantum}. ${verdict} Click the green flag to play again.`;
};

module.exports = {lessonAt, resultMessage};
