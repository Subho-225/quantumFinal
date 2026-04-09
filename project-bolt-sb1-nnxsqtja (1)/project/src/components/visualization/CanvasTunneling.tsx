import { useRef, useEffect } from 'react';

interface CanvasTunnelingProps {
  x: Float64Array;
  density: Float64Array;
  re: Float64Array;
  im: Float64Array;
  potential: Float64Array;
  transmissionCoeff: number;
  reflectionCoeff: number;
  time: number;
}

export default function CanvasTunneling({
  x, density, re, im, potential,
  transmissionCoeff, reflectionCoeff, time
}: CanvasTunnelingProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !x.length) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const padL = 55, padR = 20, padT = 30, padB = 45;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const xMin = x[0], xMax = x[x.length - 1];

    // Find max values for scaling
    let maxV = 0, maxDens = 0, maxPsi = 0;
    for (let i = 0; i < x.length; i++) {
      if (potential[i] > maxV) maxV = potential[i];
      if (density[i] > maxDens) maxDens = density[i];
      const absPsi = Math.abs(re[i]);
      if (absPsi > maxPsi) maxPsi = absPsi;
    }

    const yMax = maxV * 1.3 || 1;
    const yMin = -yMax * 0.1;
    const yRange = yMax - yMin;

    const toX = (xv: number) => padL + (xv - xMin) / (xMax - xMin) * plotW;
    const toY = (v: number) => padT + (1 - (v - yMin) / yRange) * plotH;

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      const y = padT + i * plotH / 5;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
      const xg = padL + i * plotW / 5;
      ctx.beginPath(); ctx.moveTo(xg, padT); ctx.lineTo(xg, padT + plotH); ctx.stroke();
    }

    // Highlight barrier region
    let barrierStart = -1, barrierEnd = -1;
    for (let i = 0; i < x.length; i++) {
      if (potential[i] > 0.01 * maxV) {
        if (barrierStart < 0) barrierStart = i;
        barrierEnd = i;
      }
    }
    if (barrierStart >= 0) {
      ctx.fillStyle = 'rgba(255, 200, 0, 0.08)';
      ctx.fillRect(
        toX(x[barrierStart]), padT,
        toX(x[barrierEnd]) - toX(x[barrierStart]), plotH
      );
      ctx.strokeStyle = 'rgba(255, 200, 0, 0.3)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(toX(x[barrierStart]), padT);
      ctx.lineTo(toX(x[barrierStart]), padT + plotH);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(toX(x[barrierEnd]), padT);
      ctx.lineTo(toX(x[barrierEnd]), padT + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw potential
    ctx.beginPath();
    ctx.strokeStyle = '#f0a500';
    ctx.lineWidth = 2;
    const vScale = yMax > 0 ? (plotH * 0.6) / yMax : 1;
    for (let i = 0; i < x.length; i++) {
      const cx = toX(x[i]);
      const cy = toY(potential[i]);
      i === 0 ? ctx.moveTo(cx, cy) : ctx.lineTo(cx, cy);
    }
    ctx.stroke();

    // Draw probability density
    if (maxDens > 0) {
      const densScale = yMax * 0.7 / maxDens;
      ctx.beginPath();
      ctx.strokeStyle = '#00d4ff';
      ctx.lineWidth = 2;
      for (let i = 0; i < x.length; i++) {
        const cx = toX(x[i]);
        const cy = toY(density[i] * densScale);
        i === 0 ? ctx.moveTo(cx, cy) : ctx.lineTo(cx, cy);
      }
      ctx.stroke();

      // Fill under density curve
      ctx.beginPath();
      ctx.fillStyle = 'rgba(0, 212, 255, 0.15)';
      ctx.moveTo(toX(x[0]), toY(0));
      for (let i = 0; i < x.length; i++) {
        ctx.lineTo(toX(x[i]), toY(density[i] * densScale));
      }
      ctx.lineTo(toX(x[x.length - 1]), toY(0));
      ctx.closePath();
      ctx.fill();
    }

    // Draw real part of wavefunction
    if (maxPsi > 0) {
      const psiScale = yMax * 0.4 / maxPsi;
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(0, 255, 136, 0.7)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < x.length; i++) {
        const cx = toX(x[i]);
        const cy = toY(re[i] * psiScale + yMax * 0.1);
        i === 0 ? ctx.moveTo(cx, cy) : ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();

    // Zero line
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, toY(0));
    ctx.lineTo(padL + plotW, toY(0));
    ctx.stroke();

    // Y-axis labels
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const v = yMin + i * yRange / 4;
      ctx.fillText(v.toFixed(2), padL - 4, toY(v) + 4);
    }

    // X-axis labels
    ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const xv = xMin + i * (xMax - xMin) / 4;
      ctx.fillText(xv.toFixed(0), toX(xv), padT + plotH + 14);
    }

    // Labels
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('x (nm)', padL + plotW / 2, H - 5);

    ctx.save();
    ctx.translate(12, padT + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('V(x), |ψ|²', 0, 0);
    ctx.restore();

    // Legend
    const legends = [
      { color: '#f0a500', label: 'V(x)' },
      { color: '#00d4ff', label: '|ψ(x,t)|²' },
      { color: 'rgba(0,255,136,0.7)', label: 'Re[ψ]' },
    ];
    let lx = padL + 10;
    for (const leg of legends) {
      ctx.strokeStyle = leg.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, padT + 12);
      ctx.lineTo(lx + 20, padT + 12);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(leg.label, lx + 24, padT + 16);
      lx += 75;
    }

    // T/R display
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(W - 130, padT, 125, 40);
    ctx.strokeStyle = 'rgba(0,212,255,0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(W - 130, padT, 125, 40);
    ctx.fillStyle = '#00d4ff';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`T = ${(transmissionCoeff * 100).toFixed(1)}%`, W - 123, padT + 14);
    ctx.fillStyle = '#ff6b6b';
    ctx.fillText(`R = ${(reflectionCoeff * 100).toFixed(1)}%`, W - 123, padT + 30);

  }, [x, density, re, im, potential, transmissionCoeff, reflectionCoeff, time]);

  return (
    <canvas
      ref={canvasRef}
      width={700}
      height={380}
      className="w-full h-full"
    />
  );
}
