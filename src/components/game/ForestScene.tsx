import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import { ForestEnvironment } from './ForestEnvironment';
import { PlayerController } from './PlayerController';
import { ForestAnimals } from './ForestAnimals';
import { ForestStones } from './ForestStones';
import { ForestAirBridge } from './ForestAirBridge';
import { ForestEarthPath } from './ForestEarthPath';
import { ForestEtherStatues } from './ForestEtherStatues';

export function ForestScene() {
  return (
    <div className="absolute inset-0">
      <Canvas
        shadows
        camera={{ fov: 75, near: 0.1, far: 100 }}
        gl={{ antialias: true }}
        style={{ background: '#050a08' }}
      >
        <Suspense fallback={null}>
          <ForestEnvironment />
          <PlayerController />
          <ForestAnimals />
          <ForestStones />
          <ForestAirBridge />
          <ForestEarthPath />
          <ForestEtherStatues />
        </Suspense>
      </Canvas>
    </div>
  );
}
