/**
 * games/chromatic-balls/catalog-display.js
 * Custom 3D catalog backdrop for Chromatic Balls:
 * Glowing chromatic billiard/golf spheres orbiting a neon pinball bumper ring
 * and bowling pin crown.
 */

export function createCatalogDisplay({ THREE, group }) {
  const center = new THREE.Vector3(0, 3.0, -6.0);

  // Central neon pinball bumper ring
  const ringGeo = new THREE.TorusGeometry(1.7, 0.14, 16, 48);
  const ringMat = new THREE.MeshStandardMaterial({
    color: '#34d399',
    emissive: '#34d399',
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });
  const bumperRing = new THREE.Mesh(ringGeo, ringMat);
  bumperRing.position.copy(center);
  group.add(bumperRing);

  // Chromatic balls orbiting the bumper
  const ballColors = ['#f8fafc', '#38bdf8', '#c084fc', '#f472b6', '#fbbf24', '#34d399'];
  const ballGeo = new THREE.SphereGeometry(0.42, 24, 18);
  const ballMats = [];
  const balls = ballColors.map((hex, i) => {
    const mat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: i === 0 ? 0.35 : 0.6,
      roughness: 0.2,
      metalness: 0.15,
    });
    ballMats.push(mat);
    const mesh = new THREE.Mesh(ballGeo, mat);
    group.add(mesh);
    return {
      mesh,
      phase: (i / ballColors.length) * Math.PI * 2,
      radius: 2.3 + (i % 2) * 0.75,
      speed: 0.55 + i * 0.08,
    };
  });

  // Bowling pin accents
  const pinGeo = new THREE.ConeGeometry(0.22, 0.72, 12);
  const pinMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    emissive: '#fb7185',
    emissiveIntensity: 0.4,
  });
  const pins = [-1.1, 0, 1.1].map((offset) => {
    const mesh = new THREE.Mesh(pinGeo, pinMat);
    mesh.position.set(center.x + offset, center.y + 0.1, center.z);
    group.add(mesh);
    return mesh;
  });

  return {
    update(dt, elapsed) {
      bumperRing.rotation.x = Math.sin(elapsed * 0.5) * 0.35;
      bumperRing.rotation.y += dt * 0.4;
      for (const b of balls) {
        const ang = elapsed * b.speed + b.phase;
        b.mesh.position.set(
          center.x + Math.cos(ang) * b.radius,
          center.y + Math.sin(ang) * b.radius * 0.65,
          center.z + Math.sin(ang * 2) * 0.6
        );
      }
      pins.forEach((p, idx) => {
        p.rotation.z = Math.sin(elapsed * 1.4 + idx) * 0.18;
      });
    },
    dispose() {
      ringGeo.dispose();
      ringMat.dispose();
      ballGeo.dispose();
      ballMats.forEach((m) => m.dispose());
      pinGeo.dispose();
      pinMat.dispose();
    },
  };
}
