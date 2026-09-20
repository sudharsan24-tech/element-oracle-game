import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/store/gameStore';

export function StoneRubbingInteraction() {
  const { gamePhase } = useGameStore();
  const [rubProgress, setRubProgress] = useState(0);
  const [sparks, setSparks] = useState<{ id: number; x: number; y: number }[]>([]);
  const [ignited, setIgnited] = useState(false);
  const lastMousePos = useRef<{ x: number; y: number } | null>(null);
  const sparkIdRef = useRef(0);
  const isRubbing = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isActive = gamePhase === 'stone_rubbing';

  // Reset on activation
  useEffect(() => {
    if (isActive) {
      setRubProgress(0);
      setSparks([]);
      setIgnited(false);
      lastMousePos.current = null;
    }
  }, [isActive]);

  // When ignited, transition after a delay
  useEffect(() => {
    if (ignited) {
      const timer = setTimeout(() => {
        useGameStore.setState({
          gamePhase: 'spark_follow',
          sparkActive: true,
          sparkPosition: { x: 0, z: 18 },
          playerPosition: { x: 0, z: 15 },
        });
      }, 2200);
      return () => clearTimeout(timer);
    }
  }, [ignited]);

  const handleMouseDown = useCallback(() => {
    isRubbing.current = true;
  }, []);

  const handleMouseUp = useCallback(() => {
    isRubbing.current = false;
    lastMousePos.current = null;
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isRubbing.current || ignited) return;

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (lastMousePos.current) {
      const dx = x - lastMousePos.current.x;
      const dy = y - lastMousePos.current.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > 5) {
        // Each rub movement adds progress
        setRubProgress(prev => {
          const next = Math.min(prev + dist * 0.003, 1);
          if (next >= 1 && !ignited) {
            setIgnited(true);
          }
          return next;
        });

        // Spawn sparks near the stones (center of screen)
        const sparkCount = Math.ceil(dist / 15);
        const newSparks = Array.from({ length: sparkCount }, () => ({
          id: sparkIdRef.current++,
          x: rect.width / 2 + (Math.random() - 0.5) * 60,
          y: rect.height / 2 + (Math.random() - 0.5) * 40 - 20,
        }));
        setSparks(prev => [...prev.slice(-40), ...newSparks]);
      }
    }

    lastMousePos.current = { x, y };
  }, [ignited]);

  // Touch support
  const handleTouchStart = useCallback(() => {
    isRubbing.current = true;
  }, []);

  const handleTouchEnd = useCallback(() => {
    isRubbing.current = false;
    lastMousePos.current = null;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isRubbing.current || ignited) return;
    const touch = e.touches[0];
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    if (lastMousePos.current) {
      const dx = x - lastMousePos.current.x;
      const dy = y - lastMousePos.current.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > 5) {
        setRubProgress(prev => {
          const next = Math.min(prev + dist * 0.003, 1);
          if (next >= 1 && !ignited) setIgnited(true);
          return next;
        });

        const sparkCount = Math.ceil(dist / 15);
        const newSparks = Array.from({ length: sparkCount }, () => ({
          id: sparkIdRef.current++,
          x: rect.width / 2 + (Math.random() - 0.5) * 60,
          y: rect.height / 2 + (Math.random() - 0.5) * 40 - 20,
        }));
        setSparks(prev => [...prev.slice(-40), ...newSparks]);
      }
    }

    lastMousePos.current = { x, y };
  }, [ignited]);

  if (!isActive) return null;

  const glowIntensity = rubProgress;
  const stoneShake = rubProgress > 0.1 ? rubProgress * 3 : 0;

  return (
    <AnimatePresence>
      <motion.div
        ref={containerRef}
        className="fixed inset-0 z-50 cursor-grab active:cursor-grabbing select-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchMove={handleTouchMove}
        style={{
          background: ignited
            ? `radial-gradient(circle at 50% 50%, hsl(25 100% 30% / 0.9), hsl(0 0% 3%) 70%)`
            : `radial-gradient(circle at 50% 60%, hsl(160 15% ${6 + glowIntensity * 8}%), hsl(160 10% 4%) 70%)`,
        }}
      >
        {/* Ground / forest floor fading in darkness */}
        <div className="absolute inset-0" style={{
          background: `linear-gradient(180deg, transparent 40%, hsl(160 10% ${4 + glowIntensity * 3}%) 100%)`,
        }} />

        {/* The two stones - center of screen */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          {/* Left stone */}
          <motion.div
            className="absolute -left-12 -top-4"
            animate={{
              x: isRubbing.current ? [0, stoneShake, -stoneShake, 0] : 0,
              rotate: isRubbing.current ? [-2, 2, -2] : 0,
            }}
            transition={{ duration: 0.1, repeat: Infinity }}
          >
            <div
              className="w-20 h-14 rounded-lg"
              style={{
                background: `linear-gradient(135deg, hsl(30 15% 25%), hsl(25 10% 18%))`,
                boxShadow: glowIntensity > 0.3
                  ? `0 0 ${glowIntensity * 30}px hsl(25 100% 50% / ${glowIntensity * 0.5})`
                  : 'none',
              }}
            />
          </motion.div>

          {/* Right stone */}
          <motion.div
            className="absolute -right-12 -top-4"
            animate={{
              x: isRubbing.current ? [0, -stoneShake, stoneShake, 0] : 0,
              rotate: isRubbing.current ? [2, -2, 2] : 0,
            }}
            transition={{ duration: 0.1, repeat: Infinity }}
          >
            <div
              className="w-20 h-14 rounded-lg"
              style={{
                background: `linear-gradient(225deg, hsl(28 12% 22%), hsl(20 8% 16%))`,
                boxShadow: glowIntensity > 0.3
                  ? `0 0 ${glowIntensity * 30}px hsl(25 100% 50% / ${glowIntensity * 0.5})`
                  : 'none',
              }}
            />
          </motion.div>

          {/* Contact point glow */}
          {rubProgress > 0.05 && (
            <motion.div
              className="absolute top-1 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full"
              animate={{ scale: [0.8, 1.2, 0.8], opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 0.3, repeat: Infinity }}
              style={{
                background: `radial-gradient(circle, hsl(35 100% ${50 + rubProgress * 20}%), transparent)`,
                width: `${8 + rubProgress * 30}px`,
                height: `${8 + rubProgress * 30}px`,
              }}
            />
          )}
        </div>

        {/* Sparks */}
        {sparks.map(spark => (
          <motion.div
            key={spark.id}
            className="absolute rounded-full pointer-events-none"
            style={{
              left: spark.x,
              top: spark.y,
              width: 3 + Math.random() * 4,
              height: 3 + Math.random() * 4,
              background: `hsl(${25 + Math.random() * 20} 100% ${55 + Math.random() * 30}%)`,
              boxShadow: `0 0 6px hsl(35 100% 60%)`,
            }}
            initial={{ scale: 1, opacity: 1 }}
            animate={{
              y: -(30 + Math.random() * 80),
              x: (Math.random() - 0.5) * 100,
              opacity: 0,
              scale: 0,
            }}
            transition={{ duration: 0.4 + Math.random() * 0.4, ease: 'easeOut' }}
            onAnimationComplete={() => {
              setSparks(prev => prev.filter(s => s.id !== spark.id));
            }}
          />
        ))}

        {/* Fire ignition flash */}
        {ignited && (
          <motion.div
            className="absolute inset-0 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.8, 0.4] }}
            transition={{ duration: 1.5 }}
            style={{
              background: `radial-gradient(circle at 50% 50%, hsl(25 100% 55% / 0.6), hsl(15 100% 30% / 0.3) 40%, transparent 70%)`,
            }}
          />
        )}

        {/* Fire wall expanding on ignition */}
        {ignited && (
          <motion.div
            className="absolute inset-0 pointer-events-none"
            initial={{ opacity: 0, scale: 0.1 }}
            animate={{ opacity: 1, scale: 3 }}
            transition={{ duration: 2, ease: 'easeIn' }}
            style={{
              background: `radial-gradient(circle, hsl(20 100% 50% / 0.8), hsl(35 90% 40% / 0.4) 30%, transparent 50%)`,
              transformOrigin: '50% 50%',
            }}
          />
        )}

        {/* Progress bar */}
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 w-64">
          <div className="h-1.5 rounded-full overflow-hidden" style={{
            background: `hsl(25 20% 15%)`,
          }}>
            <motion.div
              className="h-full rounded-full"
              style={{
                width: `${rubProgress * 100}%`,
                background: `linear-gradient(90deg, hsl(35 80% 40%), hsl(20 100% 55%))`,
                boxShadow: rubProgress > 0.5 ? `0 0 10px hsl(25 100% 50% / 0.5)` : 'none',
              }}
            />
          </div>
        </div>

        {/* Instructions */}
        <motion.div
          className="absolute bottom-32 left-1/2 -translate-x-1/2 text-center"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: ignited ? 0 : 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <p className="text-lg font-display" style={{ color: 'hsl(35 70% 60%)' }}>
            {rubProgress < 0.1
              ? 'Click and drag to rub the stones together'
              : rubProgress < 0.5
              ? 'Keep rubbing... sparks are forming!'
              : rubProgress < 0.9
              ? 'Almost there... the heat is building!'
              : 'The fire is catching!'}
          </p>
        </motion.div>

        {/* Ignition text */}
        {ignited && (
          <motion.div
            className="absolute top-1/3 left-1/2 -translate-x-1/2 text-center"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, duration: 0.8 }}
          >
            <p className="text-3xl md:text-4xl font-display" style={{
              color: 'hsl(25 95% 60%)',
              textShadow: '0 0 40px hsl(25 100% 50% / 0.8)',
            }}>
              The ancient fire awakens...
            </p>
          </motion.div>
        )}

        {/* Ambient ember particles when progress is high */}
        {rubProgress > 0.4 && !ignited && (
          <>
            {Array.from({ length: Math.floor(rubProgress * 15) }, (_, i) => (
              <motion.div
                key={`ember-${i}`}
                className="absolute rounded-full pointer-events-none"
                style={{
                  left: `${40 + Math.random() * 20}%`,
                  bottom: '45%',
                  width: 2,
                  height: 2,
                  background: `hsl(${30 + Math.random() * 15} 100% ${60 + Math.random() * 20}%)`,
                }}
                animate={{
                  y: [0, -(40 + Math.random() * 60)],
                  x: [(Math.random() - 0.5) * 40],
                  opacity: [0.8, 0],
                }}
                transition={{
                  duration: 1 + Math.random(),
                  repeat: Infinity,
                  delay: Math.random() * 2,
                }}
              />
            ))}
          </>
        )}
      </motion.div>
    </AnimatePresence>
  );
}


