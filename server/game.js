const CardPool = require('./cardPool');

const GameState = {
  WAITING: 'waiting',
  READY: 'ready',
  PLAYING: 'playing',
  ROUND_END: 'round_end',
  GAME_END: 'game_end'
};

class Game {
  constructor(id, roomType) {
    this.id = id;
    this.roomType = roomType;
    this.players = new Map();
    this.state = GameState.WAITING;
    this.cardPool = new CardPool();
    this.round = 0;
    this.maxRounds = 5;
    this.currentPlayedCards = new Map();
    this.roundResults = [];
    this.gameWinner = null;
  }

  addPlayer(playerId) {
    this.players.set(playerId, {
      id: playerId,
      hand: [],
      score: 0,
      ready: false,
      isAi: playerId === 'ai'
    });

    if (this.players.size === 2) {
      this.state = GameState.READY;
      this.startGame();
    }
  }

  removePlayer(playerId) {
    this.players.delete(playerId);
    if (this.players.size < 2) {
      this.state = GameState.WAITING;
    }
  }

  startGame() {
    this.cardPool.shuffle();
    
    for (const [playerId, player] of this.players) {
      player.hand = this.cardPool.drawCards(5);
      player.score = 0;
      player.ready = false;
    }

    this.round = 0;
    this.roundResults = [];
    this.currentPlayedCards.clear();
    this.gameWinner = null;
    this.state = GameState.PLAYING;

    if (this.players.has('ai')) {
      setTimeout(() => this.aiPlay(), 500);
    }
  }

  playCard(playerId, cardId) {
    if (this.state !== GameState.PLAYING) {
      return { success: false, message: '游戏未进行中' };
    }

    const player = this.players.get(playerId);
    if (!player) {
      return { success: false, message: '玩家不存在' };
    }

    if (this.currentPlayedCards.has(playerId)) {
      return { success: false, message: '该玩家本回合已出牌' };
    }

    const cardIndex = player.hand.findIndex(c => c.id === cardId);
    if (cardIndex === -1) {
      return { success: false, message: '卡牌不存在' };
    }

    const card = player.hand.splice(cardIndex, 1)[0];
    this.currentPlayedCards.set(playerId, card);

    if (this.currentPlayedCards.size === 2) {
      this.resolveRound();
    }

    return { success: true };
  }

  resolveRound() {
    this.round++;
    const playerIds = Array.from(this.players.keys());
    const player1Id = playerIds[0];
    const player2Id = playerIds[1];

    const card1 = this.currentPlayedCards.get(player1Id);
    const card2 = this.currentPlayedCards.get(player2Id);

    const result = this.determineWinner(card1, card2);
    
    if (result.winner === 1) {
      this.players.get(player1Id).score += result.points1;
    } else if (result.winner === 2) {
      this.players.get(player2Id).score += result.points2;
    }

    const roundResult = {
      round: this.round,
      player1: {
        id: player1Id,
        card: card1,
        points: result.points1
      },
      player2: {
        id: player2Id,
        card: card2,
        points: result.points2
      },
      description: result.description
    };

    this.roundResults.push(roundResult);
    this.state = GameState.ROUND_END;
  }

  confirmRound() {
    if (this.state !== GameState.ROUND_END) {
      return { success: false, message: '不在回合结束状态' };
    }

    if (this.round >= this.maxRounds) {
      this.endGame();
    } else {
      this.startNewRound();
    }

    return { success: true };
  }

  startNewRound() {
    this.currentPlayedCards.clear();
    this.state = GameState.PLAYING;

    if (this.players.has('ai')) {
      setTimeout(() => this.aiPlay(), 500);
    }
  }

  determineWinner(card1, card2) {
    const position1 = card1.position;
    const position2 = card2.position;
    const rarity1 = card1.rarity;
    const rarity2 = card2.rarity;

    const points1 = this.getRarityPoints(rarity1);
    const points2 = this.getRarityPoints(rarity2);

    const counterMap = {
      '控球后卫': '中锋',
      '得分后卫': '小前锋',
      '大前锋': '小前锋',
      '小前锋': '控球后卫',
      '中锋': '大前锋'
    };

    const positionNames = {
      'point_guard': '控球后卫',
      'shooting_guard': '得分后卫',
      'power_forward': '大前锋',
      'small_forward': '小前锋',
      'center': '中锋'
    };

    const pos1Name = positionNames[position1] || position1;
    const pos2Name = positionNames[position2] || position2;

    const counter1 = counterMap[pos1Name];
    const counter2 = counterMap[pos2Name];

    let winner = 0;
    let description = '';

    if (pos2Name === counter1 && pos1Name !== counter2) {
      winner = 2;
      description = `${card1.name}(${pos1Name}) 被 ${card2.name}(${pos2Name}) 克制！`;
    } else if (pos1Name === counter2 && pos2Name !== counter1) {
      winner = 1;
      description = `${card2.name}(${pos2Name}) 被 ${card1.name}(${pos1Name}) 克制！`;
    } else if (pos2Name === counter1 && pos1Name === counter2) {
      if (points1 > points2) {
        winner = 1;
        description = `双方互相克制，${card1.name} 卡等级更高！`;
      } else if (points2 > points1) {
        winner = 2;
        description = `双方互相克制，${card2.name} 卡等级更高！`;
      } else {
        winner = 0;
        description = '双方互相克制且卡牌等级相同，平局！';
      }
    } else {
      if (points1 > points2) {
        winner = 1;
        description = `${card1.name} 卡等级高于 ${card2.name}！`;
      } else if (points2 > points1) {
        winner = 2;
        description = `${card2.name} 卡等级高于 ${card1.name}！`;
      } else {
        winner = 0;
        description = '双方卡牌等级相同，平局！';
      }
    }

    return {
      winner,
      points1: winner === 1 ? points1 : 0,
      points2: winner === 2 ? points2 : 0,
      description
    };
  }

  getRarityPoints(rarity) {
    const points = {
      'red': 3,
      'gold': 2,
      'green': 1
    };
    return points[rarity] || 0;
  }

  aiPlay() {
    if (this.state !== GameState.PLAYING) return;

    const ai = this.players.get('ai');
    if (!ai || ai.hand.length === 0) return;

    if (this.currentPlayedCards.has('ai')) return;

    const randomIndex = Math.floor(Math.random() * ai.hand.length);
    const card = ai.hand[randomIndex];
    
    this.playCard('ai', card.id);
  }

  setReady(playerId) {
    const player = this.players.get(playerId);
    if (!player) {
      return { success: false, message: '玩家不存在' };
    }

    player.ready = true;
    
    const allReady = Array.from(this.players.values()).every(p => p.ready);
    if (allReady && this.state === GameState.WAITING) {
      this.state = GameState.READY;
      this.startGame();
    }

    return { success: true };
  }

  endGame() {
    this.state = GameState.GAME_END;
    
    const playerIds = Array.from(this.players.keys());
    const player1 = this.players.get(playerIds[0]);
    const player2 = this.players.get(playerIds[1]);

    if (player1.score > player2.score) {
      this.gameWinner = player1.id;
    } else if (player2.score > player1.score) {
      this.gameWinner = player2.id;
    } else {
      this.gameWinner = 'draw';
    }
  }

  getState(requestingPlayerId) {
    const players = {};
    for (const [playerId, player] of this.players) {
      players[playerId] = {
        id: playerId,
        hand: playerId === requestingPlayerId ? player.hand : [],
        score: player.score,
        ready: player.ready,
        isAi: player.isAi
      };
    }

    const currentPlayed = {};
    for (const [playerId, card] of this.currentPlayedCards) {
      if (this.state === GameState.ROUND_END || this.state === GameState.GAME_END) {
        currentPlayed[playerId] = card;
      } else {
        currentPlayed[playerId] = { faceDown: true };
      }
    }

    return {
      id: this.id,
      roomType: this.roomType,
      state: this.state,
      round: this.round,
      maxRounds: this.maxRounds,
      players,
      currentPlayedCards: currentPlayed,
      roundResults: this.roundResults,
      gameWinner: this.gameWinner
    };
  }
}

module.exports = Game;
