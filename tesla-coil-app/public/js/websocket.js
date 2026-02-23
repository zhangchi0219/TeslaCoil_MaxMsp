/**
 * websocket.js — WebSocket client manager with auto-reconnect
 */

class TeslaWebSocket {
  constructor(url, onMessage) {
    this.url = url;
    this.onMessage = onMessage;
    this.ws = null;
    this.reconnectDelay = 3000;
    this.reconnectTimer = null;
    this.isDestroyed = false;

    this._statusCallbacks = [];
    this._connect();
  }

  onStatus(cb) {
    this._statusCallbacks.push(cb);
  }

  _emitStatus(state) {
    this._statusCallbacks.forEach(cb => cb(state));
  }

  _connect() {
    if (this.isDestroyed) return;

    this._emitStatus('connecting');

    try {
      this.ws = new WebSocket(this.url);
    } catch (e) {
      console.error('[WS] Cannot create WebSocket:', e);
      this._scheduleReconnect();
      return;
    }

    this.ws.addEventListener('open', () => {
      console.log('[WS] Connected');
      this._emitStatus('connected');
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
    });

    this.ws.addEventListener('message', (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'pong') return; // ignore pong
        this.onMessage(data);
      } catch (e) {
        console.warn('[WS] Invalid JSON:', event.data);
      }
    });

    this.ws.addEventListener('close', () => {
      console.log('[WS] Disconnected');
      this._emitStatus('disconnected');
      this._scheduleReconnect();
    });

    this.ws.addEventListener('error', (err) => {
      console.error('[WS] Error:', err);
      this._emitStatus('disconnected');
    });

    // Client-side ping every 25s to keep connection alive
    this._pingTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 25000);
  }

  _scheduleReconnect() {
    if (this.isDestroyed) return;
    if (this.reconnectTimer) return;

    if (this._pingTimer) {
      clearInterval(this._pingTimer);
      this._pingTimer = null;
    }

    console.log(`[WS] Reconnecting in ${this.reconnectDelay / 1000}s...`);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this._connect();
    }, this.reconnectDelay);
  }

  destroy() {
    this.isDestroyed = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this._pingTimer) clearInterval(this._pingTimer);
    if (this.ws) this.ws.close();
  }
}
