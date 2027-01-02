import * as THREE from 'three';

// A tuft is one mesh with lighter tips. Scatter whole tufts in clumps.
function grassGeometry() {
  const points = [], colors = [];
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4;
    const dx = Math.cos(angle), dz = Math.sin(angle);
    const radius = 0.025 * i;
    const x = dx * radius, z = dz * radius;
    const h = 0.39 - i * 0.035;
    points.push(x + dz * 0.04, 0, z - dx * 0.04, x - dz * 0.04, 0, z + dx * 0.04,
      x + dx * 0.13, h, z + dz * 0.13);
    colors.push(0.24, 0.32, 0.21, 0.24, 0.32, 0.21, 1, 1, 0.78);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function plantVillage(scene, terrain, random, addTrunk) {
  const transform = new THREE.Object3D();
  function batch(geometry, count, options = {}) {
    const material = new THREE.MeshStandardMaterial({ roughness: 1, ...options });
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.count = 0;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }
  function place(mesh, x, y, z, sx, sy, sz, tint) {
    transform.position.set(x, y, z);
    transform.rotation.set(0, random() * Math.PI * 2, 0);
    transform.scale.set(sx, sy, sz);
    transform.updateMatrix();
    mesh.setMatrixAt(mesh.count, transform.matrix);
    mesh.setColorAt(mesh.count, tint);
    mesh.count++;
  }

  const grass = batch(grassGeometry(), 24000, { side: THREE.DoubleSide, vertexColors: true });
  const tint = new THREE.Color();
  for (let i = 0; i < 2000; i++) {
    const nearRoad = i < 1000;
    const cx = nearRoad ? (random() < 0.5 ? -1 : 1) * (6 + random() ** 2 * 14) : random() * 178 - 60;
    const cz = 15 - random() * (nearRoad ? 151 : 193);
    for (let j = 0; j < 12; j++) {
      const x = cx + (random() - 0.5) * 4, z = cz + (random() - 0.5) * 4;
      if (Math.abs(x)<22 && Math.abs(z+70)<5) continue;
      if (terrain.isRoad(x, z) || (Math.abs(x) < 29 && z < -139)) continue;
      if (x > 20 && x < 62 && z > -56 && z < -24) continue;
      if (x > -40 && x < -19 && Math.abs(z + 115) < 11) continue;
      const s = 0.45 + random() * 0.85;
      tint.setHSL(0.17 + random() * 0.09, 0.43, 0.38 + 0.21 * random());
      place(grass, x, terrain.heightAt(x, z) - 0.025, z, s, s, s, tint);
    }
  }

  const trees = [[-10, -8], [11, -9], [-18, -6], [20, -3], [-22, -33], [23, -30],
    [12, -55], [-14, -59], [-12, -79], [19, -79], [10, -85], [-11, -87]];
  const branches = batch(new THREE.CylinderGeometry(0.12, 0.24, 1, 7), trees.length * 6);
  const crowns = batch(new THREE.IcosahedronGeometry(1, 1), trees.length * 11, { flatShading: true });
  branches.castShadow = crowns.castShadow = true;
  const leaves = batch(new THREE.OctahedronGeometry(1), trees.length * 160);
  const bark = new THREE.Color(0x49312c);
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  for (const [x, z] of trees) {
    const y = terrain.heightAt(x, z);
    const h = 3.4 + random() * 1.5;
    const hue = random() < 0.6 ? 0.026 : 0.088;
    addTrunk(x, z);
    place(branches, x, y + h / 2, z, 1.5, h, 1.5, bark);
    tint.setHSL(hue, 0.75, 0.47);
    place(crowns, x, y + h + 2, z, 2.3, 1.7, 2, tint);
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4 + x;
      const dx = Math.cos(a) * 2.2, dz = Math.sin(a) * 2.2;
      const rise = 1.3 + random() * 1.6;
      direction.set(dx, rise, dz);
      place(branches, x + dx / 2, y + h - 1.2 + rise / 2, z + dz / 2, 0.8, direction.length(), 0.8, bark);
      transform.quaternion.setFromUnitVectors(up, direction.normalize());
      transform.updateMatrix();
      branches.setMatrixAt(branches.count - 1, transform.matrix);
      for (const k of [0.85, 1.4]) {
        tint.setHSL(hue + random() * 0.035, 0.7, 0.31 + random() * 0.19);
        place(crowns, x + dx * k, y + h + rise - k, z + dz * k, 2.1 / k, 1.25 / k, 1.9 / k, tint);
      }
    }
    for (let j = 0; j < 160; j++) {
      const px = x + (random() - 0.5) * 13, pz = z + (random() - 0.5) * 12;
      tint.setHSL(hue + random() * 0.07, 0.8, 0.35 + random() * 0.2);
      place(leaves, px, terrain.heightAt(px, pz) + 0.012, pz, 0.053, 0.012, 0.11, tint);
    }
  }
}
