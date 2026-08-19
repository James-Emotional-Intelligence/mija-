import React from 'react';
import { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  compact?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  compact = false,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25 }}
      className={`flex flex-col items-center justify-center text-center font-sans ${
        compact ? 'p-4 py-8' : 'p-6 sm:p-12 md:p-16 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl bg-slate-50/30 dark:bg-slate-900/10'
      }`}
    >
      <div className={`p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 mb-4 flex items-center justify-center transition-colors duration-200`}>
        <Icon className={compact ? 'h-6 w-6' : 'h-10 w-10'} />
      </div>
      <h3 className={`font-black text-slate-800 dark:text-slate-100 tracking-tight transition-colors duration-200 ${
        compact ? 'text-sm' : 'text-base sm:text-lg'
      }`}>
        {title}
      </h3>
      <p className={`text-slate-500 dark:text-slate-400 font-medium max-w-sm mx-auto mt-2 leading-relaxed transition-colors duration-200 ${
        compact ? 'text-[11px]' : 'text-xs sm:text-sm'
      }`}>
        {description}
      </p>
      {(action || secondaryAction) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 w-full sm:w-auto">
          {secondaryAction}
          {action}
        </div>
      )}
    </motion.div>
  );
};
