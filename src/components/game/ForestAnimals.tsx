import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import { useGameStore } from '@/store/gameStore';

interface AnimalData {
  position: THREE.Vector3;
  targetPosition: THREE.Vector3;
  wanderAngle: number;
  speed: number;
  type: 'deer' | 'bird' | 'rabbit';
  scale: number;
  moveTimer: number;
  bobOffset: number;
}

function Deer({ position, rotation, scale, isMoving }: {
  position: THREE.Vector3; rotation: number; scale: number; isMoving: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const bobRef = useRef(Math.random() * Math.PI * 2);

  useFrame((state) => {
    if (ref.current) {
      // Subtle head bob when moving
      const bob = isMoving ? Math.sin(state.clock.elapsedTime * 8 + bobRef.current) * 0.04 : 0;
      ref.current.position.set(position.x, position.y + bob, position.z);
    }
  });

  return (
    <group ref={ref} rotation={[0, rotation, 0]} scale={scale}>
      {/* Body */}
      <mesh position={[0, 0.8, 0]} castShadow>
        <capsuleGeometry args={[0.28, 0.65, 8, 8]} />
        <meshStandardMaterial color="#9a7420" roughness={0.75} />
      </mesh>
      {/* Neck */}
      <mesh position={[0.25, 1.15, 0]} rotation={[0, 0, 0.4]} castShadow>
        <capsuleGeometry args={[0.12, 0.3, 6, 6]} />
        <meshStandardMaterial color="#8a6418" roughness={0.8} />
      </mesh>
      {/* Head */}
      <mesh position={[0.46, 1.35, 0]} castShadow>
        <sphereGeometry args={[0.19, 8, 8]} />
        <meshStandardMaterial color="#9a7420" roughness={0.7} />
      </mesh>
      {/* Snout */}
      <mesh position={[0.63, 1.3, 0]}>
        <sphereGeometry args={[0.1, 6, 6]} />
        <meshStandardMaterial color="#7a5818" roughness={0.8} />
      </mesh>
      {/* Left antler */}
      <mesh position={[0.45, 1.6, 0.09]} rotation={[0, 0, 0.45]}>
        <cylinderGeometry args={[0.025, 0.012, 0.38, 4]} />
        <meshStandardMaterial color="#5a4022" />
      </mesh>
      {/* Right antler */}
      <mesh position={[0.45, 1.6, -0.09]} rotation={[0, 0, 0.45]}>
        <cylinderGeometry args={[0.025, 0.012, 0.38, 4]} />
        <meshStandardMaterial color="#5a4022" />
      </mesh>
      {/* Legs */}
      {[[-0.18, 0, 0.13], [-0.18, 0, -0.13], [0.22, 0, 0.13], [0.22, 0, -0.13]].map((pos, i) => (
        <mesh key={i} position={[pos[0], 0.28, pos[2]]} castShadow>
          <cylinderGeometry args={[0.045, 0.035, 0.55, 6]} />
          <meshStandardMaterial color="#7a5910" roughness={0.9} />
        </mesh>
      ))}
      {/* Glowing eyes */}
      <mesh position={[0.6, 1.38, 0.08]}>
        <sphereGeometry args={[0.032, 6, 6]} />
        <meshBasicMaterial color="#ffcc44" />
      </mesh>
      <mesh position={[0.6, 1.38, -0.08]}>
        <sphereGeometry args={[0.032, 6, 6]} />
        <meshBasicMaterial color="#ffcc44" />
      </mesh>
      {/* White tail */}
      <mesh position={[-0.35, 0.9, 0]}>
        <sphereGeometry args={[0.08, 6, 6]} />
        <meshBasicMaterial color="#ddddcc" />
      </mesh>
    </group>
  );
}

function Bird({ position, rotation, scale }: {
  position: THREE.Vector3; rotation: number; scale: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const wingRef1 = useRef<THREE.Mesh>(null);
  const wingRef2 = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (ref.current) {
      ref.current.position.set(position.x, position.y, position.z);
    }
    // Wing flap
    if (wingRef1.current && wingRef2.current) {
      const flap = Math.sin(state.clock.elapsedTime * 8 + rotation) * 0.5;
      wingRef1.current.rotation.z = flap;
      wingRef2.current.rotation.z = -flap;
    }
  });

  return (
    <group ref={ref} rotation={[0, rotation, 0]} scale={scale}>
      {/* Body */}
      <mesh>
        <capsuleGeometry args={[0.09, 0.2, 6, 6]} />
        <meshStandardMaterial color="#2a3a50" roughness={0.7} />
      </mesh>
      {/* Left wing */}
      <mesh ref={wingRef1} position={[-0.18, 0.05, 0]} rotation={[0, 0, 0.3]}>
        <planeGeometry args={[0.35, 0.12]} />
        <meshStandardMaterial color="#1e2e40" side={THREE.DoubleSide} roughness={0.8} />
      </mesh>
      {/* Right wing */}
      <mesh ref={wingRef2} position={[0.18, 0.05, 0]} rotation={[0, 0, -0.3]}>
        <planeGeometry args={[0.35, 0.12]} />
        <meshStandardMaterial color="#1e2e40" side={THREE.DoubleSide} roughness={0.8} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.2, 0]}>
        <sphereGeometry args={[0.07, 6, 6]} />
        <meshStandardMaterial color="#2a3a50" roughness={0.7} />
      </mesh>
      {/* Eye */}
      <mesh position={[0.04, 0.22, 0.06]}>
        <sphereGeometry args={[0.02, 4, 4]} />
        <meshBasicMaterial color="#ffff88" />
      </mesh>
    </group>
  );
}

// Visible water body at x=38, z=0 — glowing water pool that acts as the discovery destination
function WaterPool() {
  const ref = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    if (ref.current) {
      (ref.current.material as THREE.MeshStandardMaterial).emissiveIntensity =
        0.3 + Math.sin(state.clock.elapsedTime * 1.5) * 0.15;
    }
    if (lightRef.current) {
      lightRef.current.intensity = 4 + Math.sin(state.clock.elapsedTime * 2) * 1;
    }
  });

  return (
    <group position={[38, -0.48, 0]}>
      {/* Water surface */}
      <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[5, 24]} />
        <meshStandardMaterial
          color="#1a4a7a"
          emissive="#0055aa"
          emissiveIntensity={0.3}
          roughness={0.05}
          metalness={0.3}
          transparent
          opacity={0.88}
        />
      </mesh>
      {/* Mist rings */}
      {[1.5, 3, 4.5].map((r, i) => (
        <MistRing key={i} radius={r} index={i} />
      ))}
      <pointLight ref={lightRef} position={[0, 1.5, 0]} color="#4dc3ff" intensity={5} distance={20} />
      {/* Ripple glow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[4.8, 5.5, 24]} />
        <meshBasicMaterial color="#4dc3ff" transparent opacity={0.12} />
      </mesh>
      <Text position={[0, 2.5, 0]} fontSize={0.35} color="#4dc3ff" anchorX="center" anchorY="middle">
        Follow them...
      </Text>
    </group>
  );
}

function MistRing({ radius, index }: { radius: number; index: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (ref.current) {
      const t = state.clock.elapsedTime + index * 1.2;
      (ref.current.material as THREE.MeshBasicMaterial).opacity = 0.06 + Math.sin(t * 0.8) * 0.04;
      ref.current.rotation.z = t * 0.1;
    }
  });
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
      <ringGeometry args={[radius - 0.15, radius, 16]} />
      <meshBasicMaterial color="#88ddff" transparent opacity={0.08} />
    </mesh>
  );
}

export function ForestAnimals() {
  const { animalsMigrating, currentStatueIndex, gamePhase, setAnimalsMigrating, setElementalJourneyPhase } = useGameStore();
  const animalsRef = useRef<AnimalData[]>([]);
  const groupRef = useRef<THREE.Group>(null);
  const migrationStarted = useRef(false);
  const elapsedSinceExplore = useRef(0);

  const showAnimals = currentStatueIndex === 0 && gamePhase === 'exploring';

  const animals = useMemo(() => {
    const data: AnimalData[] = [];
    // 7 deer clustered in the east-to-center zone
    for (let i = 0; i < 7; i++) {
      const angle = (Math.random() * Math.PI * 0.6) - Math.PI * 0.3; // east-facing spread
      const dist = 6 + Math.random() * 12;
      data.push({
        position: new THREE.Vector3(Math.cos(angle) * dist + 5, 0, Math.sin(angle) * dist),
        targetPosition: new THREE.Vector3(Math.cos(angle) * dist + 5, 0, Math.sin(angle) * dist),
        wanderAngle: angle,
        speed: 1.8 + Math.random() * 1.5,
        type: 'deer',
        scale: 0.85 + Math.random() * 0.3,
        moveTimer: Math.random() * 4,
        bobOffset: Math.random() * Math.PI * 2,
      });
    }
    // 5 birds — higher up, fly toward water
    for (let i = 0; i < 5; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 8 + Math.random() * 16;
      data.push({
        position: new THREE.Vector3(Math.cos(angle) * dist, 2.5 + Math.random() * 3, Math.sin(angle) * dist),
        targetPosition: new THREE.Vector3(Math.cos(angle) * dist, 2.5 + Math.random() * 3, Math.sin(angle) * dist),
        wanderAngle: Math.random() * Math.PI * 2,
        speed: 3 + Math.random() * 2,
        type: 'bird',
        scale: 0.6 + Math.random() * 0.3,
        moveTimer: Math.random() * 3,
        bobOffset: Math.random() * Math.PI * 2,
      });
    }
    animalsRef.current = data;
    return data;
  }, []);

  useFrame((_, delta) => {
    if (!showAnimals) return;
    const { gamePhase: gp } = useGameStore.getState();
    if (gp !== 'exploring') return;

    elapsedSinceExplore.current += delta;

    // After 8 seconds, start migration and cue the player
    if (elapsedSinceExplore.current > 8 && !migrationStarted.current) {
      migrationStarted.current = true;
      setAnimalsMigrating(true);
      setElementalJourneyPhase('following');
    }

    animalsRef.current.forEach((animal) => {
      animal.moveTimer -= delta;

      if (animalsMigrating) {
        // All animals move toward the water pool at x=38, y=animal.position.y, z=0
        const targetZ = animal.type === 'bird'
          ? animal.position.z + Math.sin(Date.now() * 0.0008 + animal.bobOffset) * 1
          : (Math.random() - 0.5) * 4;
        animal.targetPosition.set(40, animal.position.y, targetZ);
      } else if (animal.moveTimer <= 0) {
        animal.wanderAngle += (Math.random() - 0.5) * 1.5;
        const dist = 2 + Math.random() * 5;
        animal.targetPosition.set(
          animal.position.x + Math.cos(animal.wanderAngle) * dist,
          animal.position.y,
          animal.position.z + Math.sin(animal.wanderAngle) * dist,
        );
        animal.targetPosition.x = Math.max(-28, Math.min(28, animal.targetPosition.x));
        animal.targetPosition.z = Math.max(-28, Math.min(28, animal.targetPosition.z));
        animal.moveTimer = 2 + Math.random() * 4;
      }

      const dx = animal.targetPosition.x - animal.position.x;
      const dy = animal.targetPosition.y - animal.position.y;
      const dz = animal.targetPosition.z - animal.position.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

      if (dist > 0.3) {
        const moveSpeed = animalsMigrating ? animal.speed * 1.8 : animal.speed * 0.7;
        animal.position.x += (dx / dist) * moveSpeed * delta;
        animal.position.y += (dy / dist) * Math.min(moveSpeed, 2) * delta;
        animal.position.z += (dz / dist) * moveSpeed * delta;
      }
    });
  });

  if (!showAnimals) return null;

  return (
    <group ref={groupRef}>
      {animals.map((animal, i) => {
        const dx = animal.targetPosition.x - animal.position.x;
        const dz = animal.targetPosition.z - animal.position.z;
        const rotation = dx === 0 && dz === 0 ? 0 : Math.atan2(dx, dz);
        const isMoving = Math.sqrt(dx * dx + dz * dz) > 0.5;

        if (animal.type === 'bird') {
          return <Bird key={i} position={animal.position} rotation={rotation} scale={animal.scale} />;
        }
        return <Deer key={i} position={animal.position} rotation={rotation} scale={animal.scale} isMoving={isMoving} />;
      })}

      {/* Water pool destination visible from afar */}
      <WaterPool />

      {/* Blue atmospheric light when migrating — draws eye east */}
      {animalsMigrating && (
        <>
          <pointLight position={[30, 4, 0]} color="#4dc3ff" intensity={6} distance={25} />
          <pointLight position={[20, 2, 0]} color="#2299cc" intensity={3} distance={18} />
        </>
      )}
    </group>
  );
}
