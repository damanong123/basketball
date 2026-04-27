const Game = require('./game');

const CardPool = require('./cardPool');

class GameManager {
  constructor() {
    this.games = new Map();
  }

  createGame(playerId, roomType = 'ai') {
    const gameId = this.generateGameId();
    const game = new Game(gameId, roomType);
    game.addPlayer(playerId);
    
    if (roomType === 'ai') {
      game.addPlayer('ai');
    }

    this.games.set(gameId, game);
    return game;
  }

  joinGame(gameId, playerId) {
    const game = this.games.get(gameId);
    if (!game) {
      return { success: false, message: '游戏不存在' };
    }

    if (game.players.size >= 2) {
      return { success: false, message: '游戏已满' };
    }

    if (game.players.has(playerId)) {
      return { success: false, message: '已经在游戏中' };
    }

    game.addPlayer(playerId);
    return { success: true, game };
  }

  leaveGame(gameId, playerId) {
    const game = this.games.get(gameId);
    if (game) {
      game.removePlayer(playerId);
      if (game.players.size === 0) {
        this.games.delete(gameId);
      }
    }
  }

  getGame(gameId) {
    return this.games.get(gameId);
  }

  playCard(gameId, playerId, cardId) {
    const game = this.games.get(gameId);
    if (!game) {
      return { success: false, message: '游戏不存在' };
    }

    return game.playCard(playerId, cardId);
  }

  setReady(gameId, playerId) {
    const game = this.games.get(gameId);
    if (!game) {
      return { success: false, message: '游戏不存在' };
    }

    return game.setReady(playerId);
  }

  confirmRound(gameId) {
    const game = this.games.get(gameId);
    if (!game) {
      return { success: false, message: '游戏不存在' };
    }

    return game.confirmRound();
  }

  playerDisconnect(gameId, playerId) {
    this.leaveGame(gameId, playerId);
  }

  generateGameId() {
    let id;
    do {
      id = Math.random().toString(36).substring(2, 8).toUpperCase();
    } while (this.games.has(id));
    return id;
  }
}

module.exports = GameManager;
