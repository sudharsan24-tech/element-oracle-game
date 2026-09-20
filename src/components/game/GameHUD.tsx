import { motion } from 'framer-motion';
import { useGameStore } from '@/store/gameStore';
import { statueRiddles } from '@/data/questions';

const worldHints: Record<string, { title: string; hint: string; color: string }> = {
  exploring_air: {
    title: '💨 The Hilltop Temple',
    hint: 'Let the fluttering banners and flowing wind guide you forward to the Air Statue.',
    color: 'hsl(200 60% 70%)',
  },
  exploring_earth: {
    title: '🌿 Manimekalai Realm',
    hint: 'Follow the glowing footprints and ancient oil lamps north to the Earth Statue.',
    color: 'hsl(40 70% 55%)',
  },
  exploring_ether: {
    title: '✦ The Cosmic Void',
    hint: 'Approach the three floating wisdom rings to awaken them. Then seek the Ether Statue at the center.',
    color: 'hsl(280 60% 70%)',
  },
  exploring_madurai: {
    title: '🔥 Madurai — The Burning City',
    hint: 'Roam the ancient burning streets toward the central palace where the Fire Statue stands.',
    color: 'hsl(25 90% 60%)',
  },
  spark_follow: {
    title: '🔥 The Living Spark',
    hint: 'Follow the living spark south through the transforming forest into the ancient gate.',
    color: 'hsl(25 90% 60%)',
  },
};

export function GameHUD() {
  const {
    gamePhase,
    currentStatueIndex,
    statueOrder,
    statueProgress,
    playerPosition,
    animalsMigrating,
    nearStones,
    earthCluesTouched,
    earthShrineRestored,
  } = useGameStore();

  const isExploring =
    gamePhase === 'exploring' ||
    gamePhase === 'exploring_underwater' ||
    gamePhase === 'exploring_madurai' ||
    gamePhase === 'exploring_air' ||
    gamePhase === 'exploring_earth' ||
    gamePhase === 'exploring_ether' ||
    gamePhase === 'spark_follow';

  if (!isExploring) return null;

  const currentElement = statueOrder[currentStatueIndex];
  const riddle = statueRiddles[currentElement];
  const completedCount = Object.values(statueProgress).filter(s => s.completed).length;

  const showMigrationHint = currentElement === 'water' && animalsMigrating && gamePhase === 'exploring';
  const showStoneHint = currentElement === 'fire' && nearStones && gamePhase === 'exploring';
  const worldHint = worldHints[gamePhase];
  const etherNodesLit = Math.min(earthCluesTouched, 3);

  // Dynamic forest discovery messages
  let forestDiscoveryHint: { title: string; hint: string; color: string } | null = null;
  if (gamePhase === 'exploring') {
    if (currentElement === 'air') {
      forestDiscoveryHint = playerPosition.x < -14
        ? {
            title: '💨 The Broken Sky-Bridge',
            hint: 'A vast abyss lies ahead. Watch the drifting leaves and wind—trust what you cannot see to cross.',
            color: 'hsl(200 60% 70%)',
          }
        : {
            title: '💨 Seek the Western Edge',
            hint: 'Head west across the forest to discover the ancient broken bridge.',
            color: 'hsl(200 60% 70%)',
          };
    } else if (currentElement === 'earth') {
      forestDiscoveryHint = playerPosition.z < -14
        ? {
            title: '🌿 Ancient Community Settlement',
            hint: earthShrineRestored
              ? 'The earth conduit is restored! Step through the glowing northern archway.'
              : 'Read the land. Approach the sacred stone altar and press E to restore the conduit.',
            color: 'hsl(40 70% 55%)',
          }
        : {
            title: '🌿 Read the Land',
            hint: 'Follow the disturbed ground, exposed roots, and footprints north into the forest.',
            color: 'hsl(40 70% 55%)',
          };
    } else if (currentElement === 'ether') {
      forestDiscoveryHint = {
        title: '✨ Sacred Center of Silence',
        hint: 'Three ancient statues wait in the clearing. Approach each one to reveal its timeless verse.',
        color: 'hsl(280 60% 70%)',
      };
    }
  }

  return (
    <div className="fixed inset-0 z-30 pointer-events-none">
      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 p-4">
        <div className="flex items-center justify-between">
          <div className="flex gap-2 pointer-events-auto">
            {statueOrder.map((element, index) => {
              const completed = statueProgress[element].completed;
              const isCurrent = index === currentStatueIndex;

              return (
                <motion.div
                  key={element}
                  className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center
                             border-2 transition-all duration-300 glass-panel
                             ${completed
                               ? `border-primary bg-primary/20`
                               : isCurrent
                                 ? 'border-primary pulse-glow'
                                 : 'border-border opacity-40'
                             }`}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <ElementEmoji element={element} completed={completed} />
                </motion.div>
              );
            })}
          </div>

          <div className="glass-panel px-3.5 py-1.5 rounded-xl">
            <span className="text-xs font-display text-muted-foreground">
              Elements Harmonized: {completedCount}/5
            </span>
          </div>
        </div>
      </div>

      {/* World-specific contextual floating guidance banner */}
      <motion.div
        className="absolute bottom-16 sm:bottom-20 left-1/2 transform -translate-x-1/2 max-w-md w-[90%] px-2"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        key={gamePhase + currentElement + (showMigrationHint ? '-migrate' : '') + (showStoneHint ? '-stones' : '') + (forestDiscoveryHint?.title || '')}
      >
        <div className="glass-panel p-3 sm:p-4 rounded-xl text-center bg-slate-950/70 border border-white/10 shadow-lg">
          {showStoneHint ? (
            <>
              <p className="text-xs font-display font-semibold mb-1" style={{ color: 'hsl(25 80% 55%)' }}>🪨 Ancient Stones</p>
              <p className="text-xs sm:text-sm text-gray-200 font-body italic">
                "Press E to pick up the stones and strike them together!"
              </p>
            </>
          ) : showMigrationHint ? (
            <>
              <p className="text-xs font-display font-semibold mb-1" style={{ color: 'hsl(200 70% 60%)' }}>🦌 Animals on the Move</p>
              <p className="text-xs sm:text-sm text-gray-200 font-body italic">
                "All creatures head east toward the pool... Follow them into the water."
              </p>
            </>
          ) : forestDiscoveryHint ? (
            <>
              <p className="text-xs font-display font-semibold mb-1" style={{ color: forestDiscoveryHint.color }}>{forestDiscoveryHint.title}</p>
              <p className="text-xs sm:text-sm text-gray-200 font-body italic">
                "{forestDiscoveryHint.hint}"
              </p>
            </>
          ) : worldHint ? (
            <>
              <p className="text-xs font-display font-semibold mb-1" style={{ color: worldHint.color }}>{worldHint.title}</p>
              <p className="text-xs sm:text-sm text-gray-200 font-body italic">
                "{worldHint.hint}"
              </p>
              {gamePhase === 'exploring_ether' && (
                <p className="text-[11px] mt-1 text-purple-300">
                  ✦ Wisdom Rings Awakened: {etherNodesLit} / 3
                </p>
              )}
            </>
          ) : (
            <>
              <p className="text-xs text-primary font-display font-semibold mb-1">🧭 Guidance</p>
              <p className="text-xs sm:text-sm text-gray-200 font-body italic">
                "{riddle}"
              </p>
            </>
          )}
        </div>
      </motion.div>

      {/* Controls reminder */}
      <div className="absolute bottom-4 left-4">
        <div className="glass-panel px-3.5 py-1.5 rounded-lg text-[11px] text-muted-foreground font-body">
          <div className="flex items-center gap-2">
            <span>WASD / Arrows to move</span>
            <span>•</span>
            <span>
              {gamePhase === 'exploring' && currentElement === 'fire' && nearStones
                ? 'E to rub stones'
                : gamePhase === 'exploring' && currentElement === 'earth' && playerPosition.z < -20
                ? 'E to restore altar'
                : 'Follow the signs'}
            </span>
          </div>
        </div>
      </div>

      {/* Mini compass */}
      <div className="absolute bottom-4 right-4">
        <div className="glass-panel p-2.5 rounded-full">
          <Compass playerX={playerPosition.x} playerZ={playerPosition.z} />
        </div>
      </div>
    </div>
  );
}

function ElementEmoji({ element, completed }: { element: string; completed: boolean }) {
  const emojis: Record<string, string> = {
    water: '💧', fire: '🔥', air: '💨', earth: '🌍', ether: '✨',
  };
  return (
    <span className={`text-xl ${completed ? '' : 'opacity-50 grayscale'}`}>
      {emojis[element]}
    </span>
  );
}

function Compass({ playerX, playerZ }: { playerX: number; playerZ: number }) {
  const angle = Math.atan2(-playerZ, -playerX) * (180 / Math.PI) + 90;
  return (
    <div className="w-10 h-10 relative">
      <div className="absolute inset-0 rounded-full border border-border" />
      <motion.div
        className="absolute inset-0 flex items-center justify-center"
        style={{ rotate: angle }}
      >
        <div className="w-0 h-0 border-l-4 border-r-4 border-b-8 border-l-transparent border-r-transparent border-b-primary" />
      </motion.div>
      <span className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">N</span>
    </div>
  );
}
