import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import { useGameStore } from '@/store/gameStore';

export function ForestAirBridge() {
  const { currentStatueIndex, gamePhase, triggerTransition } = useGameStore();
  const showBridge = currentStatueIndex === 2 && gamePhase === 'exploring';
  const transitioned = useRef(false);

  // Player crossing detector & invisible path guide
  useFrame((state) => {
    if (!showBridge) return;
    const { x, z } = state.camera.position;

    // Crossing the gap: x between -21 and -33
    if (x < -21 && x > -33) {
      // Forgiving wind guide: if straying too far north/south, nudge back to z=0
      if (Math.abs(z) > 1.8) {
        state.camera.position.z = THREE.MathUtils.lerp(z, Math.sign(z) * 1.5, 0.08);
      }
    }

    // Reached the distant hilltop side!
    if (x <= -34 && !transitioned.current) {
      transitioned.current = true;
      triggerTransition('wind_lift');
    }
  });

  if (!showBridge) return null;

  return (
    <group position={[0, 0, 0]}>
      {/* Starting bridge pier extending from forest cliff */}
      <BridgePier position={[-16, 0, 0]} length={5} isStart />

      {/* Broken timber ends hanging over the abyss */}
      <BrokenTimbers position={[-21, 0, 0]} />

      {/* Deep canyon void below the gap */}
      <CanyonChasm position={[-27, -2.5, 0]} />

      {/* Invisible Wind Pathway - leaves, ribbons, ripples, bird guides */}
      <InvisibleWindPath />

      {/* Distant hilltop platform across the gap */}
      <HilltopLanding position={[-36, 0.4, 0]} />
    </group>
  );
}

function BridgePier({ position, length, isStart }: { position: [number, number, number]; length: number; isStart?: boolean }) {
  return (
    <group position={position}>
      {/* Stone pillars */}
      <mesh position={[0, 1, -1.8]} castShadow>
        <cylinderGeometry args={[0.45, 0.6, 3, 6]} />
        <meshStandardMaterial color="#1e2226" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1, 1.8]} castShadow>
        <cylinderGeometry args={[0.45, 0.6, 3, 6]} />
        <meshStandardMaterial color="#1e2226" roughness={0.9} />
      </mesh>

      {/* Wooden plank deck */}
      <mesh position={[-length / 2, 0.1, 0]} receiveShadow>
        <boxGeometry args={[length, 0.3, 3.8]} />
        <meshStandardMaterial color="#2d2218" roughness={0.8} />
      </mesh>

      {/* Rope railing posts */}
      {[-0.8, -2.2, -3.6].map((xOff, i) => (
        <group key={i} position={[xOff, 0, 0]}>
          <mesh position={[0, 0.9, -1.8]}>
            <cylinderGeometry args={[0.07, 0.09, 1.6, 6]} />
            <meshStandardMaterial color="#3a281a" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.9, 1.8]}>
            <cylinderGeometry args={[0.07, 0.09, 1.6, 6]} />
            <meshStandardMaterial color="#3a281a" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {isStart && (
        <Text position={[-1, 2.2, 0]} fontSize={0.32} color="#77bbdd" anchorX="center" anchorY="middle">
          The Broken Sky-Bridge
        </Text>
      )}
    </group>
  );
}

function BrokenTimbers({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Jagged planks snapping off into the abyss */}
      {[
        [-0.4, 0.05, -1.2, 0.15, 0.3],
        [-0.7, -0.05, -0.5, 0.25, -0.2],
        [-0.3, 0.02, 0.4, -0.1, 0.1],
        [-0.8, -0.1, 1.1, 0.3, -0.3],
      ].map(([x, y, z, rotZ, rotY], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0, rotY, rotZ]}>
          <boxGeometry args={[1.2, 0.15, 0.6]} />
          <meshStandardMaterial color="#221810" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

function CanyonChasm({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Deep dark canyon gap */}
      <mesh position={[0, -5, 0]}>
        <boxGeometry args={[14, 10, 20]} />
        <meshStandardMaterial color="#03070a" roughness={1} />
      </mesh>
      {/* Bottom mist */}
      <mesh position={[0, -2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14, 20]} />
        <meshBasicMaterial color="#0c1824" transparent opacity={0.65} />
      </mesh>
      {/* Soft abyss light */}
      <pointLight position={[0, 0, 0]} color="#1a3550" intensity={1} distance={15} />
    </group>
  );
}

function InvisibleWindPath() {
  const count = 75;
  const leafMesh = useRef<THREE.InstancedMesh>(null);
  const rippleRef = useRef<THREE.Group>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Wind leaves that drift westward across the gap from x=-18 to x=-36
  const leaves = useMemo(() => Array.from({ length: count }, () => ({
    startX: -18 - Math.random() * 2,
    yOff: 0.1 + Math.random() * 1.8,
    zOff: (Math.random() - 0.5) * 2.2,
    speed: 3.5 + Math.random() * 3,
    phase: Math.random() * Math.PI * 2,
    scale: 0.08 + Math.random() * 0.08,
  })), [count]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    // Animate leaves crossing the gap westward (decreasing X)
    leaves.forEach((l, i) => {
      const dist = (t * l.speed + l.phase * 5) % 18;
      const curX = l.startX - dist;
      const curY = l.yOff + Math.sin(t * 2 + l.phase) * 0.3;
      const curZ = l.zOff + Math.sin(t * 1.5 + l.phase) * 0.4;

      dummy.position.set(curX, curY, curZ);
      dummy.rotation.set(t * 3 + l.phase, t * 2, t);
      dummy.scale.setScalar(l.scale);
      dummy.updateMatrix();
      leafMesh.current?.setMatrixAt(i, dummy.matrix);
    });

    if (leafMesh.current) leafMesh.current.instanceMatrix.needsUpdate = true;

    // Animate ethereal ripple beneath player if in the gap
    const camX = state.camera.position.x;
    const camZ = state.camera.position.z;
    if (rippleRef.current) {
      if (camX < -20 && camX > -34) {
        rippleRef.current.position.set(camX, -0.05, camZ);
        rippleRef.current.visible = true;
      } else {
        rippleRef.current.visible = false;
      }
    }
  });

  return (
    <group>
      {/* Flowing wind-blown leaves showing the path */}
      <instancedMesh ref={leafMesh} args={[undefined, undefined, count]}>
        <planeGeometry args={[0.8, 0.4]} />
        <meshStandardMaterial
          color="#55aa77"
          emissive="#226644"
          emissiveIntensity={0.6}
          side={THREE.DoubleSide}
          transparent
          opacity={0.85}
        />
      </instancedMesh>

      {/* Gentle ethereal light beam along the invisible path */}
      <pointLight position={[-27, 1.2, 0]} color="#66ccff" intensity={3} distance={12} />

      {/* Footprint/air ripple beneath player when walking on invisible path */}
      <group ref={rippleRef} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.2, 0.7, 24]} />
          <meshBasicMaterial color="#77ddff" transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <ringGeometry args={[0.8, 1.2, 24]} />
          <meshBasicMaterial color="#55bbff" transparent opacity={0.25} side={THREE.DoubleSide} />
        </mesh>
        <pointLight color="#66ddff" intensity={3} distance={4} />
      </group>

      {/* Visible ethereal wind ripples across the gap */}
      {[-23, -26, -29, -32].map((xPos, i) => (
        <EtherealAirStep key={i} position={[xPos, 0.02, 0]} index={i} />
      ))}
    </group>
  );
}

function EtherealAirStep({ position, index }: { position: [number, number, number]; index: number }) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (ref.current) {
      const t = state.clock.elapsedTime * 1.5 + index * 0.8;
      const mat = ref.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.12 + Math.sin(t) * 0.08;
      ref.current.scale.setScalar(1 + Math.sin(t * 0.8) * 0.1);
    }
  });

  return (
    <mesh ref={ref} position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[1.2, 16]} />
      <meshBasicMaterial color="#88ddff" transparent opacity={0.15} />
    </mesh>
  );
}

function HilltopLanding({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Receiving hilltop rock terrace */}
      <mesh position={[0, -0.2, 0]} receiveShadow>
        <cylinderGeometry args={[4.5, 5.5, 1.4, 8]} />
        <meshStandardMaterial color="#1c2833" roughness={0.85} />
      </mesh>

      {/* Ancient torana / hilltop gateposts */}
      <mesh position={[1.5, 2.5, -2]}>
        <cylinderGeometry args={[0.35, 0.45, 5, 6]} />
        <meshStandardMaterial color="#253545" roughness={0.7} />
      </mesh>
      <mesh position={[1.5, 2.5, 2]}>
        <cylinderGeometry args={[0.35, 0.45, 5, 6]} />
        <meshStandardMaterial color="#253545" roughness={0.7} />
      </mesh>

      {/* Upward wind beacon glow */}
      <pointLight position={[0, 2, 0]} color="#77ccff" intensity={8} distance={18} />

      <Text position={[1.5, 5.2, 0]} fontSize={0.35} color="#88ddff" anchorX="center" anchorY="middle">
        The Hilltop Threshold
      </Text>
      <Text position={[1.5, 4.6, 0]} fontSize={0.22} color="#55aacc" anchorX="center" anchorY="middle">
        Step forward into the open sky
      </Text>
    </group>
  );
}
