import { useRef, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import { useGameStore } from '@/store/gameStore';
import { VERIFIED_THIRUKKURALS } from '@/data/thirukkural';

// Positions for the 3 ancient idle statues in the central clearing
const STATUE_POSITIONS: [number, number, number][] = [
  [-4.5, 0, -3],  // Statue 1: Origin & Virtue (Kural 1)
  [0, 0, -6.5],   // Statue 2: Learning & Conduct (Kural 391)
  [4.5, 0, -3],   // Statue 3: Knowledge & Eyes of the World (Kural 392)
];

export function ForestEtherStatues() {
  const {
    currentStatueIndex,
    gamePhase,
    thirukkuralStatuesActivated,
    activateThirukkuralStatue,
    setActiveThirukkural,
    triggerTransition,
  } = useGameStore();

  const showEtherDiscovery = currentStatueIndex === 4 && gamePhase === 'exploring';
  const [transformProgress, setTransformProgress] = useState(0);
  const transformationStarted = useRef(false);
  const transitionFired = useRef(false);

  const allThreeActivated =
    thirukkuralStatuesActivated[0] &&
    thirukkuralStatuesActivated[1] &&
    thirukkuralStatuesActivated[2];

  // Proximity detection for statues and transformation sequence
  useFrame((state, delta) => {
    if (!showEtherDiscovery) return;
    const { x, z } = state.camera.position;

    // Check proximity to each statue
    let closestIndex: number | null = null;
    let closestDist = 999;

    STATUE_POSITIONS.forEach((pos, idx) => {
      const dist = Math.sqrt((x - pos[0]) ** 2 + (z - pos[2]) ** 2);
      if (dist < 4.0 && dist < closestDist) {
        closestDist = dist;
        closestIndex = idx;
      }
    });

    if (closestIndex !== null) {
      if (!thirukkuralStatuesActivated[closestIndex]) {
        activateThirukkuralStatue(closestIndex);
      }
      setActiveThirukkural(closestIndex);
    } else {
      // Not near any statue
      setActiveThirukkural(null);
    }

    // Once all three are activated, begin gradual visual transformation
    if (allThreeActivated) {
      if (!transformationStarted.current) {
        transformationStarted.current = true;
      }

      setTransformProgress((prev) => {
        const next = Math.min(prev + delta * 0.35, 1);
        if (next >= 1 && !transitionFired.current) {
          transitionFired.current = true;
          triggerTransition('ether_ascend');
        }
        return next;
      });
    }
  });

  if (!showEtherDiscovery) return null;

  return (
    <group position={[0, 0, 0]}>
      {/* Central ancient stone platform */}
      <CentralSanctuaryPlatform activated={allThreeActivated} progress={transformProgress} />

      {/* Statue 1: Glowing Inscriptions (Kural 1) */}
      <StatueOne
        position={STATUE_POSITIONS[0]}
        isActivated={thirukkuralStatuesActivated[0]}
      />

      {/* Statue 2: Floating Cosmic Particles (Kural 391) */}
      <StatueTwo
        position={STATUE_POSITIONS[1]}
        isActivated={thirukkuralStatuesActivated[1]}
      />

      {/* Statue 3: Light Spreading Across the Ground (Kural 392) */}
      <StatueThree
        position={STATUE_POSITIONS[2]}
        isActivated={thirukkuralStatuesActivated[2]}
      />

      {/* Transformation visuals when all 3 activate */}
      {allThreeActivated && <CosmicDissolveEffect progress={transformProgress} />}
    </group>
  );
}

function CentralSanctuaryPlatform({ activated, progress }: { activated: boolean; progress: number }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      const t = state.clock.elapsedTime;
      const mat = meshRef.current.material as THREE.MeshStandardMaterial;
      if (activated) {
        mat.emissiveIntensity = 0.4 + progress * 0.8 + Math.sin(t * 2) * 0.15;
      }
    }
  });

  return (
    <group position={[0, -0.45, -4]}>
      {/* Platform circle */}
      <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[8.5, 32]} />
        <meshStandardMaterial
          color="#0c0916"
          roughness={0.4}
          metalness={0.4}
          emissive="#331855"
          emissiveIntensity={0.1}
        />
      </mesh>

      {/* Center sacred motif */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[1.5, 1.8, 32]} />
        <meshBasicMaterial color="#9955ff" transparent opacity={activated ? 0.6 : 0.2} />
      </mesh>
    </group>
  );
}

// Statue 1: Glowing Inscriptions (Kural 1)
function StatueOne({ position, isActivated }: { position: [number, number, number]; isActivated: boolean }) {
  const lightRef = useRef<THREE.PointLight>(null);
  const textRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (lightRef.current) {
      lightRef.current.intensity = isActivated
        ? 3.5 + Math.sin(state.clock.elapsedTime * 2.5) * 0.8
        : 0.3;
    }
  });

  return (
    <group position={position}>
      {/* Pedestal */}
      <mesh position={[0, 0.4, 0]} castShadow>
        <cylinderGeometry args={[0.8, 1.0, 0.8, 8]} />
        <meshStandardMaterial color="#1b1725" roughness={0.8} />
      </mesh>
      {/* Stone Pillar */}
      <mesh position={[0, 1.9, 0]} castShadow>
        <cylinderGeometry args={[0.5, 0.65, 2.2, 8]} />
        <meshStandardMaterial
          color="#161220"
          emissive={isActivated ? '#114488' : '#000000'}
          emissiveIntensity={isActivated ? 0.9 : 0}
          roughness={0.5}
        />
      </mesh>
      {/* Inscription Band on column */}
      <mesh ref={textRef} position={[0, 2.2, 0]}>
        <cylinderGeometry args={[0.52, 0.54, 0.6, 16]} />
        <meshStandardMaterial
          color={isActivated ? '#44ccff' : '#221a2a'}
          emissive={isActivated ? '#0088ff' : '#000000'}
          emissiveIntensity={isActivated ? 1.8 : 0}
          roughness={0.3}
        />
      </mesh>
      {/* Crown Lotus */}
      <mesh position={[0, 3.2, 0]}>
        <sphereGeometry args={[0.3, 12, 12]} />
        <meshStandardMaterial
          color={isActivated ? '#66ddff' : '#221a30'}
          emissive={isActivated ? '#00aaff' : '#000000'}
          emissiveIntensity={isActivated ? 1.5 : 0}
        />
      </mesh>

      <pointLight ref={lightRef} position={[0, 2.5, 0]} color="#44bbee" distance={8} />

      <Text position={[0, 3.8, 0]} fontSize={0.24} color={isActivated ? '#66ddff' : '#8877aa'} anchorX="center" anchorY="middle">
        {isActivated ? 'அகர முதல (Verse #1)' : 'Idle Statue I'}
      </Text>
    </group>
  );
}

// Statue 2: Floating Cosmic Particles (Kural 391)
function StatueTwo({ position, isActivated }: { position: [number, number, number]; isActivated: boolean }) {
  const lightRef = useRef<THREE.PointLight>(null);
  const particleGroup = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (lightRef.current) {
      lightRef.current.intensity = isActivated
        ? 4.0 + Math.sin(state.clock.elapsedTime * 2) * 1.0
        : 0.3;
    }
    if (particleGroup.current && isActivated) {
      particleGroup.current.rotation.y = state.clock.elapsedTime * 0.8;
    }
  });

  return (
    <group position={position}>
      {/* Pedestal */}
      <mesh position={[0, 0.4, 0]} castShadow>
        <cylinderGeometry args={[0.9, 1.1, 0.8, 8]} />
        <meshStandardMaterial color="#1b1725" roughness={0.8} />
      </mesh>
      {/* Stone Pillar */}
      <mesh position={[0, 2.1, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.7, 2.6, 8]} />
        <meshStandardMaterial
          color="#181324"
          emissive={isActivated ? '#551188' : '#000000'}
          emissiveIntensity={isActivated ? 1.0 : 0}
          roughness={0.5}
        />
      </mesh>
      {/* Crown Orb */}
      <mesh position={[0, 3.6, 0]}>
        <sphereGeometry args={[0.35, 16, 16]} />
        <meshStandardMaterial
          color={isActivated ? '#bb77ff' : '#221a30'}
          emissive={isActivated ? '#9933ff' : '#000000'}
          emissiveIntensity={isActivated ? 1.8 : 0}
        />
      </mesh>

      <pointLight ref={lightRef} position={[0, 2.8, 0]} color="#aa55ff" distance={8} />

      {/* Floating particles rising upward when activated */}
      {isActivated && (
        <group ref={particleGroup} position={[0, 2.5, 0]}>
          {[0, 1.2, 2.4, 3.6, 4.8].map((angle, i) => (
            <mesh
              key={i}
              position={[Math.cos(angle) * 1.2, (i * 0.4) - 0.6, Math.sin(angle) * 1.2]}
            >
              <sphereGeometry args={[0.07, 6, 6]} />
              <meshBasicMaterial color="#cc88ff" />
            </mesh>
          ))}
        </group>
      )}

      <Text position={[0, 4.3, 0]} fontSize={0.24} color={isActivated ? '#cc88ff' : '#8877aa'} anchorX="center" anchorY="middle">
        {isActivated ? 'கற்க கசடற (Verse #391)' : 'Idle Statue II'}
      </Text>
    </group>
  );
}

// Statue 3: Light Spreading Across the Ground (Kural 392)
function StatueThree({ position, isActivated }: { position: [number, number, number]; isActivated: boolean }) {
  const lightRef = useRef<THREE.PointLight>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (lightRef.current) {
      lightRef.current.intensity = isActivated
        ? 3.8 + Math.sin(state.clock.elapsedTime * 2.2) * 0.8
        : 0.3;
    }
    if (ringRef.current && isActivated) {
      const t = state.clock.elapsedTime * 1.5;
      const s = 1 + (t % 2) * 0.8;
      ringRef.current.scale.set(s, s, 1);
      (ringRef.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.4 - (t % 2) * 0.2);
    }
  });

  return (
    <group position={position}>
      {/* Pedestal */}
      <mesh position={[0, 0.4, 0]} castShadow>
        <cylinderGeometry args={[0.8, 1.0, 0.8, 8]} />
        <meshStandardMaterial color="#1b1725" roughness={0.8} />
      </mesh>
      {/* Stone Pillar */}
      <mesh position={[0, 1.9, 0]} castShadow>
        <cylinderGeometry args={[0.5, 0.65, 2.2, 8]} />
        <meshStandardMaterial
          color="#161220"
          emissive={isActivated ? '#774411' : '#000000'}
          emissiveIntensity={isActivated ? 0.9 : 0}
          roughness={0.5}
        />
      </mesh>
      {/* Crown Jewel */}
      <mesh position={[0, 3.2, 0]}>
        <octahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial
          color={isActivated ? '#ffcc44' : '#221a30'}
          emissive={isActivated ? '#ff9900' : '#000000'}
          emissiveIntensity={isActivated ? 1.6 : 0}
        />
      </mesh>

      <pointLight ref={lightRef} position={[0, 2.5, 0]} color="#ffaa33" distance={8} />

      {/* Ground light radiating outward */}
      {isActivated && (
        <mesh ref={ringRef} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.8, 2.4, 32]} />
          <meshBasicMaterial color="#ffbb44" transparent opacity={0.35} side={THREE.DoubleSide} />
        </mesh>
      )}

      <Text position={[0, 3.8, 0]} fontSize={0.24} color={isActivated ? '#ffcc55' : '#8877aa'} anchorX="center" anchorY="middle">
        {isActivated ? 'எண்ணென்ப ஏனை (Verse #392)' : 'Idle Statue III'}
      </Text>
    </group>
  );
}

// Visual sequence dissolving the physical forest into the Ether Realm
function CosmicDissolveEffect({ progress }: { progress: number }) {
  const pointsRef = useRef<THREE.Points>(null);
  const count = 200;

  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 1] = Math.random() * 12;
      pos[i * 3 + 2] = -4 + (Math.random() - 0.5) * 25;
    }
    return pos;
  }, [count]);

  useFrame((state) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y = state.clock.elapsedTime * 0.15;
    }
  });

  return (
    <group>
      {/* Ascending starlight dust */}
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          size={0.14}
          color="#cc99ff"
          transparent
          opacity={progress * 0.8}
        />
      </points>

      {/* Radiant ascending central cosmic light */}
      <pointLight position={[0, 4, -4]} color="#a855f7" intensity={progress * 25} distance={35} />

      <Text position={[0, 6, -4]} fontSize={0.4} color="#d8b4fe" anchorX="center" anchorY="middle">
        The Physical Realm Dissolves...
      </Text>
    </group>
  );
}
