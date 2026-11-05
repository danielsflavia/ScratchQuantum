// Shared by the ball games: making the balls and searching them the regular way.
const COLORS = ['red', 'blue', 'green', 'yellow'];
const MAX_BALLS = 16; // the stage layout fits 16 balls in one row

// Random balls; every color appears at least once (when there are enough balls),
// so there is always something to find.
const makeBalls = requested => {
    const count = Math.min(MAX_BALLS, Math.max(1, requested));
    const balls = [];
    for (let i = 0; i < count; i++) {
        balls.push(COLORS[Math.floor(Math.random() * COLORS.length)]);
    }
    if (count >= COLORS.length) {
        const spots = [];
        for (let i = 0; i < count; i++) spots.push(i);
        for (let i = spots.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [spots[i], spots[j]] = [spots[j], spots[i]];
        }
        COLORS.forEach((color, k) => {
            balls[spots[k]] = color;
        });
    }
    return balls;
};

// Regular search: look at balls one at a time, so N balls = N steps.
const classicalSearch = (balls, color) => {
    const found = [];
    for (let i = 0; i < balls.length; i++) {
        if (balls[i] === color) found.push(i);
    }
    return {steps: balls.length, found};
};

const countColor = (balls, color) => balls.filter(c => c === color).length;

module.exports = {COLORS, MAX_BALLS, makeBalls, classicalSearch, countColor};
