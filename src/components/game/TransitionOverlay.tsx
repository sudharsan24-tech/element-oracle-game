import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/store/gameStore';

export function TransitionOverlay() {
  const { gamePhase, transitionType, enterWorld } = useGameStore();
  const [progress, setProgress] = useState(0);

  const isActive = gamePhase === 'transition' && transitionType != null;

  useEffect(() => {
    if (!isActive) {
      setProgress(0);
      return;
    }

    const duration = transitionType === 'diving' ? 3500 : 2800;
    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const p = Math.min(elapsed / duration, 1);
      setProgress(p);
      if (p >= 1) {
        clearInterval(interval);
        if (transitionType === 'diving') enterWorld('exploring_underwater');
        else if (transitionType === 'fire_gate') enterWorld('exploring_madurai');
        else if (transitionType === 'wind_lift') enterWorld('exploring_air');
        else if (transitionType === 'earth_descent') enterWorld('exploring_earth');
        else if (transitionType === 'ether_ascend') enterWorld('exploring_ether');
      }
    }, 30);

    return () => clearInterval(interval);
  }, [isActive, transitionType, enterWorld]);

  if (!isActive) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
      >
        {transitionType === 'diving'        && <DivingTransition progress={progress} />}
        {transitionType === 'fire_gate'     && <FireGateTransition progress={progress} />}
        {transitionType === 'wind_lift'     && <WindTransition progress={progress} />}
        {transitionType === 'earth_descent' && <EarthTransition progress={progress} />}
        {transitionType === 'ether_ascend'  && <EtherTransition progress={progress} />}
      </motion.div>
    </AnimatePresence>
  );
}

function DivingTransition({ progress }: { progress: number }) {
  return (
    <div className="relative w-full h-full">
      <motion.div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(180deg, 
            hsl(210 ${30 + progress * 30}% ${15 - progress * 10}%) 0%, 
            hsl(220 ${40 + progress * 20}% ${8 - progress * 5}%) 50%, 
            hsl(230 60% 4%) 100%)`,
        }}
      />
      {[...Array(30)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full border border-blue-400/30"
          style={{
            width: `${4 + Math.random() * 10}px`,
            height: `${4 + Math.random() * 10}px`,
            left: `${Math.random() * 100}%`,
            background: `hsl(200 80% 55% / 0.1)`,
          }}
          initial={{ bottom: `${Math.random() * 30}%`, opacity: 0 }}
          animate={{ bottom: '110%', opacity: [0, 0.6, 0], x: [0, Math.random() * 30 - 15, 0] }}
          transition={{ duration: 3 + Math.random() * 2, repeat: Infinity, delay: Math.random() * 2 }}
        />
      ))}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
        <motion.p
          className="text-2xl md:text-3xl font-display"
          style={{ color: 'hsl(200 80% 60%)', textShadow: '0 0 30px hsl(200 80% 55% / 0.6)' }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          Descending into the depths...
        </motion.p>
        <div className="w-48 h-1 bg-blue-900/40 rounded-full overflow-hidden">
          <motion.div className="h-full rounded-full" style={{ width: `${progress * 100}%`, background: 'hsl(200 80% 60%)' }} />
        </div>
      </div>
    </div>
  );
}

function WindTransition({ progress }: { progress: number }) {
  return (
    <div className="relative w-full h-full" style={{
      background: `linear-gradient(180deg, hsl(200 30% ${8 + progress * 12}%), hsl(195 25% ${5 + progress * 8}%))`,
    }}>
      {[...Array(25)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            width: `${2 + Math.random() * 6}px`,
            height: `${1 + Math.random() * 3}px`,
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            background: `hsl(180 50% 70% / 0.5)`,
          }}
          animate={{ x: [0, 80 + Math.random() * 120], opacity: [0.8, 0] }}
          transition={{ duration: 0.8 + Math.random(), repeat: Infinity, delay: Math.random() * 1.5 }}
        />
      ))}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
        <motion.p className="text-2xl md:text-3xl font-display" style={{ color: 'hsl(180 50% 70%)', textShadow: '0 0 30px hsl(180 50% 65% / 0.6)' }}
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          Rising on the wind...
        </motion.p>
        <div className="w-48 h-1 rounded-full overflow-hidden" style={{ background: 'hsl(180 30% 20%)' }}>
          <motion.div className="h-full rounded-full" style={{ width: `${progress * 100}%`, background: 'hsl(180 50% 65%)' }} />
        </div>
      </div>
    </div>
  );
}

function EarthTransition({ progress }: { progress: number }) {
  return (
    <div className="relative w-full h-full" style={{
      background: `linear-gradient(180deg, hsl(30 20% ${10 - progress * 5}%), hsl(25 15% ${6 - progress * 3}%))`,
    }}>
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            width: `${3 + Math.random() * 8}px`,
            height: `${3 + Math.random() * 8}px`,
            left: `${Math.random() * 100}%`,
            background: `hsl(35 50% 30% / 0.6)`,
          }}
          initial={{ top: `${Math.random() * 100}%`, opacity: 0 }}
          animate={{ top: '110%', opacity: [0, 0.5, 0] }}
          transition={{ duration: 2 + Math.random() * 2, repeat: Infinity, delay: Math.random() * 2 }}
        />
      ))}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
        <motion.p className="text-2xl md:text-3xl font-display" style={{ color: 'hsl(35 70% 55%)', textShadow: '0 0 30px hsl(35 70% 50% / 0.6)' }}
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          Descending into the ancient earth...
        </motion.p>
        <div className="w-48 h-1 rounded-full overflow-hidden" style={{ background: 'hsl(30 20% 15%)' }}>
          <motion.div className="h-full rounded-full" style={{ width: `${progress * 100}%`, background: 'hsl(35 70% 50%)' }} />
        </div>
      </div>
    </div>
  );
}

function EtherTransition({ progress }: { progress: number }) {
  return (
    <div className="relative w-full h-full" style={{
      background: `radial-gradient(circle at 50% 50%, hsl(270 40% ${8 + progress * 10}%), hsl(260 30% ${4 + progress * 5}%) 60%, hsl(270 20% 3%) 100%)`,
    }}>
      {[...Array(30)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            width: `${2 + Math.random() * 5}px`,
            height: `${2 + Math.random() * 5}px`,
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            background: `hsl(270 60% 65% / 0.7)`,
          }}
          animate={{ scale: [0.5, 1.5, 0.5], opacity: [0.3, 0.9, 0.3] }}
          transition={{ duration: 1.5 + Math.random(), repeat: Infinity, delay: Math.random() * 2 }}
        />
      ))}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
        <motion.p className="text-2xl md:text-3xl font-display" style={{ color: 'hsl(270 60% 70%)', textShadow: '0 0 30px hsl(270 60% 65% / 0.7)' }}
          initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }}>
          Ascending beyond the veil...
        </motion.p>
        <div className="w-48 h-1 rounded-full overflow-hidden" style={{ background: 'hsl(270 20% 15%)' }}>
          <motion.div className="h-full rounded-full" style={{ width: `${progress * 100}%`, background: 'hsl(270 60% 65%)' }} />
        </div>
      </div>
    </div>
  );
}

function FireGateTransition({ progress }: { progress: number }) {
  return (
    <div
      className="relative w-full h-full"
      style={{
        background: `radial-gradient(circle at 50% 50%, hsl(25 100% ${12 + progress * 18}%), hsl(15 100% ${6 + progress * 8}%) 55%, hsl(5 100% 3%) 100%)`,
      }}
    >
      {[...Array(35)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            width: `${3 + Math.random() * 7}px`,
            height: `${3 + Math.random() * 7}px`,
            left: `${Math.random() * 100}%`,
            bottom: `${Math.random() * 40}%`,
            background: `hsl(${25 + Math.random() * 25} 100% ${55 + Math.random() * 25}%)`,
            boxShadow: '0 0 10px hsl(30 100% 50%)',
          }}
          animate={{
            y: [0, -(100 + Math.random() * 220)],
            x: [(Math.random() - 0.5) * 80],
            opacity: [1, 0],
            scale: [1, 0.2],
          }}
          transition={{
            duration: 1.2 + Math.random() * 1.5,
            repeat: Infinity,
            delay: Math.random() * 1,
          }}
        />
      ))}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
        <motion.p
          className="text-2xl md:text-3xl font-display text-center px-4"
          style={{
            color: 'hsl(25 95% 62%)',
            textShadow: '0 0 35px hsl(25 100% 50% / 0.8)',
          }}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          Crossing the Threshold of Fire...
        </motion.p>
        <motion.p
          className="text-sm font-body text-amber-200/80"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          Entering Madurai — The Burning City
        </motion.p>
        <div className="w-56 h-1.5 rounded-full overflow-hidden" style={{ background: 'hsl(20 40% 15%)' }}>
          <motion.div
            className="h-full rounded-full"
            style={{
              width: `${progress * 100}%`,
              background: 'linear-gradient(90deg, hsl(35 100% 50%), hsl(15 100% 55%))',
              boxShadow: '0 0 12px hsl(25 100% 50%)',
            }}
          />
        </div>
      </div>
    </div>
  );
}

