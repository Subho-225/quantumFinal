import { useState } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import TheorySection from './components/TheorySection';
import Solver1DPanel from './components/simulation/Solver1DPanel';
import Solver2DPanel from './components/simulation/Solver2DPanel';
import TunnelingPanel from './components/simulation/TunnelingPanel';
import MOSFETPanel from './components/simulation/MOSFETPanel';
import { Atom, Grid2x2, Zap, Cpu } from 'lucide-react';

type Section = 'home' | 'simulator' | 'theory';
type SimTab = '1d' | '2d' | 'tunneling' | 'mosfet';

const SIM_TABS: { id: SimTab; label: string; icon: typeof Atom; desc: string }[] = [
  { id: '1d', label: '1D Solver', icon: Atom, desc: 'Time-Independent Schrödinger' },
  { id: '2d', label: '2D Solver', icon: Grid2x2, desc: 'Sparse Hamiltonian + Lanczos' },
  { id: 'tunneling', label: 'Tunneling', icon: Zap, desc: 'TDSE Crank-Nicolson' },
  { id: 'mosfet', label: 'MOSFET', icon: Cpu, desc: 'Triangular Well Subbands' },
];

export default function App() {
  const [section, setSection] = useState<Section>('home');
  const [activeTab, setActiveTab] = useState<SimTab>('1d');

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Header activeSection={section} onNavigate={s => setSection(s)} />

      <main className="pt-14">
        {section === 'home' && (
          <>
            <Hero onEnter={() => setSection('simulator')} />
            <TheorySection />
          </>
        )}

        {section === 'simulator' && (
          <div className="max-w-screen-2xl mx-auto px-4 py-6">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-white mb-1">Simulation Dashboard</h1>
              <p className="text-slate-500 text-sm">
                Solve the Schrödinger equation numerically for various quantum systems
              </p>
            </div>

            <div className="flex flex-wrap gap-2 mb-6">
              {SIM_TABS.map(tab => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm transition-all ${
                      activeTab === tab.id
                        ? 'bg-cyan-900/40 border-cyan-500/70 text-cyan-300 shadow-lg shadow-cyan-900/20'
                        : 'bg-slate-900/60 border-slate-700/50 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                    }`}
                  >
                    <Icon size={15} />
                    <div className="text-left">
                      <div className="font-medium leading-none">{tab.label}</div>
                      <div className="text-[10px] opacity-60 mt-0.5 hidden sm:block">{tab.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div>
              {activeTab === '1d' && <Solver1DPanel />}
              {activeTab === '2d' && <Solver2DPanel />}
              {activeTab === 'tunneling' && <TunnelingPanel />}
              {activeTab === 'mosfet' && <MOSFETPanel />}
            </div>
          </div>
        )}

        {section === 'theory' && <TheorySection />}
      </main>

      <footer className="border-t border-slate-800/50 mt-12 py-6 px-4 text-center">
        <div className="text-xs text-slate-600">
          QuantumLab Pro · React + TypeScript · Finite Difference · Lanczos · Crank-Nicolson
        </div>
        <div className="text-[11px] text-slate-700 mt-1 italic">
          "Simulating Quantum Physics Inside the Smallest Transistors on Earth"
        </div>
      </footer>
    </div>
  );
}
