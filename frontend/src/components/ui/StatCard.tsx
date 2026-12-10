import React from 'react';
import { motion } from 'framer-motion';

interface Props {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  sublabel?: string;
  accent?: string;
}

export const StatCard: React.FC<Props> = ({ label, value, icon, sublabel }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    whileHover={{ y: -2 }}
    transition={{ duration: 0.25 }}
    className="relative overflow-hidden luxury-card luxury-card-hover p-5 flex items-start justify-between gap-4 group"
  >
    <div className="absolute -right-10 -top-10 w-28 h-28 bg-purple-600/10 rounded-full blur-2xl group-hover:bg-purple-600/20 transition-colors pointer-events-none" />
    <div className="relative">
      <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-400 font-semibold">{label}</p>
      <p className="text-2xl sm:text-3xl font-display font-bold text-white mt-2 tracking-tight">{value}</p>
      {sublabel && (
        <p className="text-xs text-purple-300/90 mt-1.5 inline-flex items-center gap-1.5">{sublabel}</p>
      )}
    </div>
    <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600/25 to-violet-900/30 border border-purple-500/30 flex items-center justify-center text-purple-300 shrink-0 shadow-glow">
      {icon}
    </div>
  </motion.div>
);
