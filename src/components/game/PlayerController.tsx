import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/store/gameStore';

const worldConfigs: Record<string, { bounds: number; cameraY: number; speed: number }> = {
  exploring:              { bounds: 42, cameraY: 2,   speed: 8  },
  exploring_underwater:   { bounds: 35, cameraY: 3,   speed: 6  },
  exploring_madurai:      { bounds: 30, cameraY: 2,   speed: 7  },
  exploring_air:          { bounds: 38, cameraY: 2.5, speed: 9  },
  exploring_earth:        { bounds: 35, cameraY: 2,   speed: 7  },
  exploring_ether:        { bounds: 35, cameraY: 2,   speed: 7  },
  spark_follow:           { bounds: 42, cameraY: 2,   speed: 8  },
};

export function PlayerController() {
  const { camera } = useThree();
  const { movePlayer, gamePhase } = useGameStore();

  const keys = useRef<{ [key: string]: boolean }>({});
  const velocity = useRef(new THREE.Vector3());
  const direction = useRef(new THREE.Vector3());
  const rotation = useRef(0);

  const isExploring =
    gamePhase === 'exploring' ||
    gamePhase === 'exploring_underwater' ||
    gamePhase === 'exploring_madurai' ||
    gamePhase === 'exploring_air' ||
    gamePhase === 'exploring_earth' ||
    gamePhase === 'exploring_ether' ||
    gamePhase === 'spark_follow';

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
      // E key to pick up stones when near
      if (e.code === 'KeyE' && gamePhase === 'exploring') {
        const state = useGameStore.getState();
        if (state.nearStones) {
          state.startStoneRubbing();
        }
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => { keys.current[e.code] = false; };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gamePhase]);

  useFrame((_, delta) => {
    if (!isExploring) return;

    const config = worldConfigs[gamePhase] ?? worldConfigs.exploring;
    const { speed, bounds, cameraY } = config;
    const rotSpeed = 2;

    if (keys.current['KeyA'] || keys.current['ArrowLeft']) rotation.current += rotSpeed * delta;
    if (keys.current['KeyD'] || keys.current['ArrowRight']) rotation.current -= rotSpeed * delta;

    direction.current.set(0, 0, 0);
    if (keys.current['KeyW'] || keys.current['ArrowUp']) direction.current.z = -1;
    if (keys.current['KeyS'] || keys.current['ArrowDown']) direction.current.z = 1;

    if (direction.current.length() > 0) {
      direction.current.normalize();
      direction.current.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation.current);

      velocity.current.x = direction.current.x * speed * delta;
      velocity.current.z = direction.current.z * speed * delta;

      camera.position.x += velocity.current.x;
      camera.position.z += velocity.current.z;

      camera.position.x = Math.max(-bounds, Math.min(bounds, camera.position.x));
      camera.position.z = Math.max(-bounds, Math.min(bounds, camera.position.z));
    }

    camera.position.y = cameraY;
    camera.rotation.y = rotation.current;

    movePlayer(camera.position.x, camera.position.z);

    // Chapter triggers (only in forest — water/fire)
    if (gamePhase === 'exploring') {
      const state = useGameStore.getState();
      const currentElement = state.statueOrder[state.currentStatueIndex];

      // Water: when animals are migrating and player reaches x>36 near pool → dive
      if (currentElement === 'water' && state.animalsMigrating && camera.position.x > 36) {
        state.triggerTransition('diving');
      }

      // Fire: detect proximity to stones at position (0, 18)
      if (currentElement === 'fire') {
        const stoneDist = Math.sqrt(camera.position.x ** 2 + (camera.position.z - 18) ** 2);
        state.setNearStones(stoneDist < 4);
      }
    }
  });

  useEffect(() => {
    const config = worldConfigs[gamePhase] ?? worldConfigs.exploring;
    if (gamePhase === 'spark_follow') {
      camera.position.set(0, config.cameraY, 15);
      camera.rotation.set(0, Math.PI, 0);
      rotation.current = Math.PI;
    } else if (gamePhase === 'exploring_madurai') {
      camera.position.set(0, config.cameraY, 24);
      camera.rotation.set(0, 0, 0);
      rotation.current = 0;
    } else if (gamePhase === 'exploring_air') {
      camera.position.set(0, config.cameraY, 12);
      camera.rotation.set(0, 0, 0);
      rotation.current = 0;
    } else if (gamePhase === 'exploring_earth') {
      camera.position.set(0, config.cameraY, 8);
      camera.rotation.set(0, 0, 0);
      rotation.current = 0;
    } else if (gamePhase === 'exploring_ether') {
      camera.position.set(0, config.cameraY, 6);
      camera.rotation.set(0, 0, 0);
      rotation.current = 0;
    } else if (gamePhase === 'exploring') {
      const { playerPosition } = useGameStore.getState();
      camera.position.set(playerPosition.x || 0, config.cameraY, playerPosition.z || 4);
      camera.rotation.set(0, 0, 0);
      rotation.current = 0;
    }
  }, [camera, gamePhase]);

  return null;
}
