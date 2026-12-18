import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

import moonTex from '../../assets/moon_texture.jpg';

// Pehle yeh useEffect + setState mein banta tha, ab sirf ek baar yahan banta hai
const ORBITS = Array.from({ length: 1000 }, () => ({
  // 1. DISTANCE: Earth se door (3.5 se 6.5)
  radius: 5.5 + Math.random() * 7.0,
  // 2. SPEED: Slow orbit
  speed: (Math.random() * 0.1 + 0.05) * 0.01,
  angle: Math.random() * Math.PI * 2,
  // 3. COVERAGE: Y-axis par faila hua
  yOffset: (Math.random() - 0.5) * 10,
  rotationSpeed: Math.random() * 0.01,
  // 4. SIZE: chhota (0.05 se 0.12)
  scale: 0.07 + Math.random() * 0.09,
  scaleX: 0.8 + Math.random() * 0.4,
  scaleY: 0.8 + Math.random() * 0.4,
  scaleZ: 0.8 + Math.random() * 0.4,
}));

export default function Asteroids({ items }) {
  const meshRef = useRef();
  const dummy = useRef(new THREE.Object3D());

  const rockTexture = useTexture(moonTex);

  const geometry = useMemo(() => {
    // Jagged rock shape
    const geo = new THREE.IcosahedronGeometry(1, 3);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const noise = Math.sin(v.x * 3) * 0.15 + Math.cos(v.y * 4) * 0.15 + Math.sin(v.z * 5) * 0.15;
      v.multiplyScalar(1 + noise);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    ORBITS.slice(0, items.length).forEach((data, i) => {
      // Angle update (Slow movement)
      data.angle += data.speed * delta;

      const x = Math.cos(data.angle) * data.radius;
      const z = Math.sin(data.angle) * data.radius;

      dummy.current.position.set(x, data.yOffset, z);

      dummy.current.scale.set(
        data.scale * data.scaleX,
        data.scale * data.scaleY,
        data.scale * data.scaleZ
      );

      // Khud ki rotation (dheemi)
      dummy.current.rotation.x += data.rotationSpeed * delta;
      dummy.current.rotation.y += data.rotationSpeed * delta;

      dummy.current.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.current.matrix);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  if (!items || items.length === 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[null, null, items.length]} geometry={geometry}>
      <meshStandardMaterial
        map={rockTexture}
        bumpMap={rockTexture}
        bumpScale={0.08}
        roughness={1}
        metalness={0}
        color="#cccccc"
        flatShading={true}
      />
    </instancedMesh>
  );
}