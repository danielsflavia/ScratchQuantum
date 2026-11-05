// Quantum Games: loads the list of bundled games (the manifest) and their .sb3 files.
// To add a game: drop its .sb3 into scratch-gui-develop/projects/ and add one entry to
// projects/games.json. Webpack copies both to static/games/ (see webpack.config.js).

const GAMES_BASE = 'static/games/';

const fetchGameList = () => fetch(`${GAMES_BASE}games.json`)
    .then(response => {
        if (!response.ok) throw new Error(`Could not load games.json (${response.status})`);
        return response.json();
    })
    .then(data => (Array.isArray(data.games) ? data.games : [])
        .filter(game => game && game.id && game.title && game.file));

const fetchGameData = game => fetch(`${GAMES_BASE}${encodeURIComponent(game.file)}`)
    .then(response => {
        if (!response.ok) throw new Error(`Could not load ${game.file} (${response.status})`);
        return response.arrayBuffer();
    });

// ?game=quantum_tutorial_1  ->  'quantum_tutorial_1'
const getGameIdFromUrl = () => {
    try {
        return new URLSearchParams(window.location.search).get('game');
    } catch (e) {
        return null;
    }
};

// Keep the address bar shareable after a game is picked from the menu.
const setGameInUrl = gameId => {
    try {
        const params = new URLSearchParams(window.location.search);
        params.set('game', gameId);
        window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}${window.location.hash}`);
    } catch (e) {
        // not important if this fails
    }
};

export {
    fetchGameData,
    fetchGameList,
    getGameIdFromUrl,
    setGameInUrl
};
