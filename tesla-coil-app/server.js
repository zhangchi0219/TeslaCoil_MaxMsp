/**
 * Tesla Coil App - Node.js Server
 * Express HTTP + WebSocket + OSC UDP receiver
 */

const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const osc = require('osc');
const path = require('path');

const HTTP_PORT = 3000;
const OSC_PORT = 8000;

// ─── Express App ─────────────────────────────────────────────────────────────
const app = express();
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/status', (req, res) => {
  res.json({
    server: 'running',
    wsClients: wss.clients.size,
    oscPort: OSC_PORT,
    uptime: process.uptime()
  });
});

// Test endpoint: simulate a note_on message without Max/MSP
app.get('/api/test/note', (req, res) => {
  const pitch = parseInt(req.query.pitch) || 60;
  const velocity = parseInt(req.query.velocity) || 100;
  const msg = {
    type: 'note_on',
    pitch,
    velocity,
    timestamp: Date.now()
  };
  broadcast(msg);

  // Auto note_off after 500ms
  setTimeout(() => {
    broadcast({ type: 'note_off', pitch, timestamp: Date.now() });
  }, 500);

  res.json({ sent: true, message: msg });
});

// Test endpoint: simulate a control_change message
app.get('/api/test/cc', (req, res) => {
  const cc = parseInt(req.query.cc) || 1;
  const value = parseInt(req.query.value) || 64;
  const msg = { type: 'control_change', cc, value, timestamp: Date.now() };
  broadcast(msg);
  res.json({ sent: true, message: msg });
});

// Test endpoint: simulate mode change
app.get('/api/test/mode', (req, res) => {
  const mode = req.query.mode || 'single';
  const msg = { type: 'mode_change', mode, timestamp: Date.now() };
  broadcast(msg);
  res.json({ sent: true, message: msg });
});

// ─── HTTP + WebSocket Server ──────────────────────────────────────────────────
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

wss.on('connection', (ws, req) => {
  const ip = req.socket.remoteAddress;
  console.log(`[WS] Client connected: ${ip} (total: ${wss.clients.size})`);

  // Send welcome message with current server state
  ws.send(JSON.stringify({
    type: 'connected',
    message: 'Connected to Tesla Coil server',
    oscPort: OSC_PORT,
    timestamp: Date.now()
  }));

  ws.on('message', (data) => {
    // Handle messages from browser (e.g., ping)
    try {
      const msg = JSON.parse(data);
      if (msg.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
      }
    } catch (e) {
      // ignore non-JSON
    }
  });

  ws.on('close', () => {
    console.log(`[WS] Client disconnected (remaining: ${wss.clients.size})`);
  });

  ws.on('error', (err) => {
    console.error('[WS] Client error:', err.message);
  });
});

// Heartbeat: ping all clients every 30s
setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.ping();
    }
  });
}, 30000);

function broadcast(data) {
  const json = JSON.stringify(data);
  wss.clients.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(json);
    }
  });
}

// ─── OSC UDP Receiver ─────────────────────────────────────────────────────────
const oscPort = new osc.UDPPort({
  localAddress: '0.0.0.0',
  localPort: OSC_PORT,
  metadata: true
});

oscPort.on('ready', () => {
  console.log(`[OSC] Listening on UDP port ${OSC_PORT}`);
});

oscPort.on('message', (oscMsg) => {
  console.log('[OSC] Received:', oscMsg.address, oscMsg.args);

  let msg = null;

  try {
    const args = oscMsg.args.map(a => a.value);

    switch (oscMsg.address) {
      case '/note/on':
        msg = {
          type: 'note_on',
          pitch: args[0] || 60,
          velocity: args[1] || 64,
          timestamp: Date.now()
        };
        break;

      case '/note/off':
        msg = {
          type: 'note_off',
          pitch: args[0] || 60,
          timestamp: Date.now()
        };
        break;

      case '/control':
        msg = {
          type: 'control_change',
          cc: args[0] || 0,
          value: args[1] || 0,
          timestamp: Date.now()
        };
        break;

      case '/tesla/mode':
        msg = {
          type: 'mode_change',
          mode: args[0] || 'single',
          timestamp: Date.now()
        };
        break;

      default:
        console.log('[OSC] Unknown address:', oscMsg.address);
        break;
    }

    if (msg) {
      broadcast(msg);
    }
  } catch (err) {
    console.error('[OSC] Parse error:', err.message);
  }
});

oscPort.on('error', (err) => {
  console.error('[OSC] Error:', err.message);
});

oscPort.open();

// ─── Start Server ─────────────────────────────────────────────────────────────
server.listen(HTTP_PORT, () => {
  console.log(`[Server] Tesla Coil App running at http://localhost:${HTTP_PORT}`);
  console.log(`[Server] WebSocket: ws://localhost:${HTTP_PORT}`);
  console.log(`[Server] OSC receiver: UDP 0.0.0.0:${OSC_PORT}`);
  console.log(`[Server] Test API: http://localhost:${HTTP_PORT}/api/test/note?pitch=60&velocity=100`);
});

server.on('error', (err) => {
  console.error('[Server] Error:', err.message);
  process.exit(1);
});
