import { useRef, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { Suspense } from 'react';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import { useGameStore } from '@/store/gameStore';
import { PlayerController } from './PlayerController';

// Air world: open hilltop landscape with wind-visible environmental cues
// The air statue is at the far end, the player follows wind visual cues to reach it

function AirEnvironment() {
  return (
    <>
      <ambientLight intensity={0.4} color="#88aabb" />
      <directionalLight position={[20, 60, 30]} intensity={0.8} color="#c8e0f0" castShadow />
      <pointLight position={[0, 30, -25]} color="#aaddff" intensity={1} distance={60} />
      <fog attach="fog" args={[new THREE.Color('#1a2535'), 10, 80]} />

      {/* Sky-like gradient ground (hilltop) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#0e1a22" roughness={0.9} />
      </mesh>

      <HillTerrain />
      <WindLeaves />
      <WindBanners />
      <TempleSpires />
      <AirStatue />
      <FloatingClouds />
    </>
  );
}

function HillTerrain() {
  // Elevated terrain feel - rocky outcrops and grassy patches
  const rocks = useMemo(() => Array.from({ length: 30 }, (_, i) => ({
    x: (Math.random() - 0.5) * 60,
    z: -5 + Math.random() * 50,
    h: 0.3 + Math.random() * 1.2,
    r: 0.4 + Math.random() * 1.0,
  })), []);

  return (
    <group>
      {rocks.map((r, i) => (
        <mesh key={i} position={[r.x, r.h / 2 - 0.5, r.z]}>
          <dodecahedronGeometry args={[r.r, 0]} />
          <meshStandardMaterial color={`hsl(200, 15%, ${10 + Math.random() * 8}%)`} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

// Wind-visible leaves blowing in the direction of the temple (south/forward)
function WindLeaves() {
  const count = 120;
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const leaves = useMemo(() => Array.from({ length: count }, (_, i) => ({
    startX: (Math.random() - 0.5) * 40,
    startZ: -8 + Math.random() * 30,
    startY: 0.5 + Math.random() * 6,
    speed: 2 + Math.random() * 3,
    drift: (Math.random() - 0.5) * 0.5,
    offset: Math.random() * Math.PI * 2,
    size: 0.05 + Math.random() * 0.1,
  })), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    leaves.forEach((l, i) => {
      // Leaves drift southward (positive Z) carried by wind
      const phase = ((t * l.speed * 0.15 + l.offset) % 1);
      dummy.position.set(
        l.startX + Math.sin(t * 0.8 + l.offset) * 2 + l.drift * t * 0.1,
        l.startY + Math.sin(t * 1.5 + l.offset) * 1.2,
        l.startZ + phase * 40,
      );
      dummy.rotation.set(t * l.speed, t * l.speed * 0.7, t * l.speed * 0.5);
      dummy.scale.setScalar(l.size);
      dummy.updateMatrix();
      ref.current?.setMatrixAt(i, dummy.matrix);
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <planeGeometry args={[1, 0.5]} />
      <meshBasicMaterial color="#446644" transparent opacity={0.7} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

// Cloth banners that show wind direction — pointing south toward temple
function WindBanners() {
  const positions = useMemo(() => [
    [-8, 4], [8, 4], [-12, 12], [12, 12], [-6, 20], [6, 20],
  ], []);

  return (
    <group>
      {positions.map(([x, z], i) => (
        <WindBanner key={i} x={x} z={z} delay={i * 0.3} />
      ))}
    </group>
  );
}

function WindBanner({ x, z, delay }: { x: number; z: number; delay: number }) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (ref.current) {
      const t = state.clock.elapsedTime + delay;
      ref.current.rotation.z = Math.sin(t * 2) * 0.2;
      ref.current.rotation.x = Math.sin(t * 1.5) * 0.1;
    }
  });

  return (
    <group position={[x, 0, z]}>
      {/* Pole */}
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 6, 4]} />
        <meshStandardMaterial color="#4a3020" roughness={0.8} />
      </mesh>
      {/* Banner cloth */}
      <mesh ref={ref} position={[0.6, 5.5, 0]}>
        <planeGeometry args={[1.2, 1.5]} />
        <meshStandardMaterial
          color="#1a3a5c"
          emissive="#0a2040"
          emissiveIntensity={0.3}
          side={THREE.DoubleSide}
          roughness={0.7}
        />
      </mesh>
    </group>
  );
}

// Temple spires at the south end — destination
function TempleSpires() {
  return (
    <group position={[0, 0, -28]}>
      {/* Main gopuram */}
      <mesh position={[0, 6, 0]}>
        <cylinderGeometry args={[1.5, 2.5, 12, 8]} />
        <meshStandardMaterial color="#1a2535" roughness={0.6} metalness={0.1} />
      </mesh>
      <mesh position={[0, 12.5, 0]}>
        <coneGeometry args={[1.5, 3, 8]} />
        <meshStandardMaterial color="#253545" roughness={0.5} />
      </mesh>
      {/* Side spires */}
      {[[-5, 0], [5, 0]].map(([sx, sz], i) => (
        <group key={i} position={[sx, 0, sz]}>
          <mesh position={[0, 4, 0]}>
            <cylinderGeometry args={[0.8, 1.2, 8, 6]} />
            <meshStandardMaterial color="#182030" roughness={0.7} />
          </mesh>
          <mesh position={[0, 8.5, 0]}>
            <coneGeometry args={[0.8, 2, 6]} />
            <meshStandardMaterial color="#202d40" roughness={0.6} />
          </mesh>
        </group>
      ))}
      {/* Temple ambient light */}
      <pointLight position={[0, 8, 0]} color="#88aac8" intensity={3} distance={30} />
    </group>
  );
}

// Air Statue — floats gently, activates when player approaches
function AirStatue() {
  const ref = useRef<THREE.Group>(null);
  const { findStatue, playerPosition, gamePhase } = useGameStore();
  const triggered = useRef(false);

  const statuePos: [number, number, number] = [0, 0, -28];

  useFrame((state) => {
    if (gamePhase !== 'exploring_air') return;
    const dist = Math.sqrt(
      (playerPosition.x - statuePos[0]) ** 2 + (playerPosition.z - statuePos[2]) ** 2
    );
    if (dist < 6 && !triggered.current) {
      triggered.current = true;
      findStatue('air');
    }
    if (ref.current) {
      ref.current.position.y = 2.5 + Math.sin(state.clock.elapsedTime * 0.8) * 0.2;
    }
  });

  return (
    <group position={statuePos} ref={ref}>
      <mesh position={[0, 1, 0]}>
        <cylinderGeometry args={[1.2, 1.5, 2, 8]} />
        <meshStandardMaterial color="#1a2535" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[0.6, 0.8, 2.5, 8]} />
        <meshStandardMaterial color="#b8d4e3" emissive="#88aabb" emissiveIntensity={1.2} roughness={0.2} metalness={0.5} />
      </mesh>
      <mesh position={[0, 4.8, 0]}>
        <sphereGeometry args={[0.5, 32, 32]} />
        <meshStandardMaterial color="#cceeee" emissive="#aaddcc" emissiveIntensity={2} roughness={0.1} metalness={0.8} transparent opacity={0.9} />
      </mesh>
      <pointLight position={[0, 4.8, 0]} color="#aaddff" intensity={10} distance={25} />
      <Text position={[0, 6.5, 0]} fontSize={0.4} color="#b8d4e3" anchorX="center" anchorY="middle">
        Air Statue
      </Text>
    </group>
  );
}

function FloatingClouds() {
  const count = 15;
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const clouds = useMemo(() => Array.from({ length: count }, () => ({
    x: (Math.random() - 0.5) * 80,
    y: 15 + Math.random() * 20,
    z: (Math.random() - 0.5) * 80,
    speed: 0.3 + Math.random() * 0.4,
    offset: Math.random() * Math.PI * 2,
    scale: 3 + Math.random() * 5,
  })), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    clouds.forEach((c, i) => {
      dummy.position.set(c.x + Math.sin(t * c.speed * 0.1 + c.offset) * 5, c.y, c.z + t * c.speed * 0.05);
      dummy.scale.setScalar(c.scale);
      dummy.updateMatrix();
      ref.current?.setMatrixAt(i, dummy.matrix);
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color="#1a2535" transparent opacity={0.4} />
    </instancedMesh>
  );
}

export function AirWorldScene() {
  const { gamePhase, statueOrder, currentStatueIndex } = useGameStore();
  const currentElement = statueOrder[currentStatueIndex];
  const isActive =
    gamePhase === 'exploring_air' ||
    ((gamePhase === 'statue' || gamePhase === 'questions' || gamePhase === 'clue-reveal') && currentElement === 'air');

  if (!isActive) return null;

  return (
    <div className="absolute inset-0">
      <Canvas
        shadows
        camera={{ fov: 75, near: 0.1, far: 100 }}
        gl={{ antialias: true }}
        style={{ background: '#0a1520' }}
      >
        <Suspense fallback={null}>
          <AirEnvironment />
          <PlayerController />
        </Suspense>
      </Canvas>
    </div>
  );
}
