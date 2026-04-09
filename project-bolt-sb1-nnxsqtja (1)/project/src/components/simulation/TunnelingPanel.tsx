import { useState, useEffect, useRef, useCallback } from 'react';
import { TunnelingSimulator, TunnelingState, analyticalTransmission } from '../../utils/tunneling';
import CanvasTunneling from '../visualization/CanvasTunneling';
import Panel from '../ui/Panel';
import Slider from '../ui/Slider';
import Button from '../ui/Button';

export default function TunnelingPanel() {
  const [barrierHeight, setBarrierHeight] = useState(1.0);
  const [barrierWidth, setBarrierWidth] = useState(2.0);
  const [waveEnergy, setWaveEnergy] = useState(0.6);
  const [effectiveMass, setEffectiveMass] = useState(0.067);
  const [isRunning, setIsRunning] = useState(false);
  const [state, setState] = useState<TunnelingState | null>(null);
  const [analyticalT, setAnalyticalT] = useState(0);

  const simRef = useRef<TunnelingSimulator | null>(null);
  const animRef = useRef<number | null>(null);
  const paramsRef = useRef({ barrierHeight, barrierWidth, waveEnergy, effectiveMass });

  const createSim = useCallback(() => {
    const params = paramsRef.current;
    simRef.current = new TunnelingSimulator({
      effectiveMass: params.effectiveMass,
      barrierHeight: params.barrierHeight,
      barrierWidth: params.barrierWidth,
      barrierCenter: 0,
      waveEnergy: params.waveEnergy,
      domainSize: 60,
      numPoints: 300,
      dt: 0.5,
    });
    const initial = simRef.current.step(0);
    setState(initial);
    setAnalyticalT(analyticalTransmission(
      params.waveEnergy,
      params.barrierHeight,
      params.barrierWidth,
      params.effectiveMass
    ));
  }, []);

  useEffect(() => {
    paramsRef.current = { barrierHeight, barrierWidth, waveEnergy, effectiveMass };
  }, [barrierHeight, barrierWidth, waveEnergy, effectiveMass]);

  useEffect(() => {
    createSim();
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isRunning) {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      return;
    }

    const animate = () => {
      if (!simRef.current) return;
      const newState = simRef.current.step(3);
      setState(newState);
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [isRunning]);

  const handleReset = () => {
    setIsRunning(false);
    if (animRef.current) cancelAnimationFrame(animRef.current);
    createSim();
  };

  const handleApply = () => {
    setIsRunning(false);
    if (animRef.current) cancelAnimationFrame(animRef.current);
    createSim();
  };

  const T_analytical = analyticalT;
  const R_analytical = 1 - T_analytical;

  return (
    <div className="flex flex-col xl:flex-row gap-4">
      {/* Controls */}
      <div className="w-full xl:w-72 flex-shrink-0 space-y-4">
        <Panel title="Barrier Parameters">
          <div className="space-y-4">
            <Slider
              label="Barrier Height"
              value={barrierHeight}
              min={0.1} max={5.0} step={0.05}
              unit="eV"
              tooltip="Height of the potential barrier V₀"
              onChange={setBarrierHeight}
            />
            <Slider
              label="Barrier Width"
              value={barrierWidth}
              min={0.2} max={10} step={0.1}
              unit="nm"
              tooltip="Width of the rectangular potential barrier"
              onChange={setBarrierWidth}
            />
          </div>
        </Panel>

        <Panel title="Wave Packet">
          <div className="space-y-4">
            <Slider
              label="Packet Energy"
              value={waveEnergy}
              min={0.05} max={4.0} step={0.05}
              unit="eV"
              tooltip="Central energy E of the Gaussian wave packet"
              onChange={setWaveEnergy}
            />
            <Slider
              label="Effective Mass"
              value={effectiveMass}
              min={0.01} max={1.0} step={0.005}
              unit="mₑ"
              tooltip="Carrier effective mass"
              onChange={setEffectiveMass}
            />
            <div className="text-xs text-slate-500 bg-slate-800/50 rounded p-2">
              E/V₀ = <span className={`font-mono ${waveEnergy >= barrierHeight ? 'text-emerald-400' : 'text-red-400'}`}>
                {(waveEnergy / barrierHeight).toFixed(3)}
              </span>
              {waveEnergy >= barrierHeight ? ' (above barrier)' : ' (below barrier)'}
            </div>
          </div>
        </Panel>

        <Panel title="Analytical T & R" accent="green">
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400">Transmission T</span>
              <span className="font-mono text-emerald-400 text-sm">{(T_analytical * 100).toFixed(2)}%</span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 transition-all" style={{ width: `${T_analytical * 100}%` }} />
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400">Reflection R</span>
              <span className="font-mono text-red-400 text-sm">{(R_analytical * 100).toFixed(2)}%</span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-red-500 transition-all" style={{ width: `${R_analytical * 100}%` }} />
            </div>
            <div className="text-[10px] text-slate-600 mt-1">T + R = {(T_analytical + R_analytical).toFixed(4)} (conserved)</div>
          </div>
        </Panel>

        <div className="flex gap-2">
          <Button onClick={() => setIsRunning(v => !v)} className="flex-1" variant={isRunning ? 'danger' : 'primary'}>
            {isRunning ? '⏸ Pause' : '▶ Play'}
          </Button>
          <Button onClick={handleReset} variant="secondary">Reset</Button>
        </div>
        <Button onClick={handleApply} variant="secondary" className="w-full">
          Apply & Reset
        </Button>
      </div>

      {/* Visualization */}
      <div className="flex-1 space-y-4">
        <Panel title="Wave Packet Propagation (Crank-Nicolson TDSE)" noPad>
          <div className="p-2">
            {state ? (
              <CanvasTunneling
                x={state.x}
                density={state.density}
                re={state.re}
                im={state.im}
                potential={state.potential}
                transmissionCoeff={state.transmissionCoeff}
                reflectionCoeff={state.reflectionCoeff}
                time={state.time}
              />
            ) : (
              <div className="flex items-center justify-center h-64 text-slate-600">
                Initializing...
              </div>
            )}
          </div>
          <div className="px-4 pb-3 flex justify-between text-xs text-slate-500">
            <span>Time: {state ? (state.time * 1000 / 0.6582).toFixed(1) : '0'} fs</span>
            <span>Crank-Nicolson scheme | Absorbing boundaries</span>
          </div>
        </Panel>

        <Panel title="Physics: Quantum Tunneling" accent="amber">
          <div className="grid sm:grid-cols-2 gap-4 text-sm text-slate-400">
            <div>
              <h4 className="text-amber-400 font-semibold mb-1 text-xs uppercase tracking-wide">The Phenomenon</h4>
              <p className="text-xs leading-relaxed">
                Unlike classical particles, quantum particles can penetrate through potential barriers
                even when E {"<"} V₀. This arises from the wave nature of matter — the wavefunction
                decays exponentially inside the barrier but remains non-zero.
              </p>
            </div>
            <div>
              <h4 className="text-amber-400 font-semibold mb-1 text-xs uppercase tracking-wide">Transmission Formula</h4>
              <div className="bg-slate-800/50 rounded p-2 font-mono text-xs text-cyan-300">
                T ≈ exp(-2κd) for E {"<"} V₀<br/>
                κ = √(2m*(V₀-E))/ħ<br/>
                d = barrier width
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
