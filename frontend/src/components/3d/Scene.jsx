import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import { Suspense } from 'react';
import Earth from './Earth';
import Asteroids from './Asteroids';

export default function Scene({ items }) {
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0 }}>
      <Canvas camera={{ position: [0, 0, 9], fov: 45 }} dpr={[1, 2]}>
        
        <ambientLight intensity={0.1} /> 
        <directionalLight position={[5, 3, 5]} intensity={2.5} color="#ffffff" />
        
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={0.5} />
        
        <Suspense fallback={null}>
          <Earth />
          <Asteroids items={items} />
        </Suspense>
        
        <OrbitControls enablePan={false} enableZoom={true} minDistance={3} maxDistance={10} autoRotate autoRotateSpeed={0.4} />
      </Canvas>
    </div>
  );
}