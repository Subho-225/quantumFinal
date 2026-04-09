import { ReactNode } from 'react';

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
  active?: boolean;
}

export default function Button({
  children, onClick, variant = 'primary', size = 'md',
  disabled, className = '', active
}: ButtonProps) {
  const base = 'font-medium rounded-lg transition-all duration-150 flex items-center justify-center gap-1.5 select-none';

  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
  };

  const variants = {
    primary: 'bg-cyan-600 hover:bg-cyan-500 text-white border border-cyan-500/50 shadow-lg shadow-cyan-900/30 disabled:opacity-40',
    secondary: 'bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600 disabled:opacity-40',
    danger: 'bg-red-900/60 hover:bg-red-800/70 text-red-300 border border-red-700/50 disabled:opacity-40',
    ghost: 'hover:bg-slate-700/50 text-slate-300 border border-transparent disabled:opacity-40',
  };

  const activeStyle = active ? 'ring-2 ring-cyan-400 ring-offset-1 ring-offset-slate-900' : '';

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${sizes[size]} ${variants[variant]} ${activeStyle} ${className}`}
    >
      {children}
    </button>
  );
}
