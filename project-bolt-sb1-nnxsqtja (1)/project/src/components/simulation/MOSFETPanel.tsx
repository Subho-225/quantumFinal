import { useState, useCallback, useEffect } from 'react';
import { solveMOSFET, MOSFETResult } from '../../utils/mosfet';
import CanvasMOSFET from '../visualization/CanvasMOSFET';
import Panel from '../ui/Panel';
import Slider from '../ui/Slider';
import Button from '../ui/Button';

export default function MOSFETPanel() {
  const [electricField, setElectricField] = useState(5.0);
  const [effectiveMass, setEffectiveMass] = useState(0.19);
  const [wellDepth, setWellDepth] = useState(3.0);
  const [oxideThickness, setOxideThickness] = useState(2.0);
  const [domainWidth, setDomainWidth] = useState(15);
  const [numPoints, setNumPoints] = useState(200);
  const [numSubbands, setNumSubbands] = useState(5);
  const [selectedSubband, setSelectedSubband] = useState(0);
  const [result, setResult] = useState<MOSFETResult | null>(null);
  const [computing, setComputing] = useState(false);

  const runSolver = useCallback(() => {
    setComputing(true);
    setTimeout(() => {
      const res = solveMOSFET({
        electricField,
        effectiveMass,
        wellDepth,
        oxideThickness,
        domainWidth,
        numPoints,
        numSubbands,
      });
      setResult(res);
      setComputing(false);
    }, 10);
  }, [electricField, effectiveMass, wellDepth, oxideThickness, domainWidth, numPoints, numSubbands]);

  useEffect(() => { runSolver(); }, []);

  return (
    <div className="flex flex-col xl:flex-row gap-4">
      {/* Controls */}
      <div className="w-full xl:w-72 flex-shrink-0 space-y-4">
        <Panel title="Device Parameters">
          <div className="space-y-4">
            <Slider
              label="Electric Field"
              value={electricField}
              min={0.5} max={20} step={0.5}
              unit="MV/m"
              tooltip="Gate-induced electric field at the oxide-semiconductor interface. Creates triangular well."
              onChange={setElectricField}
            />
            <Slider
              label="Effective Mass"
              value={effectiveMass}
              min={0.01} max={1.0} step={0.005}
              unit="mₑ"
              tooltip="Carrier effective mass. Si: 0.19 mₑ (transverse), GaAs: 0.067 mₑ"
              onChange={setEffectiveMass}
            />
            <Slider
              label="Oxide Barrier Height"
              value={wellDepth}
              min={0.5} max={8} step={0.1}
              unit="eV"
              tooltip="SiO₂ barrier height ≈ 3.1 eV, High-k materials vary"
              onChange={setWellDepth}
            />
            <Slider
              label="Oxide Thickness"
              value={oxideThickness}
              min={0.5} max={10} step={0.1}
              unit="nm"
              tooltip="Thickness of the gate oxide layer"
              onChange={setOxideThickness}
            />
            <Slider
              label="Domain Depth"
              value={domainWidth}
              min={5} max={30} step={1}
              unit="nm"
              tooltip="Depth into the semiconductor to simulate"
              onChange={setDomainWidth}
            />
            <Slider
              label="Grid Points"
              value={numPoints}
              min={50} max={400} step={10}
              onChange={setNumPoints}
              displayValue={numPoints.toFixed(0)}
            />
            <Slider
              label="Subbands"
              value={numSubbands}
              min={1} max={8} step={1}
              tooltip="Number of quantized subbands to compute"
              onChange={setNumSubbands}
              displayValue={numSubbands.toFixed(0)}
            />
          </div>
        </Panel>

        <Button onClick={runSolver} disabled={computing} className="w-full">
          {computing ? 'Solving...' : 'Compute Subbands'}
        </Button>

        {result && (
          <Panel title="Subband Energies" accent="green">
            <div className="space-y-1.5">
              {Array.from(result.energies).map((E, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedSubband(i)}
                  className={`w-full flex justify-between items-center px-3 py-1.5 rounded-lg text-sm border transition-all ${
                    selectedSubband === i
                      ? 'bg-cyan-900/40 border-cyan-500 text-cyan-300'
                      : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  <span className="font-mono text-xs">E{i + 1}</span>
                  <span className="font-mono text-xs">{E.toFixed(4)} eV</span>
                  {i > 0 && (
                    <span className="text-xs text-slate-500">
                      +{(E - result.energies[0]).toFixed(3)} eV
                    </span>
                  )}
                </button>
              ))}
            </div>
          </Panel>
        )}
      </div>

      {/* Visualization */}
      <div className="flex-1 space-y-4">
        <Panel title="MOSFET Quantum Well — Subband Structure" noPad>
          <div className="p-4">
            {result ? (
              <CanvasMOSFET
                z={result.z}
                potential={result.potential}
                wavefunctions={result.wavefunctions}
                energies={result.energies}
                electronDensity={result.electronDensity}
                selectedSubband={selectedSubband}
              />
            ) : (
              <div className="flex items-center justify-center h-64 text-slate-600">
                {computing ? 'Solving Schrödinger equation...' : 'Run solver to view subbands'}
              </div>
            )}
          </div>
        </Panel>

        {result && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Panel title="Device Info">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Material</span>
                  <span className="text-slate-300 font-mono">Si ({effectiveMass.toFixed(3)} mₑ)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Oxide</span>
                  <span className="text-slate-300 font-mono">SiO₂ {oxideThickness.toFixed(1)} nm</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">E-field</span>
                  <span className="text-slate-300 font-mono">{electricField.toFixed(1)} MV/m</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Subbands found</span>
                  <span className="text-cyan-400 font-mono">{result.energies.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Ground state</span>
                  <span className="text-cyan-400 font-mono">{result.energies[0]?.toFixed(4)} eV</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Subband spacing</span>
                  <span className="text-cyan-400 font-mono">
                    {result.energies.length > 1 ? (result.energies[1] - result.energies[0]).toFixed(4) : 'N/A'} eV
                  </span>
                </div>
              </div>
            </Panel>

            <Panel title="Physics Notes" accent="amber">
              <div className="text-xs text-slate-400 space-y-2 leading-relaxed">
                <p>
                  At the SiO₂/Si interface, a <span className="text-amber-400">triangular quantum well</span> forms
                  due to band bending under gate bias.
                </p>
                <p>
                  Carriers are quantized into <span className="text-cyan-400">2D subbands</span>,
                  fundamentally changing transport properties.
                </p>
                <p>
                  As oxide thickness decreases below ~2 nm,
                  <span className="text-red-400"> direct tunneling</span> to the gate becomes significant.
                </p>
              </div>
            </Panel>
          </div>
        )}
      </div>
    </div>
  );
}
