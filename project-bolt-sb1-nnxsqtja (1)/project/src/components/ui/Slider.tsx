interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  tooltip?: string;
  onChange: (value: number) => void;
  displayValue?: string;
}

export default function Slider({
  label, value, min, max, step, unit, tooltip, onChange, displayValue
}: SliderProps) {
  const pct = ((value - min) / (max - min)) * 100;

  return (
    <div className="group relative">
      <div className="flex justify-between items-center mb-1">
        <label className="text-xs font-medium text-slate-300 flex items-center gap-1">
          {label}
          {tooltip && (
            <span className="w-3.5 h-3.5 rounded-full border border-slate-500 text-slate-500 flex items-center justify-center text-[9px] cursor-help hover:border-cyan-400 hover:text-cyan-400 transition-colors">?</span>
          )}
        </label>
        <span className="text-xs font-mono text-cyan-400 bg-slate-800 px-2 py-0.5 rounded">
          {displayValue ?? value.toFixed(step < 0.01 ? 4 : step < 0.1 ? 3 : step < 1 ? 2 : 1)}{unit ? ` ${unit}` : ''}
        </span>
      </div>
      {tooltip && (
        <div className="absolute z-50 bottom-full left-0 mb-2 px-2 py-1 bg-slate-900 border border-slate-600 rounded text-xs text-slate-300 max-w-xs opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl">
          {tooltip}
        </div>
      )}
      <div className="relative h-4 flex items-center">
        <div className="w-full h-1 bg-slate-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 rounded-full transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={e => onChange(parseFloat(e.target.value))}
          className="absolute inset-0 w-full opacity-0 cursor-pointer"
        />
        <div
          className="absolute w-3 h-3 rounded-full bg-cyan-400 border-2 border-slate-900 shadow-lg pointer-events-none transition-all"
          style={{ left: `calc(${pct}% - 6px)` }}
        />
      </div>
    </div>
  );
}
