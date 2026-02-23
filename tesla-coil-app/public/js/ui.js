/**
 * ui.js — Connection status + message log + dashboard UI
 */

class TeslaUI {
  constructor() {
    // Connection status elements
    this.statusDot = document.getElementById('status-dot');
    this.statusText = document.getElementById('status-text');

    // Dashboard elements
    this.activeNotesDisplay = document.getElementById('active-notes-display');
    this.lastMsgEl = document.getElementById('last-msg');
    this.msgRateEl = document.getElementById('msg-rate');
    this.modeValueEl = document.getElementById('mode-value');

    // Message log
    this.messageLog = document.getElementById('message-log');
    this.logCountEl = document.getElementById('log-count');
    this.logSection = document.getElementById('message-log-section');
    this.logHeader = document.getElementById('log-header');

    // State
    this.activeNotes = new Map(); // pitch -> { velocity, chipEl }
    this.logEntries = [];
    this.maxLogEntries = 50;
    this.msgCount = 0;
    this.msgCountWindow = 0; // messages in current second
    this.currentMode = 'SINGLE';

    // Message rate tracking
    this._rateInterval = setInterval(() => {
      if (this.msgRateEl) {
        this.msgRateEl.textContent = `${this.msgCountWindow} msg/s`;
        this.msgCountWindow = 0;
      }
    }, 1000);

    // Log toggle
    if (this.logHeader) {
      this.logHeader.addEventListener('click', () => {
        this.logSection.classList.toggle('collapsed');
        this._updateLogToggleIcon();
      });
    }
  }

  _updateLogToggleIcon() {
    const toggle = document.getElementById('log-toggle');
    if (toggle) {
      toggle.textContent = this.logSection.classList.contains('collapsed') ? '▶' : '▼';
    }
  }

  // ── Connection Status ──────────────────────────────────────────────────────

  setStatus(state) {
    // state: 'connected' | 'connecting' | 'disconnected'
    const dot = this.statusDot;
    const text = this.statusText;
    if (!dot || !text) return;

    dot.className = '';
    if (state === 'connected') {
      dot.classList.add('connected');
      text.textContent = '已连接';
      text.style.color = 'var(--success)';
    } else if (state === 'connecting') {
      dot.classList.add('connecting');
      text.textContent = '重连中...';
      text.style.color = 'var(--warning)';
    } else {
      text.textContent = '未连接';
      text.style.color = 'var(--danger)';
    }
  }

  // ── Message Dispatch ───────────────────────────────────────────────────────

  handleMessage(data) {
    this.msgCount++;
    this.msgCountWindow++;

    switch (data.type) {
      case 'note_on':
        this._onNoteOn(data);
        this._logNoteOn(data);
        break;
      case 'note_off':
        this._onNoteOff(data);
        this._logNoteOff(data);
        break;
      case 'control_change':
        this._logCC(data);
        break;
      case 'mode_change':
        this._onModeChange(data);
        this._logMode(data);
        break;
      case 'connected':
        this._logSystem('Server connected');
        break;
    }

    // Update "last message" field
    if (this.lastMsgEl) {
      this.lastMsgEl.textContent = this._formatLastMsg(data);
    }
  }

  // ── Active Notes (dashboard) ──────────────────────────────────────────────

  _onNoteOn(data) {
    const noteName = this._pitchToName(data.pitch);
    if (this.activeNotes.has(data.pitch)) {
      this._removeNoteChip(data.pitch);
    }
    const chip = document.createElement('span');
    chip.className = 'note-chip';
    chip.textContent = noteName;
    chip.dataset.pitch = data.pitch;
    this.activeNotesDisplay?.appendChild(chip);
    this.activeNotes.set(data.pitch, { velocity: data.velocity, chip });
  }

  _onNoteOff(data) {
    this._removeNoteChip(data.pitch);
  }

  _removeNoteChip(pitch) {
    const entry = this.activeNotes.get(pitch);
    if (entry && entry.chip && entry.chip.parentNode) {
      entry.chip.parentNode.removeChild(entry.chip);
    }
    this.activeNotes.delete(pitch);
  }

  _onModeChange(data) {
    this.currentMode = (data.mode || 'single').toUpperCase();
    if (this.modeValueEl) {
      this.modeValueEl.textContent = this.currentMode;
    }
    const modeEl = document.getElementById('mode-value');
    if (modeEl) modeEl.textContent = this.currentMode;
  }

  // ── Log Entries ────────────────────────────────────────────────────────────

  _appendLog(type, typeCls, params) {
    const time = this._formatTime(Date.now());
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.innerHTML = `
      <span class="log-time">[${time}]</span>
      <span class="log-type ${typeCls}">${type}</span>
      <span class="log-params">${params}</span>
    `;
    this.messageLog?.appendChild(entry);
    this.logEntries.push(entry);

    // Trim to max entries
    while (this.logEntries.length > this.maxLogEntries) {
      const old = this.logEntries.shift();
      old.parentNode?.removeChild(old);
    }

    // Update count badge
    if (this.logCountEl) {
      this.logCountEl.textContent = `(${this.logEntries.length})`;
    }

    // Auto-scroll to bottom
    if (this.messageLog) {
      this.messageLog.scrollTop = this.messageLog.scrollHeight;
    }
  }

  _logNoteOn(data) {
    const name = this._pitchToName(data.pitch);
    this._appendLog(
      'NOTE ON ',
      'note-on',
      `pitch: ${data.pitch} (${name}) | vel: ${data.velocity}`
    );
  }

  _logNoteOff(data) {
    const name = this._pitchToName(data.pitch);
    this._appendLog(
      'NOTE OFF',
      'note-off',
      `pitch: ${data.pitch} (${name})`
    );
  }

  _logCC(data) {
    this._appendLog(
      'CC      ',
      'cc',
      `cc: ${data.cc} | value: ${data.value}`
    );
  }

  _logMode(data) {
    this._appendLog(
      'MODE    ',
      'mode',
      `mode: ${data.mode}`
    );
  }

  _logSystem(msg) {
    this._appendLog('SYSTEM  ', 'system', msg);
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  _pitchToName(pitch) {
    const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const octave = Math.floor(pitch / 12) - 1;
    return names[pitch % 12] + octave;
  }

  _formatTime(ts) {
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    const ms = String(d.getMilliseconds()).padStart(3, '0');
    return `${hh}:${mm}:${ss}.${ms}`;
  }

  _formatLastMsg(data) {
    switch (data.type) {
      case 'note_on':
        return `NOTE ON ${this._pitchToName(data.pitch)} vel=${data.velocity}`;
      case 'note_off':
        return `NOTE OFF ${this._pitchToName(data.pitch)}`;
      case 'control_change':
        return `CC ${data.cc}=${data.value}`;
      case 'mode_change':
        return `MODE: ${data.mode}`;
      default:
        return data.type;
    }
  }

  destroy() {
    clearInterval(this._rateInterval);
  }
}
