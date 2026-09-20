import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import { useGameStore } from '@/store/gameStore';

export function ForestEarthPath() {
  const {
    currentStatueIndex,
    gamePhase,
    earthShrineRestored,
    restoreEarthShrine,
    triggerTransition,
  } = useGameStore();

  const showEarthPath = currentStatueIndex === 3 && gamePhase === 'exploring';
  const transitioned = useRef(false);
  const nearShrineRef = useRef(false);

  // Keyboard handler for E key to restore earth shrine
  useEffect(() => {
    if (!showEarthPath) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyE' && nearShrineRef.current && !earthShrineRestored) {
        restoreEarthShrine();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showEarthPath, earthShrineRestored, restoreEarthShrine]);

  useFrame((state) => {
    if (!showEarthPath) return;
    const { x, z } = state.camera.position;

    // Check proximity to the community shrine at (0, -26)
    const distToShrine = Math.sqrt(x * x + (z - (-26)) ** 2);
    nearShrineRef.current = distToShrine < 3.8;

    // Check if player entered the restored earth descent portal at z <= -33
    if (earthShrineRestored && z <= -33 && !transitioned.current) {
      transitioned.current = true;
      triggerTransition('earth_descent');
    }
  });

  if (!showEarthPath) return null;

  return (
    <group position={[0, 0, 0]}>
      {/* Disturbed ground trail leading north */}
      <DisturbedGroundTrail />

      {/* Community / Settlement clearing with damaged Earth Shrine */}
      <CommunitySettlement />

      {/* The Ancient Earth Descent Portal (opens once restored) */}
      <EarthDescentPortal isUnlocked={earthShrineRestored} />
    </group>
  );
}

function DisturbedGroundTrail() {
  // Trail of disturbed soil, exposed roots, and weathered stone markers leading north
  const trailMarkers = useMemo(() => [
    { x: -0.6, z: -10, rot: 0.2 },
    { x: 0.8, z: -14, rot: -0.3 },
    { x: -0.5, z: -18, rot: 0.1 },
    { x: 0.6, z: -22, rot: -0.2 },
  ], []);

  const roots = useMemo(() => Array.from({ length: 14 }, (_, i) => ({
    x: (Math.random() - 0.5) * 6,
    z: -8 - i * 1.8,
    len: 1.2 + Math.random() * 1.5,
    rot: Math.random() * Math.PI,
  })), []);

  return (
    <group>
      {/* Stone markers along the path */}
      {trailMarkers.map((m, i) => (
        <group key={i} position={[m.x, 0, m.z]} rotation={[0, m.rot, 0]}>
          <mesh position={[0, 0.4, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.3, 0.8, 5]} />
            <meshStandardMaterial color="#2d251a" roughness={0.9} />
          </mesh>
          <pointLight position={[0, 0.6, 0]} color="#cc8844" intensity={0.6} distance={4} />
        </group>
      ))}

      {/* Exposed gnarled roots breaking soil */}
      {roots.map((r, i) => (
        <mesh key={i} position={[r.x, -0.38, r.z]} rotation={[0, r.rot, 0.2]}>
          <cylinderGeometry args={[0.07, 0.12, r.len, 5]} />
          <meshStandardMaterial color="#1e140a" roughness={0.95} />
        </mesh>
      ))}

      {/* Soil footprint glows */}
      {[-8, -12, -16, -20].map((zPos, i) => (
        <mesh key={i} position={[i % 2 === 0 ? -0.4 : 0.4, -0.48, zPos]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.2, 12]} />
          <meshBasicMaterial color="#b37733" transparent opacity={0.25} />
        </mesh>
      ))}
    </group>
  );
}

function CommunitySettlement() {
  const { earthShrineRestored } = useGameStore();
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    if (lightRef.current) {
      lightRef.current.intensity = earthShrineRestored
        ? 4 + Math.sin(state.clock.elapsedTime * 2) * 1
        : 1 + Math.sin(state.clock.elapsedTime * 1.5) * 0.3;
    }
  });

  return (
    <group position={[0, 0, -26]}>
      {/* Community stone platform */}
      <mesh position={[0, -0.4, 0]} receiveShadow>
        <cylinderGeometry args={[6, 6.5, 0.3, 10]} />
        <meshStandardMaterial color="#1f1810" roughness={0.9} />
      </mesh>

      {/* Ancient Earth Shrine Altar */}
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[1.8, 1.2, 1.8]} />
        <meshStandardMaterial color="#2d2218" roughness={0.8} />
      </mesh>

      {/* Sacred Conduit Stone on top */}
      <mesh position={[0, 1.25, 0]} rotation={[0, Math.PI / 4, 0]}>
        <dodecahedronGeometry args={[0.45, 0]} />
        <meshStandardMaterial
          color={earthShrineRestored ? '#88cc44' : '#4a3825'}
          emissive={earthShrineRestored ? '#448811' : '#1a1005'}
          emissiveIntensity={earthShrineRestored ? 1.5 : 0.2}
          roughness={0.5}
        />
      </mesh>

      <pointLight
        ref={lightRef}
        position={[0, 1.5, 0]}
        color={earthShrineRestored ? '#88ee33' : '#ff9933'}
        distance={12}
      />

      {/* Community objects: clay water vessels and offerings */}
      {[
        [-1.6, 0.2, 0.8],
        [1.5, 0.15, -0.9],
        [-1.2, 0.25, -1.2],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]}>
          <sphereGeometry args={[0.25, 8, 8]} />
          <meshStandardMaterial color="#553018" roughness={0.85} />
        </mesh>
      ))}

      {/* Status Inscriptions */}
      <Text position={[0, 2.3, 0]} fontSize={0.3} color={earthShrineRestored ? '#99ee44' : '#dd9944'} anchorX="center" anchorY="middle">
        {earthShrineRestored ? '✦ Earth Conduit Restored ✦' : 'Community Earth Shrine'}
      </Text>
      <Text position={[0, 1.9, 0]} fontSize={0.2} color="#ccaa66" anchorX="center" anchorY="middle">
        {earthShrineRestored
          ? 'The descent pathway opens to the north'
          : 'Press E or approach to restore the conduit'}
      </Text>
    </group>
  );
}

function EarthDescentPortal({ isUnlocked }: { isUnlocked: boolean }) {
  const glowRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    if (glowRef.current && isUnlocked) {
      glowRef.current.intensity = 5 + Math.sin(state.clock.elapsedTime * 2.5) * 1.5;
    }
  });

  return (
    <group position={[0, 0, -34]}>
      {/* Stone Archway Pillars */}
      <mesh position={[-2.5, 2.5, 0]} castShadow>
        <cylinderGeometry args={[0.45, 0.6, 5.5, 6]} />
        <meshStandardMaterial color="#221a12" roughness={0.85} />
      </mesh>
      <mesh position={[2.5, 2.5, 0]} castShadow>
        <cylinderGeometry args={[0.45, 0.6, 5.5, 6]} />
        <meshStandardMaterial color="#221a12" roughness={0.85} />
      </mesh>
      {/* Arch Header */}
      <mesh position={[0, 5.2, 0]}>
        <boxGeometry args={[6.2, 0.8, 1]} />
        <meshStandardMaterial color="#2d2218" roughness={0.8} />
      </mesh>

      {/* Glowing Descent Portal Floor */}
      <mesh position={[0, -0.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.5, 4.5]} />
        <meshBasicMaterial
          color={isUnlocked ? '#66aa22' : '#221508'}
          transparent
          opacity={isUnlocked ? 0.75 : 0.3}
        />
      </mesh>

      {isUnlocked && (
        <>
          <pointLight ref={glowRef} position={[0, 1.5, 0]} color="#88dd33" distance={15} />
          <Text position={[0, 3.8, 0]} fontSize={0.35} color="#99ff44" anchorX="center" anchorY="middle">
            Descent into Manimekalai Realm
          </Text>
          <Text position={[0, 3.2, 0]} fontSize={0.22} color="#77cc33" anchorX="center" anchorY="middle">
            Step through to enter the compassionate land
          </Text>
        </>
      )}
    </group>
  );
}
