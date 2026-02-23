/**
 * tesla-coil.js — 3D Tesla Coil model builder (Three.js geometry assembly)
 * Parts: base cylinder + primary coil + secondary coil (helix) + toroid + top sphere
 */

class TeslaCoilModel {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);

    this._buildCoil();
    this._buildParticles();
    this._buildGround();

    // Expose top position for lightning origin
    this.topPosition = new THREE.Vector3(0, 4.8, 0);
  }

  _buildCoil() {
    const matMetal = new THREE.MeshStandardMaterial({
      color: 0x8899bb,
      metalness: 0.85,
      roughness: 0.25,
      envMapIntensity: 0.8
    });

    const matCopper = new THREE.MeshStandardMaterial({
      color: 0xcc7722,
      metalness: 0.9,
      roughness: 0.2
    });

    const matGlass = new THREE.MeshStandardMaterial({
      color: 0x334455,
      metalness: 0.1,
      roughness: 0.05,
      transparent: true,
      opacity: 0.35
    });

    // ── Base platform ──────────────────────────────────────────────────────────
    const basePlatform = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.8, 0.2, 32),
      matMetal
    );
    basePlatform.position.y = -0.1;
    basePlatform.receiveShadow = true;
    this.group.add(basePlatform);

    // ── Primary enclosure (outer cylinder) ────────────────────────────────────
    const outerShell = new THREE.Mesh(
      new THREE.CylinderGeometry(1.2, 1.4, 0.6, 32),
      matMetal
    );
    outerShell.position.y = 0.4;
    outerShell.castShadow = true;
    this.group.add(outerShell);

    // ── Primary coil (flat spiral represented as torus segments) ───────────────
    const primaryGroup = new THREE.Group();
    primaryGroup.position.y = 0.5;
    const primaryTurns = 5;
    for (let i = 0; i < primaryTurns; i++) {
      const r = 0.7 + i * 0.08;
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.018, 8, 64),
        matCopper
      );
      torus.rotation.x = Math.PI / 2;
      torus.position.y = i * 0.06;
      primaryGroup.add(torus);
    }
    this.group.add(primaryGroup);

    // ── Secondary coil tube (tall cylinder) ───────────────────────────────────
    const secTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.40, 4.0, 32),
      matGlass
    );
    secTube.position.y = 2.3;
    secTube.castShadow = true;
    this.group.add(secTube);

    // ── Secondary coil windings (helix) ───────────────────────────────────────
    this._buildHelix(matCopper, 0.41, 1.0, 5.0, 200, 0.008);

    // ── Top electrode / toroid ────────────────────────────────────────────────
    const toroid = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.18, 16, 64),
      new THREE.MeshStandardMaterial({
        color: 0xccddff,
        metalness: 0.95,
        roughness: 0.05,
        emissive: 0x112233,
        emissiveIntensity: 0.3
      })
    );
    toroid.rotation.x = Math.PI / 2;
    toroid.position.y = 4.5;
    this.group.add(toroid);

    // ── Top sphere (discharge terminal) ───────────────────────────────────────
    this.topSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 32, 32),
      new THREE.MeshStandardMaterial({
        color: 0xeef4ff,
        metalness: 0.99,
        roughness: 0.02,
        emissive: 0x2244aa,
        emissiveIntensity: 0.2
      })
    );
    this.topSphere.position.y = 4.85;
    this.topSphere.castShadow = true;
    this.group.add(this.topSphere);

    // ── Support rods ──────────────────────────────────────────────────────────
    const rodMat = new THREE.MeshStandardMaterial({ color: 0x445566, metalness: 0.7, roughness: 0.4 });
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 4.0, 8), rodMat);
      rod.position.set(Math.cos(angle) * 0.6, 2.3, Math.sin(angle) * 0.6);
      this.group.add(rod);
    }
  }

  _buildHelix(material, radius, yStart, yEnd, turns, tubeRadius) {
    const points = [];
    const totalAngle = turns * Math.PI * 2;
    const segments = turns * 32;

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const angle = t * totalAngle;
      const y = yStart + t * (yEnd - yStart);
      points.push(new THREE.Vector3(
        Math.cos(angle) * radius,
        y,
        Math.sin(angle) * radius
      ));
    }

    const curve = new THREE.CatmullRomCurve3(points);
    const tubeGeo = new THREE.TubeGeometry(curve, segments, tubeRadius, 6, false);
    const helix = new THREE.Mesh(tubeGeo, material);
    this.group.add(helix);
  }

  _buildGround() {
    // Reflective floor plane
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x050d1a,
      metalness: 0.3,
      roughness: 0.8,
    });
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(12, 64),
      floorMat
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Concentric ring decorations
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x001a33,
      side: THREE.FrontSide
    });
    for (let r = 2; r <= 10; r += 2) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.02, r + 0.02, 64),
        ringMat
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.19;
      this.scene.add(ring);
    }
  }

  _buildParticles() {
    const count = 800;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const r = 4 + Math.random() * 8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      positions[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      // Blue/purple tones
      colors[i * 3]     = 0.1 + Math.random() * 0.3;  // R
      colors[i * 3 + 1] = 0.2 + Math.random() * 0.4;  // G
      colors[i * 3 + 2] = 0.5 + Math.random() * 0.5;  // B
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.particles = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.06,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      sizeAttenuation: true
    }));
    this.scene.add(this.particles);
  }

  update(time) {
    // Slowly rotate particle field
    if (this.particles) {
      this.particles.rotation.y = time * 0.05;
    }
    // Pulse the top sphere emission when active
    if (this.topSphere) {
      const pulse = 0.15 + Math.sin(time * 6) * 0.05;
      this.topSphere.material.emissiveIntensity = pulse;
    }
  }

  dispose() {
    this.group.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
    this.scene.remove(this.group);
    if (this.particles) {
      this.particles.geometry.dispose();
      this.particles.material.dispose();
      this.scene.remove(this.particles);
    }
  }
}
