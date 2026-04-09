import { useRef, useEffect } from 'react';

interface Canvas1DProps {
  x: Float64Array;
  potential: Float64Array;
  wavefunctions: Float64Array[];
  densities?: Float64Array[];
  energies: Float64Array;
  selectedState: number;
  showDensity: boolean;
  showAllStates: boolean;
}

const STATE_COLORS = ['#00d4ff', '#00ff88', '#ff6b6b', '#ffd700', '#ff88ff'];
const ENERGY_COLORS = ['#00d4ff', '#00ff88', '#ff6b6b', '#ffd700', '#ff88ff'];

export default function Canvas1D({
  x, potential, wavefunctions, densities, energies,
  selectedState, showDensity, showAllStates
}: Canvas1DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !x.length || !wavefunctions.length) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const padL = 60, padR = 20, padT = 20, padB = 40;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const xMin = x[0], xMax = x[x.length - 1];

    // Determine energy range
    const maxE = Math.max(...Array.from(energies)) + 1;
    const minE = Math.min(...Array.from(potential)) - 0.5;
    const eRange = maxE - minE;

    const toCanvasX = (xv: number) => padL + (xv - xMin) / (xMax - xMin) * plotW;
    const toCanvasY = (e: number) => padT + (1 - (e - minE) / eRange) * plotH;

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = padT + i * plotH / 5;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
    }

    // Draw potential
    ctx.beginPath();
    ctx.strokeStyle = '#f0a500';
    ctx.lineWidth = 2;
    for (let i = 0; i < x.length; i++) {
      const cx = toCanvasX(x[i]);
      const cy = toCanvasY(potential[i]);
      i === 0 ? ctx.moveTo(cx, cy) : ctx.lineTo(cx, cy);
    }
    ctx.stroke();

    // Shade potential region
    ctx.fillStyle = 'rgba(240, 165, 0, 0.08)';
    ctx.beginPath();
    ctx.moveTo(toCanvasX(x[0]), toCanvasY(minE));
    for (let i = 0; i < x.length; i++) {
      ctx.lineTo(toCanvasX(x[i]), toCanvasY(potential[i]));
    }
    ctx.lineTo(toCanvasX(x[x.length - 1]), toCanvasY(minE));
    ctx.closePath();
    ctx.fill();

    // Scale for wavefunctions (scale relative to energy level spacing)
    const scale = eRange * 0.25;

    const statesToDraw = showAllStates
      ? Array.from({ length: wavefunctions.length }, (_, i) => i)
      : [selectedState];

    for (const stateIdx of statesToDraw) {
      if (stateIdx >= wavefunctions.length) continue;
      const color = STATE_COLORS[stateIdx % STATE_COLORS.length];
      const E = energies[stateIdx];
      const psi = showDensity && densities ? densities[stateIdx] : wavefunctions[stateIdx];

      // Energy level line
      ctx.beginPath();
      ctx.strokeStyle = color + '66';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      const ey = toCanvasY(E);
      ctx.moveTo(padL, ey);
      ctx.lineTo(padL + plotW, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      // Wavefunction on top of energy level
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = stateIdx === selectedState ? 2.5 : 1.5;
      ctx.globalAlpha = stateIdx === selectedState ? 1 : 0.5;

      for (let i = 0; i < x.length; i++) {
        const cx = toCanvasX(x[i]);
        const psiVal = showDensity ? psi[i] * scale : psi[i] * scale;
        const cy = toCanvasY(E + psiVal);
        i === 0 ? ctx.moveTo(cx, cy) : ctx.lineTo(cx, cy);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Fill wavefunction
      if (stateIdx === selectedState) {
        ctx.beginPath();
        ctx.fillStyle = color + '22';
        ctx.moveTo(toCanvasX(x[0]), toCanvasY(E));
        for (let i = 0; i < x.length; i++) {
          const cx = toCanvasX(x[i]);
          const psiVal = psi[i] * scale;
          ctx.lineTo(cx, toCanvasY(E + psiVal));
        }
        ctx.lineTo(toCanvasX(x[x.length - 1]), toCanvasY(E));
        ctx.closePath();
        ctx.fill();
      }

      // Energy label
      ctx.fillStyle = color;
      ctx.font = '11px monospace';
      ctx.fillText(`E${stateIdx + 1}=${E.toFixed(3)} eV`, padL + plotW - 120, ey - 4);
    }

    // Axes
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();

    // Y-axis labels
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
      const e = minE + (eRange * i) / 5;
      ctx.fillText(e.toFixed(1), padL - 5, padT + plotH - i * plotH / 5 + 4);
    }

    // X-axis labels
    ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const xv = xMin + i * (xMax - xMin) / 4;
      ctx.fillText(xv.toFixed(1), padL + i * plotW / 4, padT + plotH + 16);
    }

    // Axis labels
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('x (nm)', padL + plotW / 2, H - 5);
    ctx.save();
    ctx.translate(12, padT + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('E (eV)', 0, 0);
    ctx.restore();

  }, [x, potential, wavefunctions, densities, energies, selectedState, showDensity, showAllStates]);

  return (
    <canvas
      ref={canvasRef}
      width={700}
      height={400}
      className="w-full h-full"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}
