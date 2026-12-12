import { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

import moonTex from '../../assets/moon_texture.jpg'; 

export default function Asteroids({ items }) {
  const meshRef = useRef();
  const dummy = useRef(new THREE.Object3D()); 
  
  const rockTexture = useTexture(moonTex);
  
  const geometry = useMemo(() => {

    const geo = new THREE.IcosahedronGeometry(1, 3); 
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const noise = 
        Math.sin(v.x * 3) * 0.15 + 
        Math.cos(v.y * 4) * 0.15 + 
        Math.sin(v.z * 5) * 0.15;
      
      v.multiplyScalar(1 + noise); 
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const [asteroidsData, setAsteroidsData] = useState([]);

  useEffect(() => {
    if (items.length > 0 && asteroidsData.length !== items.length) {
      const newData = Array.from({ length: items.length }).map(() => ({
        radius: 2.5 + Math.random() * 1.5, 
        speed: (Math.random() * 0.3 + 0.1) * 0.15,
        angle: Math.random() * Math.PI * 2,
        yOffset: (Math.random() - 0.5) * 2.5,
        rotationSpeed: Math.random() * 0.01,
        
        scale: 0.03 + Math.random() * 0.15, 
        
        scaleX: 0.8 + Math.random() * 0.5, 
        scaleY: 0.8 + Math.random() * 0.6, 
        scaleZ: 0.8 + Math.random() * 0.4, 
      }));
      setAsteroidsData(newData);
    }
  }, [items.length, asteroidsData.length]);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    
    asteroidsData.forEach((data, i) => {
      data.angle += data.speed * delta;
      
      const x = Math.cos(data.angle) * data.radius;
      const z = Math.sin(data.angle) * data.radius;
      
      dummy.current.position.set(x, data.yOffset, z);
      
      dummy.current.scale.set(
        data.scale * data.scaleX,
        data.scale * data.scaleY,
        data.scale * data.scaleZ
      ); 
      
      dummy.current.rotation.x += data.rotationSpeed;
      dummy.current.rotation.y += data.rotationSpeed;
      
      dummy.current.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.current.matrix);
    });
    
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  if (!items || items.length === 0 || asteroidsData.length === 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[null, null, items.length]} geometry={geometry}>
      <meshStandardMaterial 
        map={rockTexture}      
        bumpMap={rockTexture}     
        bumpScale={0.04}          
        roughness={1}             
        metalness={0}            
        color="#bbbbbb"           
        flatShading={true}        
      />
    </instancedMesh>
  );
}