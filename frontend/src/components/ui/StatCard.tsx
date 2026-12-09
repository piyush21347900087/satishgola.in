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
    className="luxury-card p-5 flex items-start justify-between gap-4"
  >
    <div>
      <p className="text-xs uppercase tracking-wider text-zinc-400 font-medium">{label}</p>
      <p className="text-2xl sm:text-3xl font-display font-bold text-white mt-1.5">{value}</p>
      {sublabel && <p className="text-xs text-purple-400 mt-1">{sublabel}</p>}
    </div>
    <div className="w-11 h-11 rounded-xl bg-purple-600/15 border border-purple-500/25 flex items-center justify-center text-purple-400 shrink-0">
      {icon}
    </div>
  </motion.div>
);
