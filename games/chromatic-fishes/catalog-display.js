/**
 * Custom 3D catalog background decoration for Cognotik Games hub.
 * Renders a small school of iridescent swimming fishes in Three.js.
 */
export function createCatalogDisplay(ctx) {
  const { THREE, group } = ctx;
  const school = [];

  const bodyGeom = new THREE.SphereGeometry(0.45, 20, 14);
  bodyGeom.scale(1.55, 0.72, 0.36);

  const tailGeom = new THREE.ConeGeometry(0.42, 0.65, 4);
  tailGeom.rotateZ(-Math.PI / 2);

  const colors = [0x4ef2ff, 0xff7b6b, 0x8f7bff, 0x52f29c, 0xffcf5c];

  for (let i = 0; i < 5; i++) {
    const fish = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: colors[i % colors.length],
      roughness: 0.22,
      metalness: 0.65,
    });
    const body = new THREE.Mesh(bodyGeom, mat);
    const tail = new THREE.Mesh(tailGeom, mat);
    tail.position.x = -0.68;
    fish.add(body, tail);

    const angle = (i / 5) * Math.PI * 2;
    fish.position.set(Math.cos(angle) * 2.1, (i - 2) * 0.45, Math.sin(angle) * 1.4);
    group.add(fish);
    school.push({
      fish,
      tail,
      angle,
      speed: 0.45 + i * 0.08,
      radius: 1.8 + (i % 2) * 0.6,
      yBase: (i - 2) * 0.42,
    });
  }

  return {
    update(dt, elapsed) {
      for (const s of school) {
        const a = s.angle + elapsed * s.speed;
        const x = Math.cos(a) * s.radius;
        const z = Math.sin(a) * s.radius * 0.7;
        const y = s.yBase + Math.sin(elapsed * 1.4 + s.angle) * 0.18;
        s.fish.position.set(x, y, z);
        s.fish.rotation.y = -a - Math.PI / 2;
        s.tail.rotation.y = Math.sin(elapsed * 7 + s.angle) * 0.35;
      }
    },
    dispose() {
      bodyGeom.dispose();
      tailGeom.dispose();
    },
  };
}
