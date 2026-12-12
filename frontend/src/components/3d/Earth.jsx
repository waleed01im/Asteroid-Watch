import { useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

import earthColor from '../../assets/earth_color.jpg';
import earthNight from '../../assets/earth_night.jpg';
import earthClouds from '../../assets/earth_clouds.jpg';

export default function Earth() {
  const earthRef = useRef();
  const cloudRef = useRef();
  
  const [colorMap, nightMap, cloudMap] = useTexture([
    earthColor, 
    earthNight, 
    earthClouds
  ]);

  useFrame((state, delta) => {
    if (earthRef.current) earthRef.current.rotation.y += delta * 0.05;
    if (cloudRef.current) cloudRef.current.rotation.y += delta * 0.07; 
  });

  return (
    <group>
      {/* 1. Main Earth */}
      <mesh ref={earthRef}>
        <sphereGeometry args={[2, 64, 64]} />
        <meshStandardMaterial 
          map={colorMap} 
          emissiveMap={nightMap}
          emissive={new THREE.Color("#fff4cc")} 
          emissiveIntensity={1.2} 
          roughness={0.8} 
          metalness={0.1}
        />
      </mesh>

      {/* 2. Clouds Layer  */}
      <mesh ref={cloudRef}>
        <sphereGeometry args={[2.01, 64, 64]} />
        <meshStandardMaterial 
          alphaMap={cloudMap} 
          transparent={true} 
          opacity={0.4} 
          color="#ffffff" 
          depthWrite={false}
        />
      </mesh>

      {/* 3. Atmosphere Glow  */}
      <mesh>
        <sphereGeometry args={[2.05, 64, 64]} />
        <meshBasicMaterial 
          color="#45DCCB" 
          transparent={true} 
          opacity={0.05} 
          side={THREE.BackSide} 
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}