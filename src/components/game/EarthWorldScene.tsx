import { useRef, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { Suspense } from 'react';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import { useGameStore } from '@/store/gameStore';
import { PlayerController } from './PlayerController';

// Earth world: Manimekalai-inspired compassionate landscape
// Player follows environmental clues (footprints, lamps, roots) to find earth statue
// Statue is at position [0, 0, -28] — the player must read the land

function EarthEnvironment() {
  return (
    <>
      <ambientLight intensity={0.2} color="#3a2510" />
      <directionalLight position={[30, 40, 20]} intensity={0.4} color="#c8a060" castShadow />
      <pointLight position={[0, 10, -15]} color="#cc8844" intensity={1.5} distance={50} />
      <fog attach="fog" args={[new THREE.Color('#0e0a06'), 8, 65]} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#0e0a06" roughness={0.98} />
      </mesh>

      <EarthyTerrain />
      <FootprintTrail />
      <AncientLamps />
      <CommunityArea />
      <RootNetwork />
      <EarthStatue />
    </>
  );
}

// Elevated rocky outcrops, broken pathways
function EarthyTerrain() {
  const items = useMemo(() => {
    const arr: { x: number; z: number; h: number; r: number }[] = [];
    for (let i = 0; i < 50; i++) {
      const x = (Math.random() - 0.5) * 60;
      const z = -5 + Math.random() * 45;
      if (Math.abs(x) < 3 && z < -10) continue; // keep path clear
      arr.push({ x, z, h: 0.2 + Math.random() * 1.5, r: 0.5 + Math.random() * 1.2 });
    }
    return arr;
  }, []);

  return (
    <group>
      {items.map((r, i) => (
        <mesh key={i} position={[r.x, r.h / 2 - 0.5, r.z]}>
          <dodecahedronGeometry args={[r.r, 0]} />
          <meshStandardMaterial color={`hsl(30, ${12 + Math.random() * 10}%, ${8 + Math.random() * 6}%)`} roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

// Glowing footprints leading north (negative Z) to the statue
function FootprintTrail() {
  const positions: [number, number, number][] = [
    [0.4, -0.48, 4], [-0.4, -0.48, 2], [0.4, -0.48, 0], [-0.4, -0.48, -2],
    [0.4, -0.48, -5], [-0.4, -0.48, -7], [0.4, -0.48, -10], [-0.4, -0.48, -12],
    [0.4, -0.48, -15], [-0.4, -0.48, -17], [0.4, -0.48, -20], [-0.4, -0.48, -23],
  ];

  return (
    <group>
      {positions.map((pos, i) => (
        <FootprintGlow key={i} position={pos} delay={i * 0.4} />
      ))}
    </group>
  );
}

function FootprintGlow({ position, delay }: { position: [number, number, number]; delay: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (ref.current) {
      const t = state.clock.elapsedTime + delay;
      (ref.current.material as THREE.MeshBasicMaterial).opacity = 0.15 + Math.sin(t * 1.2) * 0.1;
    }
  });

  return (
    <mesh ref={ref} position={position} rotation={[-Math.PI / 2, 0, 0]} scale={[0.65, 1.25, 1]}>
      <circleGeometry args={[0.18, 16]} />
      <meshBasicMaterial color="#cc8844" transparent opacity={0.2} />
    </mesh>
  );
}

// Oil lamps lining the path — warm, grounded Tamil aesthetic
function AncientLamps() {
  const lampPositions: [number, number, number][] = [
    [-2, 0, 2], [2, 0, -2], [-2, 0, -6], [2, 0, -10],
    [-2, 0, -14], [2, 0, -18], [-2, 0, -22], [2, 0, -25],
  ];

  return (
    <group>
      {lampPositions.map((pos, i) => (
        <OilLamp key={i} position={pos} index={i} />
      ))}
    </group>
  );
}

function OilLamp({ position, index }: { position: [number, number, number]; index: number }) {
  const ref = useRef<THREE.PointLight>(null);
  useFrame((state) => {
    if (ref.current) {
      const t = state.clock.elapsedTime + index * 0.7;
      ref.current.intensity = 1.5 + Math.sin(t * 2.5) * 0.5;
    }
  });

  return (
    <group position={position}>
      {/* Lamp base */}
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.15, 0.2, 0.3, 6]} />
        <meshStandardMaterial color="#3a2510" roughness={0.7} metalness={0.3} />
      </mesh>
      {/* Flame */}
      <mesh position={[0, 0.4, 0]}>
        <sphereGeometry args={[0.06, 6, 6]} />
        <meshBasicMaterial color="#ffaa22" />
      </mesh>
      <pointLight ref={ref} position={[0, 0.5, 0]} color="#ff8833" intensity={2} distance={8} />
    </group>
  );
}

// Community area with simple structure — Manimekalai compassion theme
function CommunityArea() {
  return (
    <group position={[0, 0, -15]}>
      {/* Well */}
      <mesh position={[4, 0.5, 2]}>
        <cylinderGeometry args={[0.8, 0.8, 1, 8]} />
        <meshStandardMaterial color="#2a1a0a" roughness={0.7} />
      </mesh>
      <mesh position={[4, 1.1, 2]}>
        <torusGeometry args={[0.8, 0.08, 8, 12]} />
        <meshStandardMaterial color="#3a2510" roughness={0.6} />
      </mesh>

      {/* Shrine */}
      <mesh position={[-5, 1, 0]}>
        <boxGeometry args={[2, 2, 1.5]} />
        <meshStandardMaterial color="#1a1208" roughness={0.8} />
      </mesh>
      <mesh position={[-5, 2.2, 0]}>
        <coneGeometry args={[1, 1.5, 4]} />
        <meshStandardMaterial color="#251810" roughness={0.7} />
      </mesh>
      <pointLight position={[-5, 1.5, 0.8]} color="#ff8822" intensity={1.5} distance={10} />

      {/* Board */}
      <group position={[0, 2.5, -5]}>
        <mesh>
          <boxGeometry args={[5, 2.5, 0.2]} />
          <meshStandardMaterial color="#1a1208" roughness={0.6} metalness={0.1} />
        </mesh>
        <pointLight position={[0, 0, 0.5]} color="#cc8833" intensity={1.5} distance={8} />
        <Text position={[0, 0.3, 0.15]} fontSize={0.7} color="#cc8833" anchorX="center" anchorY="middle">
          மணிமேகலை
        </Text>
        <Text position={[0, -0.6, 0.15]} fontSize={0.22} color="#996622" anchorX="center" anchorY="middle">
          Manimekalai — The Compassionate Path
        </Text>
      </group>
    </group>
  );
}

// Ancient roots breaking through soil — environmental storytelling
function RootNetwork() {
  const roots = useMemo(() => Array.from({ length: 20 }, (_, i) => ({
    x: (Math.random() - 0.5) * 25,
    z: -5 + Math.random() * 35,
    rot: Math.random() * Math.PI * 2,
    len: 1 + Math.random() * 2.5,
    thick: 0.04 + Math.random() * 0.08,
  })), []);

  return (
    <group>
      {roots.map((r, i) => (
        <mesh key={i} position={[r.x, -0.4, r.z]} rotation={[0, r.rot, 0.3]}>
          <cylinderGeometry args={[r.thick, r.thick * 1.5, r.len, 5]} />
          <meshStandardMaterial color="#2a1808" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

// Earth Statue
function EarthStatue() {
  const ref = useRef<THREE.Group>(null);
  const { findStatue, playerPosition, gamePhase } = useGameStore();
  const triggered = useRef(false);
  const statuePos: [number, number, number] = [0, 0, -28];

  useFrame((state) => {
    if (gamePhase !== 'exploring_earth') return;
    const dist = Math.sqrt(
      (playerPosition.x - statuePos[0]) ** 2 + (playerPosition.z - statuePos[2]) ** 2
    );
    if (dist < 6 && !triggered.current) {
      triggered.current = true;
      findStatue('earth');
    }
    if (ref.current) {
      ref.current.position.y = 0 + Math.sin(state.clock.elapsedTime * 0.6) * 0.08;
    }
  });

  return (
    <group position={statuePos} ref={ref}>
      <mesh position={[0, 1, 0]}>
        <cylinderGeometry args={[1.2, 1.5, 2, 8]} />
        <meshStandardMaterial color="#1a0e05" roughness={0.6} metalness={0.2} />
      </mesh>
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[0.6, 0.8, 2.5, 8]} />
        <meshStandardMaterial color="#8B6914" emissive="#5a4010" emissiveIntensity={1.2} roughness={0.3} metalness={0.4} />
      </mesh>
      <mesh position={[0, 4.8, 0]}>
        <sphereGeometry args={[0.5, 32, 32]} />
        <meshStandardMaterial color="#aa8830" emissive="#7a6010" emissiveIntensity={2} roughness={0.15} metalness={0.7} transparent opacity={0.9} />
      </mesh>
      <pointLight position={[0, 4.8, 0]} color="#cc9922" intensity={8} distance={22} />
      <Text position={[0, 6.5, 0]} fontSize={0.4} color="#8B6914" anchorX="center" anchorY="middle">
        Earth Statue
      </Text>
    </group>
  );
}

export function EarthWorldScene() {
  const { gamePhase, statueOrder, currentStatueIndex } = useGameStore();
  const currentElement = statueOrder[currentStatueIndex];
  const isActive =
    gamePhase === 'exploring_earth' ||
    ((gamePhase === 'statue' || gamePhase === 'questions' || gamePhase === 'clue-reveal') && currentElement === 'earth');

  if (!isActive) return null;

  return (
    <div className="absolute inset-0">
      <Canvas
        shadows
        camera={{ fov: 75, near: 0.1, far: 100 }}
        gl={{ antialias: true }}
        style={{ background: '#0e0a06' }}
      >
        <Suspense fallback={null}>
          <EarthEnvironment />
          <PlayerController />
        </Suspense>
      </Canvas>
    </div>
  );
}

