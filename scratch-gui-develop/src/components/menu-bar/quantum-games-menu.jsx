import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';

import MenuBarMenu from './menu-bar-menu.jsx';
import {MenuItem} from '../menu/menu.jsx';
import {fetchGameList} from '../../lib/quantum-games';

import styles from './menu-bar.css';
import fileIcon from './icon--file.svg';
import dropdownCaret from './dropdown-caret.svg';

/* The "Quantum Games" menu in the menu bar. It lists the games from
 * projects/games.json (the manifest) and calls onSelectGame(game) when one is picked.
 * It keeps its own open/closed state, so no redux changes are needed.
 */
class QuantumGamesMenu extends React.Component {
    constructor (props) {
        super(props);
        this.state = {games: [], open: false};
        this.handleOpen = this.handleOpen.bind(this);
        this.handleClose = this.handleClose.bind(this);
    }
    componentDidMount () {
        this.mounted = true;
        fetchGameList()
            .then(games => {
                if (this.mounted) this.setState({games});
            })
            .catch(() => {
                // no manifest -> the menu simply stays hidden
            });
    }
    componentWillUnmount () {
        this.mounted = false;
    }
    handleOpen () {
        this.setState({open: true});
    }
    handleClose () {
        this.setState({open: false});
    }
    handlePick (game) {
        this.setState({open: false});
        this.props.onSelectGame(game);
    }
    render () {
        const {games, open} = this.state;
        if (games.length === 0) return null;
        return (
            <div
                className={classNames(styles.menuBarItem, styles.hoverable, {
                    [styles.active]: open
                })}
                onMouseUp={this.handleOpen}
            >
                <img src={fileIcon} />
                <span className={styles.collapsibleLabel}>{'Quantum Games'}</span>
                <img src={dropdownCaret} />
                <MenuBarMenu
                    className={classNames(styles.menuBarMenu)}
                    open={open}
                    place={this.props.isRtl ? 'left' : 'right'}
                    onRequestClose={this.handleClose}
                >
                    {games.map(game => (
                        <MenuItem
                            key={game.id}
                            onClick={() => this.handlePick(game)}
                        >
                            {game.title}
                        </MenuItem>
                    ))}
                </MenuBarMenu>
            </div>
        );
    }
}

QuantumGamesMenu.propTypes = {
    isRtl: PropTypes.bool,
    onSelectGame: PropTypes.func.isRequired
};

export default QuantumGamesMenu;
