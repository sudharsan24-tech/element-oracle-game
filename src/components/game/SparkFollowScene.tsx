import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense } from 'react';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import { useGameStore } from '@/store/gameStore';
import { PlayerController } from './PlayerController';

// Spark path: from stones at z=18, snaking south to portal at z=36
// All within player movement bounds (42)
const SPARK_PATH = [
  new THREE.Vector3(0, 1.8, 17),
  new THREE.Vector3(2.5, 2.0, 20.5),
  new THREE.Vector3(-2, 1.9, 24),
  new THREE.Vector3(2.5, 2.1, 28),
  new THREE.Vector3(-1.5, 2.0, 32),
  new THREE.Vector3(0, 2.6, 36), // Center of the portal arch at PORTAL_Z
];

const PORTAL_Z = 36;

function SparkGuide() {
  const groupRef = useRef<THREE.Group>(null);
  const { setSparkPosition, triggerTransition } = useGameStore();
  const enteredGate = useRef(false);
  const currentProgress = useRef(0);

  useFrame((state, delta) => {
    // Read real-time camera position directly
    const camZ = state.camera.position.z;
    const camX = state.camera.position.x;

    // Desired spark Z position leads the player (ahead by 3.8 to 5.0 units)
    const minZ = 17;
    const maxZ = PORTAL_Z;
    const targetLeadZ = Math.max(minZ, Math.min(maxZ, camZ + 4.2));
    const targetProgress = (targetLeadZ - minZ) / (maxZ - minZ);

    // Smoothly advance spark progress toward target (never loops back)
    currentProgress.current = THREE.MathUtils.lerp(
      currentProgress.current,
      targetProgress,
      delta * 2.8
    );
    const pathProgress = Math.min(Math.max(currentProgress.current, 0), 1);

    const numSegments = SPARK_PATH.length - 1;
    const segmentFrac = pathProgress * numSegments;
    const segIndex = Math.min(Math.floor(segmentFrac), numSegments - 1);
    const segT = segmentFrac - segIndex;

    const from = SPARK_PATH[segIndex];
    const to = SPARK_PATH[Math.min(segIndex + 1, SPARK_PATH.length - 1)];
    const pos = new THREE.Vector3().lerpVectors(from, to, segT);

    // Gentle floating breathing oscillation
    const t = state.clock.elapsedTime;
    pos.x += Math.sin(t * 3.5) * 0.2;
    pos.y += Math.sin(t * 5.0) * 0.15;

    if (groupRef.current) {
      groupRef.current.position.copy(pos);
    }
    setSparkPosition(pos.x, pos.z);

    // Gate entry detection — when player reaches the ancient gate
    const distToGate = Math.sqrt(camX * camX + (camZ - PORTAL_Z) ** 2);
    if (!enteredGate.current && (camZ >= PORTAL_Z - 1.8 || (distToGate < 4.0 && camZ > 32))) {
      enteredGate.current = true;
      triggerTransition('fire_gate');
    }
  });

  return (
    <group ref={groupRef}>
      {/* Core bright spark */}
      <mesh>
        <sphereGeometry args={[0.22, 12, 12]} />
        <meshBasicMaterial color="#ffbb22" />
      </mesh>
      {/* Inner fiery glow */}
      <mesh>
        <sphereGeometry args={[0.45, 12, 12]} />
        <meshBasicMaterial color="#ff6600" transparent opacity={0.4} />
      </mesh>
      {/* Outer radiant halo */}
      <mesh>
        <sphereGeometry args={[0.85, 12, 12]} />
        <meshBasicMaterial color="#ff3300" transparent opacity={0.15} />
      </mesh>
      <pointLight color="#ff7700" intensity={15} distance={20} />
    </group>
  );
}

// Ember particles that drift near the spark position (not looping — positional)
function SparkEmberTrail() {
  const count = 50;
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const { sparkPosition } = useGameStore();

  const embers = useMemo(() => Array.from({ length: count }, () => ({
    speed: 0.6 + Math.random() * 1.2,
    offset: Math.random() * Math.PI * 2,
    radius: 0.4 + Math.random() * 1.6,
    yBase: 0.5 + Math.random() * 2.5,
    size: 0.03 + Math.random() * 0.04,
  })), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    embers.forEach((e, i) => {
      dummy.position.set(
        sparkPosition.x + Math.cos(t * e.speed + e.offset) * e.radius,
        e.yBase + Math.sin(t * e.speed * 0.9 + e.offset) * 0.4 + 1.5,
        sparkPosition.z + Math.sin(t * e.speed + e.offset) * e.radius,
      );
      dummy.scale.setScalar(e.size);
      dummy.updateMatrix();
      ref.current?.setMatrixAt(i, dummy.matrix);
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 4, 4]} />
      <meshBasicMaterial color="#ffaa22" transparent opacity={0.75} />
    </instancedMesh>
  );
}

// Forest that visually transforms from green → scorched as you go south (toward z=36)
function TransformingForest() {
  const trees = useMemo(() => {
    const items: { x: number; z: number; sc: number; stage: number }[] = [];
    for (let i = 0; i < 90; i++) {
      const z = 14 + Math.random() * 26;   // z 14 → 40
      const x = (Math.random() - 0.5) * 34;
      if (Math.abs(x) < 3.5) continue;    // keep center path clear
      // Stage: 1 = mostly normal, 2 = charred, 3 = ablaze
      const stage = z > 30 ? 3 : z > 22 ? 2 : 1;
      items.push({ x, z, sc: 0.55 + Math.random() * 0.55, stage });
    }
    return items;
  }, []);

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 25]} receiveShadow>
        <planeGeometry args={[80, 60]} />
        <meshStandardMaterial color="#0a0e08" roughness={0.97} />
      </mesh>

      {trees.map((t, i) => (
        <TransformingTree key={i} x={t.x} z={t.z} scale={t.sc} stage={t.stage} />
      ))}

      <PortalArch />

      <ambientLight intensity={0.1} color="#1a0a02" />
      <pointLight position={[0, 8, 26]} color="#ff5500" intensity={1} distance={28} />
      <pointLight position={[0, 8, 36]} color="#ff7700" intensity={3} distance={18} />
      <fog attach="fog" args={[new THREE.Color('#0a0302'), 5, 60]} />
    </>
  );
}

function TransformingTree({ x, z, scale, stage }: { x: number; z: number; scale: number; stage: number }) {
  const trunkC = stage === 3 ? '#180600' : stage === 2 ? '#130c05' : '#1a0f0a';
  const leafC  = stage === 3 ? '#2a0e04' : stage === 2 ? '#191504' : '#0a2010';
  const em     = stage === 3 ? '#661100' : stage === 2 ? '#281100' : '#000000';
  const emI    = stage === 3 ? 0.6 : stage === 2 ? 0.18 : 0;

  return (
    <group position={[x, 0, z]} scale={scale}>
      <mesh position={[0, 2, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.5, 4, 7]} />
        <meshStandardMaterial color={trunkC} roughness={0.92} emissive={em} emissiveIntensity={emI} />
      </mesh>
      <mesh position={[0, 5, 0]} castShadow>
        <coneGeometry args={[2, 3, 7]} />
        <meshStandardMaterial color={leafC} roughness={0.88} emissive={em} emissiveIntensity={emI * 0.5} />
      </mesh>
      {stage === 3 && (
        <pointLight position={[0, 3, 0]} color="#ff3300" intensity={1.5} distance={6} />
      )}
    </group>
  );
}

// Ancient gate — the entrance to the fire world — at z=PORTAL_Z
function PortalArch() {
  return (
    <group position={[0, 0, PORTAL_Z]}>
      {/* Left pillar */}
      <mesh position={[-4, 4.5, 0]}>
        <cylinderGeometry args={[0.65, 0.85, 9, 8]} />
        <meshStandardMaterial color="#2a1508" roughness={0.5} emissive="#440e00" emissiveIntensity={0.5} />
      </mesh>
      {/* Right pillar */}
      <mesh position={[4, 4.5, 0]}>
        <cylinderGeometry args={[0.65, 0.85, 9, 8]} />
        <meshStandardMaterial color="#2a1508" roughness={0.5} emissive="#440e00" emissiveIntensity={0.5} />
      </mesh>
      {/* Cross beam */}
      <mesh position={[0, 9.4, 0]}>
        <boxGeometry args={[10, 1.1, 1.2]} />
        <meshStandardMaterial color="#3a1a08" roughness={0.45} emissive="#551100" emissiveIntensity={0.6} />
      </mesh>
      {/* Portal fire plane */}
      <mesh position={[0, 5, 0.3]}>
        <planeGeometry args={[6.5, 8.5]} />
        <meshBasicMaterial color="#ff4400" transparent opacity={0.25} side={THREE.DoubleSide} />
      </mesh>
      {/* Strong portal light */}
      <pointLight position={[0, 5, 1]} color="#ff5500" intensity={25} distance={25} />
      {/* Instruction text */}
      <Text
        position={[0, 10.8, 0]}
        fontSize={0.55}
        color="#ffaa44"
        anchorX="center"
        anchorY="middle"
      >
        Gate of the Fire World
      </Text>
      <Text
        position={[0, 9.8, 0]}
        fontSize={0.35}
        color="#ff7722"
        anchorX="center"
        anchorY="middle"
      >
        Walk through to enter Madurai
      </Text>
    </group>
  );
}

export function SparkFollowScene() {
  const { gamePhase } = useGameStore();
  if (gamePhase !== 'spark_follow') return null;

  return (
    <div className="absolute inset-0">
      <Canvas
        shadows
        camera={{ fov: 75, near: 0.1, far: 100 }}
        gl={{ antialias: true }}
        style={{ background: '#050200' }}
      >
        <Suspense fallback={null}>
          <TransformingForest />
          <PlayerController />
          <SparkGuide />
          <SparkEmberTrail />
        </Suspense>
      </Canvas>
    </div>
  );
}
