import { Atom, FlaskConical, BookOpen, LayoutDashboard } from 'lucide-react';

interface HeaderProps {
  activeSection: 'home' | 'simulator' | 'theory';
  onNavigate: (section: 'home' | 'simulator' | 'theory') => void;
}

export default function Header({ activeSection, onNavigate }: HeaderProps) {
  const navItems = [
    { id: 'home' as const, label: 'Home', icon: LayoutDashboard },
    { id: 'simulator' as const, label: 'Simulator', icon: FlaskConical },
    { id: 'theory' as const, label: 'Theory', icon: BookOpen },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-slate-950/90 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-screen-2xl mx-auto px-4 h-14 flex items-center justify-between">
        <button onClick={() => onNavigate('home')} className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
            <Atom size={18} className="text-white" />
          </div>
          <div>
            <div className="text-sm font-bold text-white tracking-tight leading-none">QuantumLab Pro</div>
            <div className="text-[10px] text-slate-500 leading-none mt-0.5">Schrödinger Equation Simulator</div>
          </div>
        </button>

        <nav className="flex items-center gap-1">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all ${
                activeSection === id
                  ? 'bg-cyan-900/40 text-cyan-400 border border-cyan-800'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Icon size={14} />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-1.5 bg-slate-800/60 rounded-lg px-3 py-1.5 border border-slate-700">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-slate-400 font-mono">WebGL · TypeScript · React</span>
          </div>
        </div>
      </div>
    </header>
  );
}
