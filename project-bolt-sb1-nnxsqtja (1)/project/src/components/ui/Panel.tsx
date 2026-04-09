import { ReactNode } from 'react';

interface PanelProps {
  title?: string;
  children: ReactNode;
  className?: string;
  accent?: 'cyan' | 'green' | 'amber';
  noPad?: boolean;
}

export default function Panel({ title, children, className = '', accent = 'cyan', noPad }: PanelProps) {
  const accentColors = {
    cyan: 'border-cyan-500/30 shadow-cyan-900/20',
    green: 'border-emerald-500/30 shadow-emerald-900/20',
    amber: 'border-amber-500/30 shadow-amber-900/20',
  };
  const titleColors = {
    cyan: 'text-cyan-400 border-cyan-500/30',
    green: 'text-emerald-400 border-emerald-500/30',
    amber: 'text-amber-400 border-amber-500/30',
  };

  return (
    <div className={`bg-slate-900/80 backdrop-blur border rounded-xl shadow-lg ${accentColors[accent]} ${className}`}>
      {title && (
        <div className={`px-4 py-2.5 border-b text-sm font-semibold tracking-wide ${titleColors[accent]}`}>
          {title}
        </div>
      )}
      <div className={noPad ? '' : 'p-4'}>
        {children}
      </div>
    </div>
  );
}
