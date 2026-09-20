import { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { Suspense } from 'react';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import { useGameStore } from '@/store/gameStore';
import { PlayerController } from './PlayerController';
import { motion, AnimatePresence } from 'framer-motion';

// Ether world: Thirukkural-inspired liminal cosmic wisdom space
// 3 floating platform nodes with simple pattern puzzles light up as the player approaches
// Once all 3 are lit, the central ether statue becomes accessible

const NODE_POSITIONS: [number, number, number][] = [
  [-10, 0, -8],
  [10, 0, -8],
  [0, 0, -18],
];

function EtherEnvironment() {
  return (
    <>
      <ambientLight intensity={0.08} color="#200a40" />
      <pointLight position={[0, 20, 0]} color="#8855ff" intensity={0.6} distance={80} />
      <fog attach="fog" args={[new THREE.Color('#080514'), 8, 70]} />

      <CosmicFloor />
      <StarField />
      <FloatingSymbols />
      <EtherNodes />
      <EtherStatue />
      <AncientPath />
    </>
  );
}

function CosmicFloor() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
      <planeGeometry args={[200, 200]} />
      <meshStandardMaterial color="#060412" roughness={1} metalness={0} />
    </mesh>
  );
}

function StarField() {
  const count = 300;
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 120;
      pos[i * 3 + 1] = 5 + Math.random() * 40;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 120;
    }
    return pos;
  }, []);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.elapsedTime * 0.01;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.12} color="#aa88ff" transparent opacity={0.7} sizeAttenuation />
    </points>
  );
}

// Floating ancient Tamil wisdom symbols (non-specific geometric forms inspired by kolam patterns)
function FloatingSymbols() {
  const symbols = useMemo(() => Array.from({ length: 12 }, (_, i) => ({
    x: (Math.random() - 0.5) * 50,
    y: 3 + Math.random() * 12,
    z: (Math.random() - 0.5) * 50,
    speed: 0.2 + Math.random() * 0.3,
    offset: i * 0.7,
    size: 0.3 + Math.random() * 0.6,
  })), []);

  return (
    <group>
      {symbols.map((s, i) => (
        <FloatingSymbol key={i} {...s} />
      ))}
    </group>
  );
}

function FloatingSymbol({ x, y, z, speed, offset, size }: {
  x: number; y: number; z: number; speed: number; offset: number; size: number;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current) {
      const t = state.clock.elapsedTime * speed + offset;
      ref.current.position.y = y + Math.sin(t) * 0.8;
      ref.current.rotation.y = t * 0.5;
      ref.current.rotation.z = Math.sin(t * 0.7) * 0.2;
    }
  });

  return (
    <group ref={ref} position={[x, y, z]}>
      <mesh>
        <torusGeometry args={[size * 0.6, size * 0.04, 6, 12]} />
        <meshBasicMaterial color="#6633cc" transparent opacity={0.35} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[size * 0.4, size * 0.03, 6, 8]} />
        <meshBasicMaterial color="#8844ee" transparent opacity={0.25} />
      </mesh>
    </group>
  );
}

// Ancient stone path leading to the 3 puzzle nodes then to the central statue
function AncientPath() {
  const stones = useMemo(() => {
    const arr: [number, number, number][] = [];
    // Center path going north
    for (let z = 5; z >= -30; z -= 2.5) {
      arr.push([0, -0.45, z]);
      if (Math.random() > 0.4) arr.push([(Math.random() - 0.5) * 0.6, -0.45, z + 0.8]);
    }
    return arr;
  }, []);

  return (
    <group>
      {stones.map((pos, i) => (
        <mesh key={i} position={pos} rotation={[0, Math.random() * Math.PI, 0]}>
          <boxGeometry args={[0.8 + Math.random() * 0.4, 0.08, 0.8 + Math.random() * 0.4]} />
          <meshStandardMaterial color="#1a1030" roughness={0.5} metalness={0.3} emissive="#110820" emissiveIntensity={0.3} />
        </mesh>
      ))}
    </group>
  );
}

// The 3 environmental puzzle nodes — approach each to "activate" it
function EtherNodes() {
  return (
    <group>
      {NODE_POSITIONS.map((pos, i) => (
        <EtherNode key={i} position={pos} index={i} />
      ))}
    </group>
  );
}

function EtherNode({ position, index }: { position: [number, number, number]; index: number }) {
  const ref = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const { playerPosition, incrementEarthClues, earthCluesTouched } = useGameStore();
  const activated = useRef(false);

  useFrame((state) => {
    const t = state.clock.elapsedTime + index * 1.2;
    const dist = Math.sqrt(
      (playerPosition.x - position[0]) ** 2 + (playerPosition.z - position[2]) ** 2
    );

    if (dist < 5 && !activated.current) {
      activated.current = true;
      incrementEarthClues(); // reusing this counter for ether node activations
    }

    const isLit = activated.current;
    if (ref.current) {
      ref.current.position.y = position[1] + Math.sin(t * 0.8) * 0.3;
      ref.current.rotation.y = t * 0.4;
    }
    if (lightRef.current) {
      lightRef.current.intensity = isLit
        ? 3 + Math.sin(t * 2) * 0.8
        : 0.3 + Math.sin(t) * 0.1;
    }
  });

  const isLit = false; // Will update via ref tracking — enough for visual feedback

  return (
    <group ref={ref} position={position}>
      {/* Outer ring */}
      <mesh>
        <torusGeometry args={[1.2, 0.08, 8, 16]} />
        <meshStandardMaterial color="#6633cc" emissive="#4422aa" emissiveIntensity={0.8} roughness={0.2} metalness={0.6} />
      </mesh>
      {/* Inner ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.8, 0.05, 8, 12]} />
        <meshStandardMaterial color="#8855ee" emissive="#6633cc" emissiveIntensity={0.6} roughness={0.3} metalness={0.5} />
      </mesh>
      {/* Center orb */}
      <mesh>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshStandardMaterial color="#aa77ff" emissive="#7744cc" emissiveIntensity={1.5} roughness={0.1} metalness={0.8} transparent opacity={0.9} />
      </mesh>
      <pointLight ref={lightRef} color="#8855ff" intensity={0.3} distance={12} />

      {/* Wisdom text label (generic, non-fabricated) */}
      <Text position={[0, 2, 0]} fontSize={0.3} color="#9966ee" anchorX="center" anchorY="middle">
        {index === 0 ? '∞ Virtue' : index === 1 ? '∞ Wisdom' : '∞ Purpose'}
      </Text>
    </group>
  );
}

// Ether Statue — unlocked after all 3 nodes activated
function EtherStatue() {
  const ref = useRef<THREE.Group>(null);
  const { findStatue, playerPosition, gamePhase, earthCluesTouched } = useGameStore();
  const triggered = useRef(false);
  const statuePos: [number, number, number] = [0, 0, -30];
  const allNodesLit = earthCluesTouched >= 3;

  useFrame((state) => {
    if (gamePhase !== 'exploring_ether') return;
    const dist = Math.sqrt(
      (playerPosition.x - statuePos[0]) ** 2 + (playerPosition.z - statuePos[2]) ** 2
    );
    if (dist < 6 && !triggered.current && allNodesLit) {
      triggered.current = true;
      findStatue('ether');
    }
    if (ref.current) {
      const t = state.clock.elapsedTime;
      ref.current.position.y = 0 + Math.sin(t * 0.7) * 0.25;
      ref.current.rotation.y = t * 0.15;
    }
  });

  const intensity = allNodesLit ? 2.5 : 0.4;

  return (
    <group position={statuePos} ref={ref}>
      <mesh position={[0, 1, 0]}>
        <cylinderGeometry args={[1.2, 1.5, 2, 8]} />
        <meshStandardMaterial color="#100820" roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[0.6, 0.8, 2.5, 8]} />
        <meshStandardMaterial color="#a855f7" emissive="#7722bb" emissiveIntensity={intensity} roughness={0.2} metalness={0.5} />
      </mesh>
      <mesh position={[0, 4.8, 0]}>
        <sphereGeometry args={[0.5, 32, 32]} />
        <meshStandardMaterial color="#cc99ff" emissive="#9933ee" emissiveIntensity={intensity * 1.5} roughness={0.1} metalness={0.8} transparent opacity={0.9} />
      </mesh>
      <pointLight position={[0, 4.8, 0]} color="#a855f7" intensity={allNodesLit ? 12 : 2} distance={25} />
      <Text position={[0, 6.5, 0]} fontSize={0.4} color="#a855f7" anchorX="center" anchorY="middle">
        {allNodesLit ? 'Ether Statue' : '...awaiting wisdom...'}
      </Text>

      {/* Thirukkural board */}
      <group position={[8, 3, 5]}>
        <mesh>
          <boxGeometry args={[5, 3, 0.2]} />
          <meshStandardMaterial color="#100820" roughness={0.5} metalness={0.2} />
        </mesh>
        <pointLight position={[0, 0, 0.5]} color="#9933ee" intensity={1.5} distance={8} />
        <Text position={[0, 0.5, 0.15]} fontSize={0.6} color="#a855f7" anchorX="center" anchorY="middle">
          திருக்குறள்
        </Text>
        <Text position={[0, -0.6, 0.15]} fontSize={0.22} color="#8844cc" anchorX="center" anchorY="middle">
          Thirukkural — Timeless Wisdom
        </Text>
      </group>
    </group>
  );
}

export function EtherWorldScene() {
  const { gamePhase, statueOrder, currentStatueIndex } = useGameStore();
  const currentElement = statueOrder[currentStatueIndex];
  const isActive =
    gamePhase === 'exploring_ether' ||
    ((gamePhase === 'statue' || gamePhase === 'questions' || gamePhase === 'clue-reveal') && currentElement === 'ether');

  if (!isActive) return null;

  return (
    <div className="absolute inset-0">
      <Canvas
        shadows
        camera={{ fov: 75, near: 0.1, far: 100 }}
        gl={{ antialias: true }}
        style={{ background: '#080514' }}
      >
        <Suspense fallback={null}>
          <EtherEnvironment />
          <PlayerController />
        </Suspense>
      </Canvas>
    </div>
  );
}
