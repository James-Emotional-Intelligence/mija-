import React from 'react';

interface SurfaceCardProps {
  children: React.ReactNode;
  variant?: 'default' | 'muted' | 'interactive';
  className?: string;
  onClick?: () => void;
  title?: string;
}

export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  children,
  variant = 'default',
  className = '',
  onClick,
  title,
}) => {
  const baseClasses = "rounded-2xl border transition-all duration-200";
  
  const variantClasses = {
    default: "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 shadow-sm",
    muted: "bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800/80 text-slate-700 dark:text-slate-400",
    interactive: "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 shadow-sm hover:border-brand-blue dark:hover:border-brand-blue hover:shadow-md cursor-pointer",
  };

  const Component = onClick ? 'button' : 'div';

  return (
    <Component
      onClick={onClick}
      title={title}
      className={`${baseClasses} ${variantClasses[variant]} ${className} ${onClick ? 'w-full text-left focus:outline-none' : ''}`}
    >
      {children}
    </Component>
  );
};
