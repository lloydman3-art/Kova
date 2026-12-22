import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { BRACKET_PATH } from '../lib/constants';

interface SplashScreenProps {
  accent: string;
  onFinish: () => void;
}

export function SplashScreen({ accent, onFinish }: SplashScreenProps) {
  useEffect(() => {
    const timer = window.setTimeout(onFinish, 1380);
    return () => window.clearTimeout(timer);
  }, [onFinish]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#050607] text-white"
      style={{ pointerEvents: 'auto' }}
    >
      {/* Subtle radial glow behind logo */}
      <motion.div
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 0.45, scale: 1.15 }}
        transition={{ duration: 0.9, ease: 'easeOut' }}
        className="pointer-events-none absolute h-64 w-64 rounded-full blur-3xl"
        style={{ background: accent }}
      />

      <div className="relative flex flex-col items-center gap-6">
        <svg viewBox="0 0 120 120" width="96" height="96" aria-label="Chargement KOVA">
          {/* Top-left bracket converging */}
          <motion.path
            d={BRACKET_PATH}
            fill="#FFFFFF"
            initial={{ x: -24, y: 24, opacity: 0 }}
            animate={{ x: -2.5, y: 2.5, opacity: 1 }}
            transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
          />
          {/* Bottom-right bracket converging */}
          <motion.g
            initial={{ x: 24, y: -24, opacity: 0 }}
            animate={{ x: 2.5, y: -2.5, opacity: 1 }}
            transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
          >
            <path d={BRACKET_PATH} transform="rotate(180 60 60)" fill="#FFFFFF" />
          </motion.g>
          {/* Central 45deg core igniting */}
          <motion.rect
            x="43"
            y="54"
            width="34"
            height="12"
            rx="6"
            transform="rotate(-45 60 60)"
            fill={accent}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.42, duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
            style={{
              transformOrigin: '60px 60px',
              filter: `drop-shadow(0 0 10px ${accent})`,
            }}
          />
        </svg>

        <motion.div
          initial={{ opacity: 0, y: 12, letterSpacing: '0.45em' }}
          animate={{ opacity: 1, y: 0, letterSpacing: '0.28em' }}
          transition={{ delay: 0.5, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-2xl font-bold text-white pl-[0.28em]"
        >
          KOVA
        </motion.div>
      </div>
    </motion.div>
  );
}
