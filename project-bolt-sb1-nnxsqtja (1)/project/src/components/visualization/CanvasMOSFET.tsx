import { useRef, useEffect } from 'react';

interface CanvasMOSFETProps {
  z: Float64Array;
  potential: Float64Array;
  wavefunctions: Float64Array[];
  energies: Float64Array;
  electronDensity: Float64Array;
  selectedSubband: number;
}

const SUBBAND_COLORS = ['#00d4ff', '#00ff88', '#ff6b6b', '#ffd700', '#ff88ff'];

export default function CanvasMOSFET({
  z, potential, wavefunctions, energies, electronDensity, selectedSubband
}: CanvasMOSFETProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !z.length) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const padL = 60, padR = 30, padT = 30, padB = 45;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const zMin = 0, zMax = z[z.length - 1];

    let minE = Infinity, maxE = -Infinity;
    for (let i = 0; i < z.length; i++) {
      if (potential[i] < minE) minE = potential[i];
      if (potential[i] > maxE) maxE = potential[i];
    }
    for (let i = 0; i < energies.length; i++) {
      if (energies[i] < minE) minE = energies[i];
      if (energies[i] > maxE) maxE = energies[i];
    }
    minE = Math.min(minE, -0.5);
    maxE = Math.min(maxE + 0.3, 3.0);
    const eRange = maxE - minE;

    const toX = (zv: number) => padL + (zv - zMin) / (zMax - zMin) * plotW;
    const toY = (e: number) => padT + (1 - (e - minE) / eRange) * plotH;

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      const y = padT + i * plotH / 6;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
    }

    // Oxide region highlight (negative z conceptually)
    ctx.fillStyle = 'rgba(150, 50, 50, 0.12)';
    ctx.fillRect(padL, padT, 3, plotH);

    // Draw potential well
    ctx.beginPath();
    ctx.strokeStyle = '#f0a500';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < z.length; i++) {
      const cx = toX(z[i]);
      const cy = toY(potential[i]);
      i === 0 ? ctx.moveTo(cx, cy) : ctx.lineTo(cx, cy);
    }
    ctx.stroke();

    // Shade potential
    ctx.fillStyle = 'rgba(240, 165, 0, 0.06)';
    ctx.beginPath();
    ctx.moveTo(padL, toY(minE));
    for (let i = 0; i < z.length; i++) {
      ctx.lineTo(toX(z[i]), toY(potential[i]));
    }
    ctx.lineTo(toX(z[z.length - 1]), toY(minE));
    ctx.closePath();
    ctx.fill();

    // Draw wavefunctions on energy levels
    const wfScale = eRange * 0.15;
    for (let n = 0; n < wavefunctions.length && n < energies.length; n++) {
      const color = SUBBAND_COLORS[n % SUBBAND_COLORS.length];
      const E = energies[n];
      const psi = wavefunctions[n];

      // Energy level dashed line
      ctx.beginPath();
      ctx.strokeStyle = color + '66';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.moveTo(padL, toY(E));
      ctx.lineTo(padL + plotW, toY(E));
      ctx.stroke();
      ctx.setLineDash([]);

      // Wavefunction squared
      const isSelected = n === selectedSubband;
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = isSelected ? 2 : 1.5;
      ctx.globalAlpha = isSelected ? 1 : 0.5;

      for (let i = 0; i < z.length; i++) {
        const cx = toX(z[i]);
        const cy = toY(E + psi[i] * psi[i] * wfScale * 3);
        i === 0 ? ctx.moveTo(cx, cy) : ctx.lineTo(cx, cy);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Subband label
      ctx.fillStyle = color;
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`E${n + 1}=${E.toFixed(3)} eV`, padL + 5, toY(E) - 4);
    }

    // Electron density on right side
    const densMax = Math.max(...Array.from(electronDensity));
    if (densMax > 0) {
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255, 120, 50, 0.8)';
      ctx.lineWidth = 2;
      for (let i = 0; i < z.length; i++) {
        const cx = toX(z[i]);
        const densNorm = electronDensity[i] / densMax;
        // Map density to a position (0 = bottom, max = center)
        const cy = padT + plotH - densNorm * plotH * 0.3;
        i === 0 ? ctx.moveTo(cx, cy) : ctx.lineTo(cx, cy);
      }
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 120, 50, 0.15)';
      ctx.beginPath();
      ctx.moveTo(toX(z[0]), padT + plotH);
      for (let i = 0; i < z.length; i++) {
        const cx = toX(z[i]);
        const densNorm = electronDensity[i] / densMax;
        ctx.lineTo(cx, padT + plotH - densNorm * plotH * 0.3);
      }
      ctx.lineTo(toX(z[z.length - 1]), padT + plotH);
      ctx.closePath();
      ctx.fill();
    }

    // Oxide interface marker
    ctx.strokeStyle = '#ff4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.stroke();
    ctx.fillStyle = '#ff4444';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Oxide', padL + 1, padT + plotH + 30);
    ctx.fillText('Interface', padL + 1, padT + plotH + 42);

    // Axes
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();

    // Y axis labels
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
      const e = minE + i * eRange / 5;
      ctx.fillText(e.toFixed(2), padL - 4, toY(e) + 4);
    }

    // X axis labels
    ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const zv = zMin + i * (zMax - zMin) / 4;
      ctx.fillText(zv.toFixed(1), toX(zv), padT + plotH + 16);
    }

    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '11px monospace';
    ctx.fillText('z (nm)', padL + plotW / 2, H - 5);

    ctx.save();
    ctx.translate(14, padT + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('E (eV)', 0, 0);
    ctx.restore();

    // Legend
    ctx.strokeStyle = 'rgba(255, 120, 50, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padL + plotW - 100, padT + 10);
    ctx.lineTo(padL + plotW - 80, padT + 10);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('n(z)', padL + plotW - 76, padT + 14);

  }, [z, potential, wavefunctions, energies, electronDensity, selectedSubband]);

  return (
    <canvas
      ref={canvasRef}
      width={680}
      height={400}
      className="w-full h-full"
    />
  );
}
