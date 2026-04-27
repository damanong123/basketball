const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');
const GameManager = require('./gameManager');

const PORT = 3000;

const server = http.createServer((req, res) => {
  console.log('HTTP 请求:', req.method, req.url);
  
  if (req.url === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }

  let urlPath = req.url.split('?')[0];
  let filePath = path.join(__dirname, '..', 'public');
  
  if (urlPath === '/' || urlPath === '') {
    filePath = path.join(filePath, 'index.html');
  } else {
    filePath = path.join(filePath, urlPath.substring(1));
  }

  console.log('文件路径:', filePath);

  const extname = String(path.extname(filePath)).toLowerCase();
  const contentTypes = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8'
  };

  const contentType = contentTypes[extname] || 'application/octet-stream';

  fs.readFile(filePath, (error, content) => {
    if (error) {
      console.error('读取文件错误:', filePath, error.code);
      if (error.code === 'ENOENT') {
        res.writeHead(404);
        res.end('File not found: ' + filePath);
      } else {
        res.writeHead(500);
        res.end('Server Error: ' + error.code);
      }
    } else {
      console.log('文件读取成功:', filePath, '大小:', content.length);
      res.writeHead(200, { 
        'Content-Type': contentType,
        'Content-Length': content.length
      });
      res.end(content);
    }
  });
});

const wss = new WebSocket.Server({ server });
const gameManager = new GameManager();

wss.on('connection', (ws) => {
  console.log('新玩家连接');
  let playerId = null;
  let gameId = null;

  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data);
      handleMessage(ws, message);
    } catch (error) {
      console.error('消息解析错误:', error);
    }
  });

  ws.on('close', () => {
    console.log('玩家断开连接');
    if (playerId && gameId) {
      gameManager.playerDisconnect(gameId, playerId);
    }
  });

  const handleMessage = (ws, message) => {
    switch (message.type) {
      case 'join':
        handleJoin(ws, message);
        break;
      case 'createRoom':
        handleCreateRoom(ws, message);
        break;
      case 'joinRoom':
        handleJoinRoom(ws, message);
        break;
      case 'playCard':
        handlePlayCard(ws, message);
        break;
      case 'confirmRound':
        handleConfirmRound(ws, message);
        break;
      case 'ready':
        handleReady(ws, message);
        break;
      case 'getGameState':
        handleGetGameState(ws, message);
        break;
      case 'leaveRoom':
        handleLeaveRoom(ws, message);
        break;
    }
  };

  const handleJoin = (ws, message) => {
    playerId = message.playerId;
    if (!playerId) {
      playerId = generateId();
    }
    sendMessage(ws, {
      type: 'playerId',
      playerId: playerId
    });
  };

  const handleCreateRoom = (ws, message) => {
    console.log('收到创建房间请求:', message);
    playerId = message.playerId;
    const roomType = message.roomType || 'ai';
    const game = gameManager.createGame(playerId, roomType);
    gameId = game.id;

    console.log('房间创建成功，ID:', gameId, '类型:', roomType);

    sendMessage(ws, {
      type: 'roomCreated',
      gameId: gameId,
      game: game.getState(playerId)
    });
  };

  const handleJoinRoom = (ws, message) => {
    playerId = message.playerId;
    gameId = message.gameId;

    const result = gameManager.joinGame(gameId, playerId);
    if (result.success) {
      const game = result.game;
      sendMessage(ws, {
        type: 'roomJoined',
        gameId: gameId,
        game: game.getState(playerId)
      });

      broadcastGameState(gameId);
    } else {
      sendMessage(ws, {
        type: 'error',
        message: result.message
      });
    }
  };

  const handlePlayCard = (ws, message) => {
    playerId = message.playerId;
    gameId = message.gameId;
    const cardId = message.cardId;

    const result = gameManager.playCard(gameId, playerId, cardId);
    if (result.success) {
      broadcastGameState(gameId);
    } else {
      sendMessage(ws, {
        type: 'error',
        message: result.message
      });
    }
  };

  const handleConfirmRound = (ws, message) => {
    console.log('收到确认回合请求:', message);
    const confirmGameId = message.gameId;
    
    const result = gameManager.confirmRound(confirmGameId);
    console.log('确认回合结果:', result);
    
    if (result.success) {
      broadcastGameState(confirmGameId);
    } else {
      sendMessage(ws, {
        type: 'error',
        message: result.message
      });
    }
  };

  const handleReady = (ws, message) => {
    playerId = message.playerId;
    gameId = message.gameId;

    const result = gameManager.setReady(gameId, playerId);
    if (result.success) {
      broadcastGameState(gameId);
    } else {
      sendMessage(ws, {
        type: 'error',
        message: result.message
      });
    }
  };

  const handleGetGameState = (ws, message) => {
    playerId = message.playerId;
    gameId = message.gameId;

    const game = gameManager.getGame(gameId);
    if (game) {
      sendMessage(ws, {
        type: 'gameState',
        game: game.getState(playerId)
      });
    }
  };

  const handleLeaveRoom = (ws, message) => {
    playerId = message.playerId;
    gameId = message.gameId;

    gameManager.leaveGame(gameId, playerId);
    gameId = null;
  };

  const sendMessage = (ws, message) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  };

  const broadcastGameState = (gid) => {
    const game = gameManager.getGame(gid);
    if (!game) return;

    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        const state = game.getState(null);
        client.send(JSON.stringify({
          type: 'gameUpdate',
          game: state
        }));
      }
    });
  };
});

const generateId = () => {
  return Math.random().toString(36).substring(2, 15);
};

server.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
