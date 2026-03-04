/**
 * lightning.js — Electric arc / lightning bolt effect (v2)
 *
 * Improvements over v1:
 *   - Branching: each triggered arc spawns 1-2 sub-branches from midpoints
 *   - 4 arc types: upward / sideways / groundstrike / spiral
 *   - Ambient idle corona discharges between notes
 *   - More dramatic flickering (occasional full blink-off)
 *   - Faster reshape interval, more segments, stronger jitter
 *   - Single mode fires 2-3 arcs instead of 1
 *   - Max simultaneous arcs raised to 24
 */

class LightningManager {
  constructor(scene) {
    this.scene = scene;
    this.arcs = [];
    this.maxArcs = 24;
    this.origin = new THREE.Vector3(0, 4.85, 0);
    this.mode = 'single';

    // Ambient discharge tracking
    this._lastNoteTime = 0;
    this._nextAmbientTime = 0;
  }

  // ── Public API ──────────────────────────────────────────────────────────────

  triggerArc(pitch, velocity) {
    this._lastNoteTime = Date.now();

    switch (this.mode) {
      case 'single':
        [...this.arcs].forEach(a => this._removeArc(a));
        this.arcs = [];
        // 2-3 arcs per trigger for richness
        this._multiSpawn(pitch, velocity, 2 + Math.floor(Math.random() * 2));
        break;

      case 'burst':
        this._multiSpawn(pitch, velocity, 4 + Math.floor(Math.random() * 4));
        break;

      case 'continuous':
        if (this.arcs.length >= this.maxArcs) this._removeArc(this.arcs[0]);
        this._spawnGroup(pitch, velocity, 30000);
        break;

      case 'chord':
      default:
        if (this.arcs.length >= this.maxArcs) this._removeArc(this.arcs[0]);
        this._spawnGroup(pitch, velocity);
        break;
    }
  }

  setMode(mode) {
    this.mode = mode.toLowerCase();
    [...this.arcs].forEach(a => this._removeArc(a));
    this.arcs = [];
  }

  releaseArc(pitch) {
    // Only release non-branch arcs (branches die on their own)
    const arc = this.arcs.find(a => a.pitch === pitch && a.active && !a.isBranch);
    if (arc) {
      arc.active = false;
      arc.duration = Math.min(arc.duration, 300);
      arc.createdAt = Date.now() - arc.duration * 0.5;
    }
  }

  update(time) {
    const now = Date.now();
    const toRemove = [];

    this.arcs.forEach(arc => {
      const elapsed = now - arc.createdAt;
      const t = elapsed / arc.duration;

      if (t >= 1) {
        toRemove.push(arc);
        return;
      }

      const fade = 1 - t;

      // More dramatic flickering: 6% chance of full blink-off per frame
      let flicker;
      if (arc.active) {
        flicker = Math.random() < 0.06 ? 0 : (0.4 + Math.random() * 0.6);
      } else {
        flicker = Math.max(0, fade);
      }

      const mainOpacity = flicker * fade * (arc.isBranch ? 0.75 : 1.0);
      const glowOpacity = flicker * fade * (arc.isBranch ? 0.18 : 0.40);

      if (arc.lineMesh.material) arc.lineMesh.material.opacity = mainOpacity;
      if (arc.glowMesh.material) arc.glowMesh.material.opacity = glowOpacity;

      // Reshape more frequently (every ~25ms) for livelier shimmer
      if (arc.active && elapsed % 25 < 16) {
        this._reshapeArc(arc);
      }
    });

    toRemove.forEach(arc => this._removeArc(arc));

    // Ambient idle corona: fires when quiet for >800ms
    const timeSinceNote = now - this._lastNoteTime;
    if (timeSinceNote > 800 && now > this._nextAmbientTime && this.arcs.length < this.maxArcs - 2) {
      this._spawnAmbientArc();
      this._nextAmbientTime = now + 1200 + Math.random() * 2800;
    }
  }

  dispose() {
    this.arcs.forEach(arc => this._removeArc(arc));
  }

  // ── Private ─────────────────────────────────────────────────────────────────

  /** Spawn `count` independent arc groups */
  _multiSpawn(pitch, velocity, count) {
    for (let i = 0; i < count && this.arcs.length < this.maxArcs; i++) {
      this._spawnGroup(pitch, velocity);
    }
  }

  /**
   * Spawn one main arc + 1-2 branches that split from its midpoints.
   */
  _spawnGroup(pitch, velocity, durationOverride) {
    const arcType = this._randomArcType();
    const length  = this._velocityToLength(velocity);

    // Generate main arc path so branches can reuse midpoints
    const mainPoints = this._generateArcPoints(length, arcType, this.origin);
    this._spawnArcFromPoints(pitch, velocity, mainPoints, length, arcType, this.origin, durationOverride, false);

    // 1-2 branches starting from a random midpoint of the main arc
    const branchCount = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < branchCount && this.arcs.length < this.maxArcs; i++) {
      const midIdx = Math.floor(mainPoints.length * (0.2 + Math.random() * 0.5));
      const branchOrigin = mainPoints[midIdx];
      const branchLen    = length * (0.2 + Math.random() * 0.4);
      const branchPitch  = Math.max(0, Math.min(127, pitch + Math.floor((Math.random() - 0.5) * 40)));
      const branchVel    = Math.floor(velocity * (0.25 + Math.random() * 0.45));
      const baseDur      = durationOverride !== undefined ? durationOverride : 600 + branchVel * 4;
      const branchDur    = baseDur * (0.25 + Math.random() * 0.4);
      const branchType   = this._randomArcType();
      const branchPoints = this._generateArcPoints(branchLen, branchType, branchOrigin);
      this._spawnArcFromPoints(branchPitch, branchVel, branchPoints, branchLen, branchType, branchOrigin, branchDur, true);
    }
  }

  /** Small, dim, fast corona arc for idle atmosphere */
  _spawnAmbientArc() {
    const pitch  = 20 + Math.floor(Math.random() * 60);
    const vel    = 5 + Math.floor(Math.random() * 20);
    const length = 0.4 + Math.random() * 1.2;
    const type   = this._randomArcType();
    const points = this._generateArcPoints(length, type, this.origin);
    this._spawnArcFromPoints(pitch, vel, points, length, type, this.origin, 120 + Math.random() * 280, true);
    // Start fading immediately (not held)
    const arc = this.arcs[this.arcs.length - 1];
    if (arc) arc.active = false;
  }

  _spawnArcFromPoints(pitch, velocity, points, length, arcType, origin, durationOverride, isBranch) {
    const color = this._pitchToColor(pitch);
    const { lineMesh, glowMesh } = this._createArcMesh(color, points, isBranch);
    this.scene.add(lineMesh);
    this.scene.add(glowMesh);

    const arc = {
      id:        `arc_${Date.now()}_${Math.random()}`,
      pitch,
      velocity,
      lineMesh,
      glowMesh,
      createdAt: Date.now(),
      duration:  durationOverride !== undefined ? durationOverride : 600 + velocity * 4,
      active:    true,
      isBranch,
      // stored for reshaping
      length,
      arcType,
      origin:    origin.clone()
    };

    this.arcs.push(arc);
    return arc;
  }

  _createArcMesh(color, points, isBranch) {
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 1.0,
      linewidth: 1
    });
    const lineMesh = new THREE.Line(geo, mat);

    const glowGeo = new THREE.BufferGeometry().setFromPoints(points);
    const glowMat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: isBranch ? 0.2 : 0.35,
      linewidth: 1
    });
    const glowMesh = new THREE.Line(glowGeo, glowMat);
    glowMesh.scale.set(1.02, 1.0, 1.02);

    return { lineMesh, glowMesh };
  }

  _reshapeArc(arc) {
    const points = this._generateArcPoints(arc.length, arc.arcType, arc.origin);
    this._setMeshPoints(arc.lineMesh, points);
    this._setMeshPoints(arc.glowMesh, points);
  }

  _setMeshPoints(mesh, points) {
    const positions = new Float32Array(points.length * 3);
    points.forEach((p, i) => {
      positions[i * 3]     = p.x;
      positions[i * 3 + 1] = p.y;
      positions[i * 3 + 2] = p.z;
    });
    mesh.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    mesh.geometry.attributes.position.needsUpdate = true;
  }

  // ── Arc type selection ───────────────────────────────────────────────────────

  _randomArcType() {
    const r = Math.random();
    if (r < 0.50) return 'upward';
    if (r < 0.72) return 'sideways';
    if (r < 0.87) return 'groundstrike';
    return 'spiral';
  }

  // ── Path generation ──────────────────────────────────────────────────────────

  /**
   * Generate a jagged lightning bolt path.
   * @param {number} length  Total arc length
   * @param {string} arcType 'upward' | 'sideways' | 'groundstrike' | 'spiral'
   * @param {THREE.Vector3} origin  Start point (defaults to coil tip)
   */
  _generateArcPoints(length, arcType, origin) {
    const org = origin || this.origin;

    if (arcType === 'spiral') {
      return this._generateSpiralPoints(length, org);
    }

    const segments    = 20 + Math.floor(Math.random() * 13); // 20-32
    const points      = [org.clone()];
    const stepLen     = length / segments;
    const jitterScale = 0.45 + Math.random() * 0.50; // stronger jitter than v1

    let baseAngle, elevAngle;
    switch (arcType) {
      case 'groundstrike':
        baseAngle = Math.random() * Math.PI * 2;
        elevAngle = -(0.2 + Math.random() * 0.65) * Math.PI * 0.5;
        break;
      case 'sideways':
        baseAngle = Math.random() * Math.PI * 2;
        elevAngle = (Math.random() - 0.5) * 0.45;
        break;
      case 'upward':
      default:
        baseAngle = Math.random() * Math.PI * 2;
        elevAngle = (0.15 + Math.random() * 0.75) * Math.PI * 0.5;
        break;
    }

    let current = org.clone();
    for (let i = 0; i < segments; i++) {
      const t  = i / segments;
      const dx = Math.cos(baseAngle) * Math.cos(elevAngle);
      const dy = arcType === 'groundstrike'
        ? Math.sin(elevAngle) * (1 - t * 0.4)
        : Math.sin(elevAngle) * (0.5 + (1 - t) * 0.5);
      const dz = Math.sin(baseAngle) * Math.cos(elevAngle);

      const jitter = stepLen * jitterScale * (0.5 + Math.random() * 0.9);
      current = new THREE.Vector3(
        current.x + dx * stepLen + (Math.random() - 0.5) * jitter,
        current.y + dy * stepLen + (Math.random() - 0.5) * jitter * 0.55,
        current.z + dz * stepLen + (Math.random() - 0.5) * jitter
      );
      points.push(current.clone());
    }
    return points;
  }

  /** Spiral / corkscrew arc path */
  _generateSpiralPoints(length, origin) {
    const segments   = 24 + Math.floor(Math.random() * 12);
    const points     = [origin.clone()];
    const startAngle = Math.random() * Math.PI * 2;
    const totalTwist = (1.0 + Math.random() * 2.0) * Math.PI * 2;
    const radius     = 0.35 + Math.random() * 0.85;
    const jitter     = (length / segments) * 0.3;

    for (let i = 1; i <= segments; i++) {
      const t     = i / segments;
      const angle = startAngle + t * totalTwist;
      const r     = radius * (1 - t * 0.55);
      points.push(new THREE.Vector3(
        origin.x + Math.cos(angle) * r + (Math.random() - 0.5) * jitter,
        origin.y + t * length * (0.45 + Math.random() * 0.3) + (Math.random() - 0.5) * jitter * 0.4,
        origin.z + Math.sin(angle) * r + (Math.random() - 0.5) * jitter
      ));
    }
    return points;
  }

  // ── Cleanup ──────────────────────────────────────────────────────────────────

  _removeArc(arc) {
    this.scene.remove(arc.lineMesh);
    this.scene.remove(arc.glowMesh);
    arc.lineMesh.geometry.dispose();
    arc.lineMesh.material.dispose();
    arc.glowMesh.geometry.dispose();
    arc.glowMesh.material.dispose();
    const idx = this.arcs.indexOf(arc);
    if (idx !== -1) this.arcs.splice(idx, 1);
  }

  // ── Mapping helpers ──────────────────────────────────────────────────────────

  /**
   * MIDI pitch (0-127) → THREE.Color
   * Low  → blue/purple (hue ~0.70)
   * Mid  → cyan        (hue ~0.55)
   * High → yellow/white (hue ~0.13, desaturated)
   */
  _pitchToColor(pitch) {
    const t   = pitch / 127;
    const hue = 0.70 - t * 0.57;
    const sat = t > 0.85 ? 1 - (t - 0.85) * 4 : 1.0;
    const lit = 0.45 + t * 0.35;
    return new THREE.Color().setHSL(hue, Math.max(0.1, sat), lit);
  }

  _velocityToLength(velocity) {
    // velocity 0-127 → arc length 1.5-5.0
    return 1.5 + (velocity / 127) * 3.5;
  }
}
