import { useState, useCallback, useEffect } from 'react';
import { solve2D, Solver2DResult } from '../../utils/solver2D';
import Canvas2D from '../visualization/Canvas2D';
import Panel from '../ui/Panel';
import Slider from '../ui/Slider';
import Button from '../ui/Button';

const POT_OPTIONS = [
  { value: '2d_well' as const, label: '2D Quantum Well', desc: 'Box confinement in 2D' },
  { value: 'harmonic_2d' as const, label: 'Harmonic 2D', desc: '2D quantum harmonic oscillator' },
  { value: 'double_well' as const, label: 'Double Well', desc: 'Coupled quantum dots' },
];

export default function Solver2DPanel() {
  const [potentialType, setPotentialType] = useState<'2d_well' | 'harmonic_2d' | 'double_well'>('harmonic_2d');
  const [effectiveMass, setEffectiveMass] = useState(0.067);
  const [gridSize, setGridSize] = useState(24);
  const [domainSize, setDomainSize] = useState(20);
  const [numEigen, setNumEigen] = useState(4);
  const [selectedState, setSelectedState] = useState(0);
  const [result, setResult] = useState<Solver2DResult | null>(null);
  const [computing, setComputing] = useState(false);

  const runSolver = useCallback(() => {
    setComputing(true);
    setTimeout(() => {
      const res = solve2D({
        potentialType,
        effectiveMass,
        gridSize,
        domainSize,
        numEigen,
      });
      setResult(res);
      setComputing(false);
    }, 20);
  }, [potentialType, effectiveMass, gridSize, domainSize, numEigen]);

  useEffect(() => { runSolver(); }, []);

  return (
    <div className="flex flex-col xl:flex-row gap-4">
      {/* Controls */}
      <div className="w-full xl:w-72 flex-shrink-0 space-y-4">
        <Panel title="Potential Type">
          <div className="space-y-1.5">
            {POT_OPTIONS.map(opt => (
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
              tooltip="Effective mass of the particle"
              onChange={setEffectiveMass}
            />
            <Slider
              label="Grid Size (N×N)"
              value={gridSize}
              min={10} max={40} step={1}
              tooltip="Grid resolution. Warning: computation scales as N⁴"
              onChange={setGridSize}
              displayValue={`${gridSize}×${gridSize}`}
            />
            <Slider
              label="Domain Size"
              value={domainSize}
              min={5} max={50} step={1}
              unit="nm"
              tooltip="Physical size of the simulation domain"
              onChange={setDomainSize}
            />
            <Slider
              label="Energy States"
              value={numEigen}
              min={1} max={6} step={1}
              tooltip="Number of lowest eigenstates to compute"
              onChange={setNumEigen}
              displayValue={numEigen.toFixed(0)}
            />
          </div>
        </Panel>

        {result && (
          <Panel title="Select State">
            <div className="flex flex-wrap gap-1.5">
              {Array.from(result.energies).map((E, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedState(i)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                    selectedState === i
                      ? 'bg-cyan-600 text-white border border-cyan-400'
                      : 'bg-slate-800 text-slate-400 border border-slate-700 hover:border-slate-500'
                  }`}
                >
                  <div>n={i + 1}</div>
                  <div className="text-[10px] opacity-75">{E.toFixed(3)} eV</div>
                </button>
              ))}
            </div>
          </Panel>
        )}

        <Button onClick={runSolver} disabled={computing} className="w-full">
          {computing ? 'Computing (Lanczos)...' : 'Run 2D Solver'}
        </Button>

        {computing && (
          <div className="text-xs text-slate-500 text-center">
            Solving {gridSize * gridSize}×{gridSize * gridSize} sparse matrix...
          </div>
        )}
      </div>

      {/* Visualization */}
      <div className="flex-1 space-y-4">
        <Panel title="Probability Density |ψ(x,y)|²" noPad>
          <div className="p-4 flex flex-col lg:flex-row gap-4">
            {result ? (
              <>
                <div className="flex-1">
                  <Canvas2D
                    density={result.densities[selectedState] ?? new Float64Array()}
                    potential={result.potential}
                    gridSize={result.x.length}
                    domainSize={domainSize}
                    title={`State n=${selectedState + 1}: E=${result.energies[selectedState]?.toFixed(4)} eV`}
                  />
                </div>
                {result.densities.length > 1 && (
                  <div className="flex lg:flex-col gap-2 lg:gap-3 overflow-x-auto lg:overflow-visible">
                    {result.densities.slice(0, 4).map((dens, i) => (
                      <button
                        key={i}
                        onClick={() => setSelectedState(i)}
                        className={`flex-shrink-0 lg:flex-shrink rounded-lg border overflow-hidden transition-all ${
                          selectedState === i ? 'border-cyan-400 scale-105' : 'border-slate-700 opacity-60 hover:opacity-80'
                        }`}
                      >
                        <Canvas2DThumb
                          density={dens}
                          N={result.x.length}
                          label={`n=${i + 1}\n${result.energies[i]?.toFixed(3)} eV`}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="flex items-center justify-center w-full h-64 text-slate-600">
                {computing ? 'Running Lanczos algorithm...' : 'Configure parameters and run solver'}
              </div>
            )}
          </div>
        </Panel>

        {result && (
          <Panel title="Degeneracy Analysis">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {Array.from(result.energies).map((E, i) => (
                <div key={i} className="bg-slate-800/50 rounded-lg p-2.5 border border-slate-700/50">
                  <div className="text-xs text-slate-500">State {i + 1}</div>
                  <div className="text-sm font-mono text-cyan-300 mt-0.5">{E.toFixed(4)} eV</div>
                </div>
              ))}
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}

function Canvas2DThumb({ density, N, label }: { density: Float64Array; N: number; label: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const S = 64;
    ctx.clearRect(0, 0, S, S);
    let maxVal = 0;
    for (let i = 0; i < density.length; i++) if (density[i] > maxVal) maxVal = density[i];
    const cellSize = S / N;
    for (let iy = 0; iy < N; iy++) {
      for (let ix = 0; ix < N; ix++) {
        const t = maxVal > 0 ? density[iy * N + ix] / maxVal : 0;
        const r = Math.round(13 + t * 240);
        const g = Math.round(8 + t * 223);
        const b = Math.round(135 - t * 98);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(ix * cellSize, iy * cellSize, Math.ceil(cellSize) + 1, Math.ceil(cellSize) + 1);
      }
    }
  }, [density, N]);

  return (
    <div className="relative">
      <canvas ref={canvasRef} width={64} height={64} className="block" />
      <div className="absolute inset-0 flex items-end justify-center pb-1">
        <div className="bg-black/60 text-[9px] text-cyan-300 px-1 rounded font-mono whitespace-pre-line text-center leading-3">
          {label}
        </div>
      </div>
    </div>
  );
}

import React from 'react';
