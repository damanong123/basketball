class BasketballGame {
  constructor() {
    this.ws = null;
    this.playerId = localStorage.getItem('basketball_playerId') || this.generatePlayerId();
    this.gameId = null;
    this.gameState = null;
    this.selectedCard = null;
    this.roundResultShown = false;
    this.lastRoundResult = null;
    
    this.init();
  }

  generatePlayerId() {
    const id = Math.random().toString(36).substring(2, 15);
    localStorage.setItem('basketball_playerId', id);
    return id;
  }

  init() {
    this.bindEvents();
    this.connect();
  }

  bindEvents() {
    const self = this;

    document.getElementById('btn-ai').addEventListener('click', () => self.createAIGame());
    document.getElementById('btn-create').addEventListener('click', () => self.createRoom());
    document.getElementById('btn-join').addEventListener('click', () => self.showJoinScreen());
    
    document.getElementById('btn-rules-main').addEventListener('click', () => self.showRules());
    document.getElementById('btn-rules-game').addEventListener('click', () => self.showRules());
    document.getElementById('btn-close-rules').addEventListener('click', () => self.hideRules());
    document.querySelector('#rules-modal .modal-overlay').addEventListener('click', () => self.hideRules());

    document.getElementById('back-from-create').addEventListener('click', () => self.backToMenu());
    document.getElementById('back-from-join').addEventListener('click', () => self.backToMenu());
    document.getElementById('btn-copy-code').addEventListener('click', () => self.copyRoomCode());
    document.getElementById('btn-join-room').addEventListener('click', () => self.joinRoom());

    document.getElementById('btn-exit-game').addEventListener('click', () => self.leaveGame());

    document.getElementById('btn-continue').addEventListener('click', () => self.closeRoundResult());
    document.getElementById('btn-back-menu').addEventListener('click', () => self.backToMenu());

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const rulesModal = document.getElementById('rules-modal');
        if (!rulesModal.classList.contains('hidden')) {
          self.hideRules();
        }
      }
    });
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
      try {
        const message = JSON.parse(event.data);
        this.handleMessage(message);
      } catch (e) {
        console.error('消息解析错误:', e);
      }
    };

    this.ws.onclose = () => {
      console.log('WebSocket 连接关闭，尝试重连...');
      setTimeout(() => this.connect(), 3000);
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket 错误:', error);
    };
  }

  sendMessage(message) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket 未连接，消息未发送:', message);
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
    const targetScreen = document.getElementById(screenId);
    if (targetScreen) {
      targetScreen.classList.add('active');
    }
  }

  showMainMenu() {
    this.hideAllModals();
    this.showScreen('main-menu');
  }

  showCreateRoomScreen() {
    this.showScreen('create-room-screen');
  }

  showJoinScreen() {
    this.showScreen('join-room-screen');
    document.getElementById('room-code-input').focus();
  }

  showGameScreen() {
    this.showScreen('game-screen');
  }

  createAIGame() {
    console.log('点击人机对战');
    this.sendMessage({
      type: 'createRoom',
      playerId: this.playerId,
      roomType: 'ai'
    });
  }

  createRoom() {
    console.log('点击创建房间');
    this.sendMessage({
      type: 'createRoom',
      playerId: this.playerId,
      roomType: 'multi'
    });
  }

  joinRoom() {
    const input = document.getElementById('room-code-input');
    const roomCode = input.value.trim().toUpperCase();
    
    if (!roomCode) {
      alert('请输入房间号');
      input.focus();
      return;
    }

    console.log('加入房间:', roomCode);
    this.sendMessage({
      type: 'joinRoom',
      playerId: this.playerId,
      gameId: roomCode
    });
  }

  copyRoomCode() {
    const roomCode = document.getElementById('room-code').textContent;
    if (roomCode && roomCode !== '--') {
      navigator.clipboard.writeText(roomCode).then(() => {
        alert('房间号已复制: ' + roomCode);
      }).catch(() => {
        alert('请手动复制房间号: ' + roomCode);
      });
    }
  }

  backToMenu() {
    this.gameId = null;
    this.gameState = null;
    this.selectedCard = null;
    this.roundResultShown = false;
    this.lastRoundResult = null;
    this.showMainMenu();
  }

  leaveGame() {
    if (confirm('确定要退出游戏吗？')) {
      if (this.gameId) {
        this.sendMessage({
          type: 'leaveRoom',
          playerId: this.playerId,
          gameId: this.gameId
        });
      }
      this.backToMenu();
    }
  }

  showRules() {
    document.getElementById('rules-modal').classList.remove('hidden');
  }

  hideRules() {
    document.getElementById('rules-modal').classList.add('hidden');
  }

  hideAllModals() {
    document.querySelectorAll('.modal').forEach(modal => {
      modal.classList.add('hidden');
    });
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
      document.getElementById('player-score').textContent = myPlayer.score;
      const maxScore = 15;
      const playerPercent = Math.min((myPlayer.score / maxScore) * 100, 100);
      document.getElementById('player-score-fill').style.width = playerPercent + '%';
      this.renderPlayerHand(myPlayer.hand);
    }

    if (opponentPlayer) {
      const opponentName = opponentPlayer.isAi ? 'AI' : '对手';
      document.getElementById('opponent-name').textContent = opponentName;
      document.getElementById('opponent-avatar').textContent = opponentPlayer.isAi ? '🤖' : '👤';
      document.getElementById('opponent-score').textContent = opponentPlayer.score;
      
      const maxScore = 15;
      const opponentPercent = Math.min((opponentPlayer.score / maxScore) * 100, 100);
      document.getElementById('opponent-score-fill').style.width = opponentPercent + '%';
      
      this.renderOpponentHand(opponentPlayer.hand ? opponentPlayer.hand.length : 0);
    }

    document.getElementById('current-round').textContent = state.round;

    this.renderPlayedCards(state.currentPlayedCards, opponentId);

    if (state.state === 'round_end' && state.roundResults && state.roundResults.length > 0) {
      const lastResult = state.roundResults[state.roundResults.length - 1];
      if (!this.roundResultShown || JSON.stringify(this.lastRoundResult) !== JSON.stringify(lastResult)) {
        this.lastRoundResult = lastResult;
        this.roundResultShown = true;
        this.showRoundResult(lastResult);
      }
    }

    if (state.state === 'game_end') {
      setTimeout(() => {
        this.showGameOver(state, myPlayer, opponentPlayer);
      }, 500);
    }
  }

  renderPlayerHand(hand) {
    const container = document.getElementById('player-hand');
    container.innerHTML = '';

    if (!hand || hand.length === 0) {
      return;
    }

    const self = this;
    hand.forEach(card => {
      const cardEl = this.createCardElement(card);
      cardEl.addEventListener('click', () => {
        self.selectCard(card.id, cardEl);
      });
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
    if (!this.gameState || this.gameState.state !== 'playing') {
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
    if (!this.gameId) {
      console.warn('没有游戏ID，无法出牌');
      return;
    }

    console.log('出牌:', cardId);
    this.sendMessage({
      type: 'playCard',
      playerId: this.playerId,
      gameId: this.gameId,
      cardId: cardId
    });

    this.selectedCard = null;
  }

  renderPlayedCards(playedCards, opponentId) {
    const playerPlayedContainer = document.getElementById('player-played-slot');
    const opponentPlayedContainer = document.getElementById('opponent-played-slot');

    const myPlayed = playedCards[this.playerId];
    const opponentPlayed = opponentId ? playedCards[opponentId] : null;

    playerPlayedContainer.innerHTML = '';
    opponentPlayedContainer.innerHTML = '';

    if (myPlayed) {
      if (myPlayed.faceDown) {
        const cardEl = document.createElement('div');
        cardEl.className = 'card card-face-down';
        cardEl.style.width = '85px';
        cardEl.style.height = '115px';
        playerPlayedContainer.appendChild(cardEl);
      } else {
        const cardEl = this.createSmallCardElement(myPlayed);
        playerPlayedContainer.appendChild(cardEl);
      }
      playerPlayedContainer.classList.add('has-card');
    } else {
      const placeholder = document.createElement('div');
      placeholder.className = 'slot-placeholder';
      placeholder.textContent = '?';
      playerPlayedContainer.appendChild(placeholder);
      playerPlayedContainer.classList.remove('has-card');
    }

    if (opponentPlayed) {
      if (opponentPlayed.faceDown) {
        const cardEl = document.createElement('div');
        cardEl.className = 'card card-face-down';
        cardEl.style.width = '85px';
        cardEl.style.height = '115px';
        opponentPlayedContainer.appendChild(cardEl);
      } else {
        const cardEl = this.createSmallCardElement(opponentPlayed);
        opponentPlayedContainer.appendChild(cardEl);
      }
      opponentPlayedContainer.classList.add('has-card');
    } else {
      const placeholder = document.createElement('div');
      placeholder.className = 'slot-placeholder';
      placeholder.textContent = '?';
      opponentPlayedContainer.appendChild(placeholder);
      opponentPlayedContainer.classList.remove('has-card');
    }
  }

  showRoundResult(result) {
    const modal = document.getElementById('round-modal');
    const detail = document.getElementById('round-detail-text');
    const title = document.getElementById('round-result-title');
    const emoji = document.getElementById('round-emoji');
    const header = document.getElementById('round-result-header');

    const playerIds = Object.keys(this.gameState.players);
    const myId = this.playerId;
    const opponentId = playerIds.find(id => id !== myId);

    const isMyWin = (result.player1.id === myId && result.player1.points > 0) ||
                    (result.player2.id === myId && result.player2.points > 0);
    const isOpponentWin = (result.player1.id === opponentId && result.player1.points > 0) ||
                          (result.player2.id === opponentId && result.player2.points > 0);

    if (isMyWin) {
      emoji.textContent = '🎉';
      title.textContent = '本回合获胜！';
      header.style.background = 'linear-gradient(135deg, #27ae60, #2ecc71)';
      header.style.padding = '1rem';
      header.style.borderRadius = '12px';
      header.style.marginBottom = '1.5rem';
    } else if (isOpponentWin) {
      emoji.textContent = '😔';
      title.textContent = '本回合失败';
      header.style.background = 'linear-gradient(135deg, #c0392b, #e74c3c)';
      header.style.padding = '1rem';
      header.style.borderRadius = '12px';
      header.style.marginBottom = '1.5rem';
    } else {
      emoji.textContent = '🤝';
      title.textContent = '本回合平局';
      header.style.background = 'linear-gradient(135deg, #f39c12, #e67e22)';
      header.style.padding = '1rem';
      header.style.borderRadius = '12px';
      header.style.marginBottom = '1.5rem';
    }

    detail.textContent = result.description;

    const myCardSlot = document.getElementById('round-my-card');
    const opponentCardSlot = document.getElementById('round-opponent-card');

    myCardSlot.innerHTML = '';
    opponentCardSlot.innerHTML = '';

    const myCard = result.player1.id === myId ? result.player1.card : result.player2.card;
    const opponentCard = result.player1.id === opponentId ? result.player1.card : result.player2.card;

    if (myCard) {
      myCardSlot.appendChild(this.createSmallCardElement(myCard));
    }
    if (opponentCard) {
      opponentCardSlot.appendChild(this.createSmallCardElement(opponentCard));
    }

    modal.classList.remove('hidden');
  }

  closeRoundResult() {
    const modal = document.getElementById('round-modal');
    modal.classList.add('hidden');
    
    if (this.gameId && this.gameState && this.gameState.state === 'round_end') {
      console.log('发送确认回合消息');
      this.sendMessage({
        type: 'confirmRound',
        gameId: this.gameId
      });
    }
    
    this.roundResultShown = false;
    this.lastRoundResult = null;
  }

  showGameOver(state, myPlayer, opponentPlayer) {
    const modal = document.getElementById('gameover-modal');
    const title = document.getElementById('gameover-title');
    const detail = document.getElementById('gameover-detail');
    const emoji = document.getElementById('gameover-emoji');
    const header = document.getElementById('gameover-header');

    const myScore = myPlayer ? myPlayer.score : 0;
    const opponentScore = opponentPlayer ? opponentPlayer.score : 0;

    document.getElementById('final-my-score').textContent = myScore;
    document.getElementById('final-opponent-score').textContent = opponentScore;

    if (state.gameWinner === this.playerId) {
      emoji.textContent = '🏆';
      title.textContent = '恭喜获胜！';
      detail.textContent = '你赢得了这场比赛！';
      header.style.background = 'linear-gradient(135deg, #27ae60, #2ecc71)';
      header.style.padding = '1.5rem';
      header.style.borderRadius = '16px';
    } else if (state.gameWinner === 'draw') {
      emoji.textContent = '🤝';
      title.textContent = '平局！';
      detail.textContent = '双方比分相同，平局！';
      header.style.background = 'linear-gradient(135deg, #f39c12, #e67e22)';
      header.style.padding = '1.5rem';
      header.style.borderRadius = '16px';
    } else {
      emoji.textContent = '😢';
      title.textContent = '游戏结束';
      detail.textContent = '很遗憾，你输了...';
      header.style.background = 'linear-gradient(135deg, #c0392b, #e74c3c)';
      header.style.padding = '1.5rem';
      header.style.borderRadius = '16px';
    }

    modal.classList.remove('hidden');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  console.log('DOM 加载完成，初始化游戏');
  window.game = new BasketballGame();
});
