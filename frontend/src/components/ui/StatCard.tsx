import React from 'react';
import { motion } from 'framer-motion';

interface Props {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  sublabel?: string;
}

export const StatCard: React.FC<Props> = ({ label, value, icon, sublabel }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    whileHover={{ y: -2 }}
    transition={{ duration: 0.25 }}
    className="relative overflow-hidden luxury-card luxury-card-hover p-5 flex items-start justify-between gap-4 group"
  >
    <div className="absolute -right-10 -top-10 w-28 h-28 bg-[#1137F8]/15 rounded-full blur-2xl group-hover:bg-[#1137F8]/25 transition-colors pointer-events-none" />
    <div className="relative">
      <p className="text-[11px] uppercase tracking-[0.16em] text-[#8C94A8] font-semibold">{label}</p>
      <p className="text-3xl sm:text-4xl font-display text-white mt-2 leading-none">{value}</p>
      {sublabel && <p className="text-xs text-[#DCE6FF]/80 mt-2">{sublabel}</p>}
    </div>
    <div className="relative w-12 h-12 rounded-2xl bg-[#1137F8]/20 border border-[#1137F8]/40 flex items-center justify-center text-[#4B6BF8] shrink-0">
      {icon}
    </div>
  </motion.div>
);
