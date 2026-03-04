# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Install dependencies
npm install

# Start server (production)
npm start

# Start server with auto-reload on file changes
npm run dev
```

The app runs at `http://localhost:3000`. There is no build step — frontend JS is plain ES5-style scripts loaded directly via `<script>` tags in `index.html`.

### Testing without Max/MSP

Use the test API endpoints to simulate MIDI events:

```
GET /api/test/note?pitch=60&velocity=100   # fire note_on then note_off after 500ms
GET /api/test/cc?cc=1&value=64             # control change
GET /api/test/mode?mode=chord              # mode change (single|chord|burst|continuous)
GET /api/status                            # server health check
```

## Architecture

### Signal Flow

```
Max/MSP (MIDI) → OSC/UDP:8000 → Node.js server.js → WebSocket:3000 → Browser
```

`server.js` is the central hub: it receives OSC over UDP, translates messages to JSON, and broadcasts to all WebSocket clients. The browser never communicates directly with Max/MSP.

### OSC → WebSocket Message Mapping

| OSC address   | JSON `type`      | Key fields                    |
|---------------|------------------|-------------------------------|
| `/note/on`    | `note_on`        | `pitch` (0-127), `velocity` (0-127) |
| `/note/off`   | `note_off`       | `pitch`                       |
| `/control`    | `control_change` | `cc`, `value`                 |
| `/tesla/mode` | `mode_change`    | `mode` (string)               |

### Frontend Module Roles

All frontend code is plain JS classes loaded as global scripts (no bundler). Load order in `index.html` matters:

1. **`websocket.js`** — `TeslaWebSocket` class: manages WebSocket connection with auto-reconnect (3s). Emits status events (`connected`/`connecting`/`disconnected`) and dispatches parsed JSON messages to a callback.

2. **`ui.js`** — `TeslaUI` class: handles the status indicator, active-notes dashboard (note chips), message log (last 50 entries), and msg/s rate counter.

3. **`science-panel.js`** — `SciencePanel` class: manages tab switching and collapse/expand for the left educational panel.

4. **`tesla-coil.js`** — `TeslaCoilModel` class: builds the Three.js 3D coil geometry (base, primary coil, secondary helix, toroid, top sphere, particle field). Has an `update(time)` method for particle rotation and sphere pulse.

5. **`lightning.js`** — `LightningManager` class: spawns/removes procedural arc meshes. Arcs are `THREE.Line` objects with a glow copy. Pitch maps to color (blue-purple → yellow-white via HSL); velocity maps to length and brightness. Max 10 simultaneous arcs. Four modes: `single` (clears previous), `chord` (accumulates), `burst` (3-5 arcs per note), `continuous` (long-duration arcs).

6. **`main.js`** — Entry point: creates Three.js scene, camera, lights, post-processing (UnrealBloom), instantiates all classes, wires `TeslaWebSocket` callbacks to `TeslaUI.handleMessage()` and `handleGameEvent()`, runs the animation loop.

### Key Constants

- HTTP/WebSocket port: `3000` (server.js `HTTP_PORT`)
- OSC UDP listen port: `8000` (server.js `OSC_PORT`)
- Arc origin Y position: `4.85` (top of coil, must match `TeslaCoilModel.topSphere.position.y` and `LightningManager.origin`)
- Three.js version pinned to `r128` via CDN (post-processing imports are version-sensitive)

### Max/MSP Patch

`maxmsp/tesla-controller.maxpat` is the Max/MSP patch. It uses `udpsend 127.0.0.1 8000` to send OSC. The standard patch wiring is `[notein] → [pack i i] → [prepend /note/on] → [udpsend 127.0.0.1 8000]`.
