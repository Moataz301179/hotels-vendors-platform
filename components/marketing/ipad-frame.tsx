"use client";

import { motion, AnimatePresence } from "framer-motion";

interface IPadFrameProps {
  children: React.ReactNode;
  accentColor: string;
}

export function IPadFrame({ children, accentColor }: IPadFrameProps) {
  return (
    <div className="relative mx-auto w-full max-w-[420px]">
      {/* iPad outer frame */}
      <div
        className="relative rounded-[28px] p-[10px]"
        style={{
          background: "linear-gradient(145deg, var(--hv-surface) 0%, var(--hv-surface) 100%)",
          boxShadow: "none",
        }}
      >
        {/* iPad camera notch */}
        <div className="absolute top-[18px] left-1/2 -translate-x-1/2 w-[8px] h-[8px] rounded-full z-10" style={{ backgroundColor: "var(--hv-canvas)", border: "1px solid var(--hv-border)" }} />
        {/* iPad screen bezel */}
        <div
          className="rounded-[18px] overflow-hidden relative"
          style={{ border: "1px solid var(--hv-border)" }}
        >
          {/* Screen content */}
          <div className="bg-[var(--hv-text-secondary)]">
            <AnimatePresence mode="wait">
              <motion.div
                key={accentColor}
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -8 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        {/* iPad home indicator */}
        <div className="absolute bottom-[6px] left-1/2 -translate-x-1/2 w-[60px] h-[3px] rounded-full" style={{ backgroundColor: "var(--hv-canvas)" }} />
      </div>
      {/* Reflection / glow underneath */}
      <div
        className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-[80%] h-[40px] rounded-full blur-[30px] pointer-events-none"
        style={{ background: `radial-gradient(ellipse, ${accentColor}10, transparent)` }}
      />
    </div>
  );
}
