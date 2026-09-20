import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/store/gameStore';
import { VERIFIED_THIRUKKURALS } from '@/data/thirukkural';

export function ThirukkuralOverlay() {
  const { activeThirukkuralIndex, setActiveThirukkural, gamePhase } = useGameStore();

  if (gamePhase !== 'exploring' || activeThirukkuralIndex === null) {
    return null;
  }

  const kural = VERIFIED_THIRUKKURALS[activeThirukkuralIndex];
  if (!kural) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed top-20 left-1/2 -translate-x-1/2 z-40 max-w-lg w-[92%] pointer-events-auto"
        initial={{ opacity: 0, y: -15, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.96 }}
        transition={{ duration: 0.4 }}
      >
        <div className="glass-panel p-5 sm:p-6 rounded-2xl border border-purple-500/30 bg-slate-950/80 shadow-2xl backdrop-blur-xl relative overflow-hidden">
          {/* Subtle cosmic accent line */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-500 via-purple-500 to-amber-500" />

          {/* Header */}
          <div className="flex items-center justify-between mb-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-400 animate-ping" />
              <span className="font-display font-semibold tracking-wider text-purple-300 uppercase">
                திருக்குறள் #{kural.number} • {kural.chapterNameTamil}
              </span>
            </div>
            <button
              onClick={() => setActiveThirukkural(null)}
              className="text-gray-400 hover:text-white px-2 py-0.5 rounded text-sm transition-colors"
              title="Close inscription"
              aria-label="Close"
            >
              ✕
            </button>
          </div>

          {/* Tamil Verses */}
          <div className="my-3 p-3.5 rounded-xl bg-purple-950/30 border border-purple-500/20 text-center">
            <p className="font-serif text-base sm:text-lg text-purple-100 leading-relaxed tracking-wide whitespace-pre-line select-all">
              {kural.tamil}
            </p>
          </div>

          {/* Transliteration */}
          <p className="text-[11px] text-purple-300/70 italic text-center mb-2.5">
            "{kural.transliteration}"
          </p>

          {/* Translation */}
          <div className="border-t border-white/10 pt-2.5 text-center">
            <p className="text-xs sm:text-sm text-gray-200 leading-relaxed font-body">
              {kural.translation}
            </p>
            <span className="inline-block mt-2 text-[10px] uppercase tracking-widest text-purple-400/80">
              ✦ {kural.significance}
            </span>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
