/**
 * lightning.js — Electric arc / lightning bolt effect
 *
 * Each arc is a procedurally-generated jagged line with:
 *   - pitch  → color (low=blue-purple, high=yellow-white)
 *   - velocity → length, thickness, brightness
 * Arcs fade out over ~800ms. Max 10 simultaneous arcs.
 */

class LightningManager {
  constructor(scene) {
    this.scene = scene;
    this.arcs = [];         // active arcs
    this.maxArcs = 10;
    this.origin = new THREE.Vector3(0, 4.85, 0);
  }

  // ── Public API ──────────────────────────────────────────────────────────────

  /**
   * Trigger a new arc for a note_on event.
   * @param {number} pitch    MIDI pitch 0-127
   * @param {number} velocity MIDI velocity 0-127
   * @returns {string} arc id
   */
  triggerArc(pitch, velocity) {
    // Remove oldest arc if at limit
    if (this.arcs.length >= this.maxArcs) {
      this._removeArc(this.arcs[0]);
    }

    const id = `arc_${pitch}_${Date.now()}`;
    const color = this._pitchToColor(pitch);
    const length = this._velocityToLength(velocity);
    const width = this._velocityToWidth(velocity);
    const brightness = velocity / 127;

    const { lineMesh, glowMesh } = this._createArcMesh(color, length, width, brightness);
    this.scene.add(lineMesh);
    this.scene.add(glowMesh);

    const arc = {
      id,
      pitch,
      velocity,
      lineMesh,
      glowMesh,
      createdAt: Date.now(),
      duration: 600 + velocity * 4,  // 600-1108ms
      active: true
    };

    this.arcs.push(arc);
    return id;
  }

  /**
   * Immediately fade out arc associated with a pitch.
   */
  releaseArc(pitch) {
    const arc = this.arcs.find(a => a.pitch === pitch && a.active);
    if (arc) {
      arc.active = false;
      arc.duration = Math.min(arc.duration, 300); // quick fade
      arc.createdAt = Date.now() - arc.duration * 0.5; // fast-forward fade
    }
  }

  update(time) {
    const now = Date.now();
    const toRemove = [];

    this.arcs.forEach(arc => {
      const elapsed = now - arc.createdAt;
      const t = elapsed / arc.duration; // 0 → 1

      if (t >= 1) {
        toRemove.push(arc);
        return;
      }

      // Fade out opacity
      const fade = 1 - t;
      const flickerFreq = 15 + arc.velocity * 0.3;
      const flicker = arc.active
        ? (0.7 + Math.random() * 0.3)          // live: flicker
        : Math.max(0, fade);                    // released: smooth fade

      if (arc.lineMesh.material) {
        arc.lineMesh.material.opacity = flicker * fade;
      }
      if (arc.glowMesh.material) {
        arc.glowMesh.material.opacity = flicker * fade * 0.45;
      }

      // Animate arc path slightly (shimmer)
      if (arc.active && elapsed % 40 < 16) {
        this._reshapeArc(arc);
      }
    });

    toRemove.forEach(arc => this._removeArc(arc));
  }

  dispose() {
    this.arcs.forEach(arc => this._removeArc(arc));
  }

  // ── Private ─────────────────────────────────────────────────────────────────

  _createArcMesh(color, length, width, brightness) {
    const points = this._generateArcPoints(length);

    // Main arc line
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 1.0,
      linewidth: 1  // Note: WebGL only supports linewidth=1
    });
    const lineMesh = new THREE.Line(geo, mat);

    // Glow copy (slightly thicker via scale, rendered first)
    const glowGeo = new THREE.BufferGeometry().setFromPoints(points);
    const glowMat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.3,
      linewidth: 1
    });
    const glowMesh = new THREE.Line(glowGeo, glowMat);
    glowMesh.scale.set(1.01, 1.0, 1.01);

    return { lineMesh, glowMesh };
  }

  _reshapeArc(arc) {
    const length = this._velocityToLength(arc.velocity);
    const points = this._generateArcPoints(length);

    // Update geometry positions
    const positions = new Float32Array(points.length * 3);
    points.forEach((p, i) => {
      positions[i * 3]     = p.x;
      positions[i * 3 + 1] = p.y;
      positions[i * 3 + 2] = p.z;
    });

    arc.lineMesh.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );
    arc.lineMesh.geometry.attributes.position.needsUpdate = true;

    arc.glowMesh.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions.slice(), 3)
    );
    arc.glowMesh.geometry.attributes.position.needsUpdate = true;
  }

  /**
   * Generate a jagged lightning bolt path from origin.
   */
  _generateArcPoints(length) {
    const segments = 12 + Math.floor(Math.random() * 8);
    const points = [this.origin.clone()];

    // Random direction spread in upper hemisphere
    const baseAngle = Math.random() * Math.PI * 2;
    const elevAngle = (0.1 + Math.random() * 0.7) * Math.PI * 0.5;

    let current = this.origin.clone();
    const stepLen = length / segments;

    for (let i = 0; i < segments; i++) {
      const t = i / segments;
      // Main direction vector
      const dx = Math.cos(baseAngle) * Math.cos(elevAngle);
      const dy = Math.sin(elevAngle) * (0.5 + (1 - t) * 0.5);  // rises then falls
      const dz = Math.sin(baseAngle) * Math.cos(elevAngle);

      // Add jitter
      const jitter = stepLen * (0.3 + Math.random() * 0.6);
      const jx = (Math.random() - 0.5) * jitter;
      const jy = (Math.random() - 0.5) * jitter * 0.5;
      const jz = (Math.random() - 0.5) * jitter;

      current = new THREE.Vector3(
        current.x + dx * stepLen + jx,
        current.y + dy * stepLen + jy,
        current.z + dz * stepLen + jz
      );
      points.push(current.clone());
    }
    return points;
  }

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

  /**
   * Map MIDI pitch (0-127) to THREE.Color
   * Low notes  → blue/purple (hue ~0.65-0.75)
   * Mid notes  → cyan/green  (hue ~0.5-0.6)
   * High notes → yellow/white (hue ~0.1-0.15, high saturation→white)
   */
  _pitchToColor(pitch) {
    const t = pitch / 127; // 0 (low) → 1 (high)

    // Hue: from 0.70 (blue-purple) → 0.55 (cyan) → 0.13 (yellow)
    const hue = 0.70 - t * 0.57;
    // Saturation: full at low-mid, desaturate toward white at very high
    const sat = t > 0.85 ? 1 - (t - 0.85) * 4 : 1.0;
    // Lightness: brighter as pitch increases
    const lit = 0.45 + t * 0.35;

    return new THREE.Color().setHSL(hue, Math.max(0.1, sat), lit);
  }

  _velocityToLength(velocity) {
    // velocity 0-127 → arc length 1.5-5.0
    return 1.5 + (velocity / 127) * 3.5;
  }

  _velocityToWidth(velocity) {
    return 0.5 + (velocity / 127) * 1.5;
  }
}
