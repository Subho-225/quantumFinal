import { useState, useCallback, useEffect } from 'react';
import { solve1D, PotentialType, Solver1DResult } from '../../utils/solver1D';
import Canvas1D from '../visualization/Canvas1D';
import Panel from '../ui/Panel';
import Slider from '../ui/Slider';
import Button from '../ui/Button';

const POTENTIAL_OPTIONS: { value: PotentialType; label: string; desc: string }[] = [
  { value: 'infinite_well', label: 'Infinite Well', desc: 'Particle in a box' },
  { value: 'finite_well', label: 'Finite Well', desc: 'Bound states with penetration' },
  { value: 'harmonic', label: 'Harmonic Oscillator', desc: 'Quantum harmonic potential' },
];

export default function Solver1DPanel() {
  const [potentialType, setPotentialType] = useState<PotentialType>('infinite_well');
  const [effectiveMass, setEffectiveMass] = useState(0.067);
  const [wellWidth, setWellWidth] = useState(8);
  const [wellDepth, setWellDepth] = useState(1.5);
  const [harmonicOmega, setHarmonicOmega] = useState(0.4);
  const [numPoints, setNumPoints] = useState(200);
  const [numEigen, setNumEigen] = useState(5);
  const [selectedState, setSelectedState] = useState(0);
  const [showDensity, setShowDensity] = useState(false);
  const [showAllStates, setShowAllStates] = useState(true);
  const [result, setResult] = useState<Solver1DResult | null>(null);
  const [computing, setComputing] = useState(false);

  const runSolver = useCallback(() => {
    setComputing(true);
    setTimeout(() => {
      const res = solve1D({
        potentialType,
        effectiveMass,
        wellWidth,
        wellDepth,
        numPoints,
        numEigen,
        harmonicOmega,
      });
      setResult(res);
      setComputing(false);
    }, 10);
  }, [potentialType, effectiveMass, wellWidth, wellDepth, numPoints, numEigen, harmonicOmega]);

  useEffect(() => { runSolver(); }, [runSolver]);

  const densities = result?.wavefunctions.map(psi => {
    const d = new Float64Array(psi.length);
    for (let i = 0; i < psi.length; i++) d[i] = psi[i] * psi[i];
    return d;
  });

  return (
    <div className="flex flex-col xl:flex-row gap-4 h-full">
      {/* Controls */}
      <div className="w-full xl:w-72 flex-shrink-0 space-y-4">
        <Panel title="Potential Type">
          <div className="space-y-1.5">
            {POTENTIAL_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => setPotentialType(opt.value)}
                className={`w-full text-left px-3 py-2 rounded-lg border text-sm transition-all ${
                  potentialType === opt.value
                    ? 'bg-cyan-900/40 border-cyan-500 text-cyan-300'
                    : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:border-slate-500'
                }`}
              >
                <div className="font-medium">{opt.label}</div>
                <div className="text-xs text-slate-500 mt-0.5">{opt.desc}</div>
              </button>
            ))}
          </div>
        </Panel>

        <Panel title="Parameters">
          <div className="space-y-4">
            <Slider
              label="Effective Mass"
              value={effectiveMass}
              min={0.01} max={1.0} step={0.001}
              unit="mₑ"
              tooltip="Effective mass ratio relative to electron mass. GaAs≈0.067, Si≈0.19"
              onChange={setEffectiveMass}
            />
            <Slider
              label="Well Width"
              value={wellWidth}
              min={1} max={30} step={0.5}
              unit="nm"
              tooltip="Width of the quantum confinement region"
              onChange={setWellWidth}
            />
            {potentialType === 'finite_well' && (
              <Slider
                label="Well Depth"
                value={wellDepth}
                min={0.1} max={5} step={0.05}
                unit="eV"
                tooltip="Height of the potential barrier for finite well"
                onChange={setWellDepth}
              />
            )}
            {potentialType === 'harmonic' && (
              <Slider
                label="Spring Constant"
                value={harmonicOmega}
                min={0.05} max={2} step={0.05}
                unit="eV/nm²"
                tooltip="ω parameter: V(x) = ½ω(x-x₀)²"
                onChange={setHarmonicOmega}
              />
            )}
            <Slider
              label="Grid Points"
              value={numPoints}
              min={50} max={400} step={10}
              tooltip="Number of discretization points (higher = more accurate)"
              onChange={setNumPoints}
              displayValue={numPoints.toFixed(0)}
            />
            <Slider
              label="Energy Levels"
              value={numEigen}
              min={1} max={8} step={1}
              tooltip="Number of eigenvalues to compute"
              onChange={setNumEigen}
              displayValue={numEigen.toFixed(0)}
            />
          </div>
        </Panel>

        <Panel title="Display">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">Show |ψ|² (density)</span>
              <button
                onClick={() => setShowDensity(v => !v)}
                className={`w-10 h-5 rounded-full transition-colors relative ${showDensity ? 'bg-cyan-600' : 'bg-slate-700'}`}
              >
                <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${showDensity ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">Show all states</span>
              <button
                onClick={() => setShowAllStates(v => !v)}
                className={`w-10 h-5 rounded-full transition-colors relative ${showAllStates ? 'bg-cyan-600' : 'bg-slate-700'}`}
              >
                <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${showAllStates ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </button>
            </div>
          </div>
          {result && (
            <div className="mt-3 space-y-1">
              <div className="text-xs text-slate-500 mb-2">Select state</div>
              <div className="flex flex-wrap gap-1.5">
                {Array.from(result.energies).map((E, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedState(i)}
                    className={`px-2 py-1 rounded text-xs font-mono transition-all ${
                      selectedState === i
                        ? 'bg-cyan-600 text-white border border-cyan-400'
                        : 'bg-slate-800 text-slate-400 border border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    n={i + 1}
                  </button>
                ))}
              </div>
            </div>
          )}
        </Panel>

        <Button onClick={runSolver} disabled={computing} className="w-full">
          {computing ? 'Computing...' : 'Run Simulation'}
        </Button>
      </div>

      {/* Plot Area */}
      <div className="flex-1 space-y-4">
        <Panel title="Wavefunction & Energy Levels" className="flex-1" noPad>
          <div className="p-3 pb-0">
            <div className="flex gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-amber-400 inline-block" /> Potential V(x)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-cyan-400 inline-block" /> ψ(x) or |ψ|²
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-px border-t border-dashed border-slate-400 inline-block" /> Energy levels
              </span>
            </div>
          </div>
          <div className="p-2" style={{ minHeight: 360 }}>
            {result ? (
              <Canvas1D
                x={result.x}
                potential={result.potential}
                wavefunctions={result.wavefunctions}
                densities={densities}
                energies={result.energies}
                selectedState={selectedState}
                showDensity={showDensity}
                showAllStates={showAllStates}
              />
            ) : (
              <div className="flex items-center justify-center h-64 text-slate-600">
                {computing ? 'Computing eigenvalues...' : 'Run simulation to see results'}
              </div>
            )}
          </div>
        </Panel>

        {/* Energy table */}
        {result && (
          <Panel title="Eigenenergies">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {Array.from(result.energies).map((E, i) => (
                <div
                  key={i}
                  className="bg-slate-800/50 rounded-lg p-2 text-center border border-slate-700/50"
                >
                  <div className="text-xs text-slate-500 mb-0.5">n = {i + 1}</div>
                  <div className="text-sm font-mono text-cyan-300">{E.toFixed(4)} eV</div>
                </div>
              ))}
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}
