class BasketballGame {
  constructor() {
    this.ws = null;
    this.playerId = localStorage.getItem('basketball_playerId') || this.generatePlayerId();
    this.gameId = null;
    this.gameState = null;
    this.selectedCard = null;
    
    this.init();
  }

  generatePlayerId() {
    const id = Math.random().toString(36).substring(2, 15);
    localStorage.setItem('basketball_playerId', id);
    return id;
  }

  init() {
    this.connect();
  }

  connect() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}`;

    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      console.log('WebSocket 连接成功');
      this.sendMessage({
        type: 'join',
        playerId: this.playerId
      });
    };

    this.ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      this.handleMessage(message);
    };

    this.ws.onclose = () => {
      console.log('WebSocket 连接关闭');
      setTimeout(() => this.connect(), 3000);
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket 错误:', error);
    };
  }

  sendMessage(message) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  handleMessage(message) {
    switch (message.type) {
      case 'playerId':
        this.playerId = message.playerId;
        localStorage.setItem('basketball_playerId', message.playerId);
        break;
      case 'roomCreated':
        this.gameId = message.gameId;
        this.gameState = message.game;
        this.handleRoomCreated();
        break;
      case 'roomJoined':
        this.gameId = message.gameId;
        this.gameState = message.game;
        this.showGameScreen();
        this.updateUI();
        break;
      case 'gameUpdate':
        this.gameState = message.game;
        this.updateUI();
        break;
      case 'gameState':
        this.gameState = message.game;
        this.updateUI();
        break;
      case 'error':
        alert(message.message);
        break;
    }
  }

  handleRoomCreated() {
    const isAI = this.gameState.roomType === 'ai';
    if (isAI) {
      this.showGameScreen();
      this.updateUI();
    } else {
      this.showCreateRoomScreen();
      document.getElementById('room-code').textContent = this.gameId;
    }
  }

  showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
      screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
  }

  showMainMenu() {
    this.showScreen('main-menu');
  }

  showCreateRoomScreen() {
    this.showScreen('create-room-screen');
  }

  showJoinRoomScreen() {
    this.showScreen('join-room-screen');
  }

  showGameScreen() {
    this.showScreen('game-screen');
  }

  createAIGame() {
    this.sendMessage({
      type: 'createRoom',
      playerId: this.playerId,
      roomType: 'ai'
    });
  }

  showCreateRoom() {
    this.sendMessage({
      type: 'createRoom',
      playerId: this.playerId,
      roomType: 'multi'
    });
  }

  showJoinRoom() {
    this.showJoinRoomScreen();
  }

  joinRoom() {
    const roomCode = document.getElementById('room-code-input').value.trim().toUpperCase();
    if (!roomCode) {
      alert('请输入房间号');
      return;
    }

    this.sendMessage({
      type: 'joinRoom',
      playerId: this.playerId,
      gameId: roomCode
    });
  }

  copyRoomCode() {
    const roomCode = document.getElementById('room-code').textContent;
    navigator.clipboard.writeText(roomCode).then(() => {
      alert('房间号已复制: ' + roomCode);
    }).catch(() => {
      alert('请手动复制房间号: ' + roomCode);
    });
  }

  backToMenu() {
    this.gameId = null;
    this.gameState = null;
    this.selectedCard = null;
    this.showMainMenu();
  }

  leaveGame() {
    if (this.gameId) {
      this.sendMessage({
        type: 'leaveRoom',
        playerId: this.playerId,
        gameId: this.gameId
      });
    }
    this.backToMenu();
  }

  updateUI() {
    if (!this.gameState) return;

    const state = this.gameState;
    const players = state.players;
    const playerIds = Object.keys(players);
    
    const myPlayer = players[this.playerId];
    const opponentId = playerIds.find(id => id !== this.playerId);
    const opponentPlayer = opponentId ? players[opponentId] : null;

    if (myPlayer) {
      document.getElementById('player-score').textContent = `${myPlayer.score} 分`;
      this.renderPlayerHand(myPlayer.hand);
    }

    if (opponentPlayer) {
      const opponentName = opponentPlayer.isAi ? 'AI' : '对手';
      document.querySelector('#opponent-area .player-name').textContent = opponentName;
      document.getElementById('opponent-score').textContent = `${opponentPlayer.score} 分`;
      this.renderOpponentHand(opponentPlayer.hand.length);
    }

    document.getElementById('round-text').textContent = `回合 ${state.round} / ${state.maxRounds}`;

    this.renderPlayedCards(state.currentPlayedCards, opponentId);

    if (state.state === 'round_end' && state.roundResults.length > 0) {
      const lastResult = state.roundResults[state.roundResults.length - 1];
      this.showRoundResult(lastResult);
    }

    if (state.state === 'game_end') {
      this.showGameOver(state, myPlayer, opponentPlayer);
    }
  }

  renderPlayerHand(hand) {
    const container = document.getElementById('player-hand');
    container.innerHTML = '';

    if (!hand || hand.length === 0) {
      return;
    }

    hand.forEach(card => {
      const cardEl = this.createCardElement(card);
      cardEl.addEventListener('click', () => this.selectCard(card.id, cardEl));
      container.appendChild(cardEl);
    });
  }

  renderOpponentHand(count) {
    const container = document.getElementById('opponent-hand');
    container.innerHTML = '';

    for (let i = 0; i < count; i++) {
      const cardEl = document.createElement('div');
      cardEl.className = 'opponent-card';
      container.appendChild(cardEl);
    }
  }

  createCardElement(card) {
    const cardEl = document.createElement('div');
    cardEl.className = `card card-${card.rarity}`;
    cardEl.dataset.cardId = card.id;

    cardEl.innerHTML = `
      <div class="card-name">${card.name}</div>
      <div class="card-position">${card.positionName}</div>
      <div class="card-points">+${card.points}</div>
    `;

    return cardEl;
  }

  createSmallCardElement(card) {
    const cardEl = document.createElement('div');
    cardEl.className = `card card-${card.rarity}`;
    cardEl.style.transform = 'scale(0.9)';
    cardEl.style.cursor = 'default';

    cardEl.innerHTML = `
      <div class="card-name">${card.name}</div>
      <div class="card-position">${card.positionName}</div>
      <div class="card-points">+${card.points}</div>
    `;

    return cardEl;
  }

  selectCard(cardId, cardEl) {
    if (this.gameState.state !== 'playing') {
      return;
    }

    const myPlayed = this.gameState.currentPlayedCards[this.playerId];
    if (myPlayed) {
      return;
    }

    document.querySelectorAll('#player-hand .card').forEach(c => {
      c.classList.remove('selected');
    });

    this.selectedCard = cardId;
    cardEl.classList.add('selected');

    this.playCard(cardId);
  }

  playCard(cardId) {
    if (!this.gameId) return;

    this.sendMessage({
      type: 'playCard',
      playerId: this.playerId,
      gameId: this.gameId,
      cardId: cardId
    });

    this.selectedCard = null;
  }

  renderPlayedCards(playedCards, opponentId) {
    const playerPlayedContainer = document.getElementById('player-played-card');
    const opponentPlayedContainer = document.getElementById('opponent-played-card');

    playerPlayedContainer.innerHTML = '';
    opponentPlayedContainer.innerHTML = '';

    const myPlayed = playedCards[this.playerId];
    const opponentPlayed = opponentId ? playedCards[opponentId] : null;

    if (myPlayed) {
      if (myPlayed.faceDown) {
        const cardEl = document.createElement('div');
        cardEl.className = 'card card-face-down';
        cardEl.style.width = '90px';
        cardEl.style.height = '120px';
        playerPlayedContainer.appendChild(cardEl);
      } else {
        const cardEl = this.createSmallCardElement(myPlayed);
        playerPlayedContainer.appendChild(cardEl);
      }
    }

    if (opponentPlayed) {
      if (opponentPlayed.faceDown) {
        const cardEl = document.createElement('div');
        cardEl.className = 'card card-face-down';
        cardEl.style.width = '90px';
        cardEl.style.height = '120px';
        opponentPlayedContainer.appendChild(cardEl);
      } else {
        const cardEl = this.createSmallCardElement(opponentPlayed);
        opponentPlayedContainer.appendChild(cardEl);
      }
    }
  }

  showRoundResult(result) {
    const modal = document.getElementById('round-result-modal');
    const detail = document.getElementById('round-result-detail');

    detail.textContent = result.description;
    modal.classList.remove('hidden');
  }

  closeRoundResult() {
    const modal = document.getElementById('round-result-modal');
    modal.classList.add('hidden');
  }

  showGameOver(state, myPlayer, opponentPlayer) {
    const modal = document.getElementById('game-over-modal');
    const title = document.getElementById('game-over-title');
    const detail = document.getElementById('game-over-detail');
    const playerScore = document.getElementById('final-player-score');
    const opponentScore = document.getElementById('final-opponent-score');

    playerScore.textContent = `我的分数: ${myPlayer ? myPlayer.score : 0}`;
    opponentScore.textContent = `对手分数: ${opponentPlayer ? opponentPlayer.score : 0}`;

    if (state.gameWinner === this.playerId) {
      title.textContent = '🎉 胜利！';
      detail.textContent = '恭喜你获得胜利！';
    } else if (state.gameWinner === 'draw') {
      title.textContent = '🤝 平局！';
      detail.textContent = '双方比分相同，平局！';
    } else {
      title.textContent = '😔 失败';
      detail.textContent = '很遗憾，你输了...';
    }

    modal.classList.remove('hidden');
  }

  toggleRules() {
    const rulesContent = document.getElementById('rules-content');
    rulesContent.classList.toggle('show');
  }
}

const game = new BasketballGame();
