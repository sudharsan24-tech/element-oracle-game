import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '@/store/gameStore';

export function ForestStones() {
  const { currentStatueIndex, statueOrder, gamePhase, nearStones } = useGameStore();
  const currentElement = statueOrder[currentStatueIndex];
  const showStones = currentElement === 'fire' && gamePhase === 'exploring';
  const glowRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    if (glowRef.current) {
      glowRef.current.intensity = 1.5 + Math.sin(state.clock.elapsedTime * 2) * 0.5;
    }
  });

  if (!showStones) return null;

  return (
    <group position={[0, 0, 18]}>
      {/* Two large stones on the ground */}
      <mesh position={[-0.6, 0.3, 0]} rotation={[0.1, 0.3, 0]} castShadow>
        <dodecahedronGeometry args={[0.6, 0]} />
        <meshStandardMaterial color="#3a3025" roughness={0.7} metalness={0.1} />
      </mesh>
      <mesh position={[0.6, 0.25, 0.2]} rotation={[-0.1, -0.2, 0.1]} castShadow>
        <dodecahedronGeometry args={[0.55, 0]} />
        <meshStandardMaterial color="#352a20" roughness={0.7} metalness={0.1} />
      </mesh>

      {/* Subtle glow when near */}
      {nearStones && (
        <>
          <pointLight ref={glowRef} position={[0, 1, 0]} color="#ff8833" intensity={2} distance={8} />
          <Text
            position={[0, 2.2, 0]}
            fontSize={0.3}
            color="#ffaa55"
            anchorX="center"
            anchorY="middle"
          >
            Press E to pick up stones
          </Text>
        </>
      )}

      {/* Small scattered pebbles around */}
      {[[-1.5, 0.1, -0.5], [1.2, 0.1, -0.8], [-0.3, 0.08, 0.9], [1.8, 0.1, 0.3]].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]} rotation={[Math.random(), Math.random(), 0]}>
          <dodecahedronGeometry args={[0.15, 0]} />
          <meshStandardMaterial color="#2e2518" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}
