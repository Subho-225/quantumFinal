import { useRef, useEffect } from 'react';

interface Canvas2DProps {
  density: Float64Array;
  potential: Float64Array;
  gridSize: number;
  domainSize: number;
  title?: string;
}

function getColor(t: number): [number, number, number] {
  // Plasma colormap: black -> purple -> orange -> yellow
  if (t <= 0) return [0, 0, 20];
  if (t >= 1) return [253, 231, 37];
  if (t < 0.25) {
    const f = t / 0.25;
    return [
      Math.round(13 + f * (84 - 13)),
      Math.round(8 + f * (2 - 8)),
      Math.round(135 + f * (163 - 135)),
    ];
  }
  if (t < 0.5) {
    const f = (t - 0.25) / 0.25;
    return [
      Math.round(84 + f * (188 - 84)),
      Math.round(2 + f * (55 - 2)),
      Math.round(163 + f * (84 - 163)),
    ];
  }
  if (t < 0.75) {
    const f = (t - 0.5) / 0.25;
    return [
      Math.round(188 + f * (240 - 188)),
      Math.round(55 + f * (157 - 55)),
      Math.round(84 + f * (10 - 84)),
    ];
  }
  const f = (t - 0.75) / 0.25;
  return [
    Math.round(240 + f * (253 - 240)),
    Math.round(157 + f * (231 - 157)),
    Math.round(10 + f * (37 - 10)),
  ];
}

export default function Canvas2D({ density, potential, gridSize: N, domainSize, title }: Canvas2DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !density.length) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const pad = 50;
    const plotSize = Math.min(W - pad * 2, H - pad * 2);
    const offX = (W - plotSize) / 2;
    const offY = (H - plotSize) / 2;

    const cellW = plotSize / N;
    const cellH = plotSize / N;

    // Find max density for normalization
    let maxDens = 0;
    for (let i = 0; i < density.length; i++) if (density[i] > maxDens) maxDens = density[i];

    // Draw heatmap
    for (let iy = 0; iy < N; iy++) {
      for (let ix = 0; ix < N; ix++) {
        const val = maxDens > 0 ? density[iy * N + ix] / maxDens : 0;
        const [r, g, b] = getColor(val);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(
          offX + ix * cellW,
          offY + iy * cellH,
          Math.ceil(cellW) + 1,
          Math.ceil(cellH) + 1
        );
      }
    }

    // Border
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(offX, offY, plotSize, plotSize);

    // Colorbar
    const cbX = offX + plotSize + 8;
    const cbH = plotSize;
    const cbW = 16;
    for (let i = 0; i < cbH; i++) {
      const t = 1 - i / cbH;
      const [r, g, b] = getColor(t);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(cbX, offY + i, cbW, 1);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cbX, offY, cbW, cbH);

    // Colorbar labels
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('1.0', cbX + cbW + 3, offY + 10);
    ctx.fillText('0.5', cbX + cbW + 3, offY + cbH / 2 + 4);
    ctx.fillText('0.0', cbX + cbW + 3, offY + cbH - 2);

    // Axis labels
    const L = domainSize / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`-${L.toFixed(1)}`, offX, offY + plotSize + 18);
    ctx.fillText('0', offX + plotSize / 2, offY + plotSize + 18);
    ctx.fillText(`${L.toFixed(1)}`, offX + plotSize, offY + plotSize + 18);
    ctx.fillText('x (nm)', offX + plotSize / 2, offY + plotSize + 34);

    ctx.textAlign = 'right';
    ctx.fillText(`${L.toFixed(1)}`, offX - 4, offY + 10);
    ctx.fillText('0', offX - 4, offY + plotSize / 2);
    ctx.fillText(`-${L.toFixed(1)}`, offX - 4, offY + plotSize);

    ctx.save();
    ctx.translate(14, offY + plotSize / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('y (nm)', 0, 0);
    ctx.restore();

    // Title
    if (title) {
      ctx.fillStyle = '#00d4ff';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(title, W / 2, 22);
    }

    // |ψ|² label
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('|ψ(x,y)|² (normalized)', W / 2, offY - 8);

  }, [density, potential, N, domainSize, title]);

  return (
    <canvas
      ref={canvasRef}
      width={520}
      height={440}
      className="w-full h-full"
    />
  );
}
