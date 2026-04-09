import { useEffect, useRef } from 'react';
import { Atom, Zap, Layers, ChevronDown } from 'lucide-react';

interface HeroProps {
  onEnter: () => void;
}

export default function Hero({ onEnter }: HeroProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef(0);
  const animRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const W = canvas.width;
      const H = canvas.height;
      const t = timeRef.current;
      ctx.clearRect(0, 0, W, H);

      // Draw multiple quantum wave functions
      const waves = [
        { k: 2, E: 1.0, color: '#00d4ff', alpha: 0.4, yOffset: H * 0.35 },
        { k: 4, E: 4.0, color: '#00ff88', alpha: 0.3, yOffset: H * 0.50 },
        { k: 6, E: 9.0, color: '#0099ff', alpha: 0.25, yOffset: H * 0.65 },
        { k: 3, E: 2.25, color: '#00e5cc', alpha: 0.2, yOffset: H * 0.42 },
      ];

      for (const wave of waves) {
        const { k, E, color, alpha, yOffset } = wave;
        const omega = E * 0.5;
        const amp = H * 0.06;

        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = alpha;

        for (let x = 0; x <= W; x += 1) {
          const dxW = x - W / 2;
          const psi = amp * Math.sin(k * x * 0.015 - omega * t * 0.02) *
            Math.exp(-(dxW * dxW) / (W * W * 0.4));
          const y = yOffset + psi;
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Draw probability density as filled area
        ctx.beginPath();
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha * 0.25;
        ctx.moveTo(0, yOffset);
        for (let x = 0; x <= W; x += 1) {
          const dxW = x - W / 2;
          const psi = amp * Math.sin(k * x * 0.015 - omega * t * 0.02) *
            Math.exp(-(dxW * dxW) / (W * W * 0.4));
          ctx.lineTo(x, yOffset + psi);
        }
        ctx.lineTo(W, yOffset);
        ctx.closePath();
        ctx.fill();
      }

      // Draw potential well outline
      ctx.globalAlpha = 0.15;
      ctx.strokeStyle = '#f0a500';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const wellL = W * 0.3, wellR = W * 0.7, wellTop = H * 0.2, wellBot = H * 0.8;
      ctx.moveTo(wellL - W * 0.1, wellTop);
      ctx.lineTo(wellL, wellTop);
      ctx.lineTo(wellL, wellBot);
      ctx.lineTo(wellR, wellBot);
      ctx.lineTo(wellR, wellTop);
      ctx.lineTo(wellR + W * 0.1, wellTop);
      ctx.stroke();

      // Floating particles
      for (let i = 0; i < 20; i++) {
        const px = (W * ((i * 137.508 + t * 0.05) % 1));
        const py = (H * ((i * 93.7 + t * 0.03) % 1));
        const radius = 1 + Math.sin(t * 0.1 + i) * 0.5;
        ctx.globalAlpha = 0.15 + 0.1 * Math.sin(t * 0.05 + i);
        ctx.fillStyle = i % 3 === 0 ? '#00d4ff' : i % 3 === 1 ? '#00ff88' : '#0099ff';
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      timeRef.current += 1;
      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const features = [
    { icon: Atom, title: '1D & 2D Solver', desc: 'Finite difference method with matrix eigenvalue decomposition' },
    { icon: Zap, title: 'Quantum Tunneling', desc: 'Time-dependent Schrödinger via Crank-Nicolson propagation' },
    { icon: Layers, title: 'MOSFET Model', desc: 'Triangular well subband quantization in nano-scale channels' },
  ];

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden">
      {/* Animated background */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ opacity: 0.7 }}
      />

      {/* Radial gradient overlay */}
      <div className="absolute inset-0 bg-radial-gradient pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-transparent to-slate-950/80" />

      {/* Content */}
      <div className="relative z-10 text-center max-w-4xl mx-auto px-4">
        <div className="inline-flex items-center gap-2 bg-cyan-950/60 border border-cyan-700/50 rounded-full px-4 py-1.5 text-xs text-cyan-400 font-mono mb-6 backdrop-blur">
          <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
          Research-Grade Quantum Simulator
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold mb-4 leading-tight">
          <span className="text-white">QuantumLab</span>
          <span className="text-cyan-400"> Pro</span>
        </h1>

        <h2 className="text-lg sm:text-xl text-slate-300 mb-3 font-medium">
          Advanced Schrödinger Equation Simulator
        </h2>
        <h3 className="text-base text-slate-500 mb-8">
          for Nano-Scale Semiconductor Devices
        </h3>

        <p className="text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed text-sm">
          Numerically solve the time-independent and time-dependent Schrödinger equation in 1D and 2D.
          Explore quantum wells, tunneling barriers, and MOSFET channel quantization with real-time
          interactive simulations powered by finite difference methods and sparse matrix solvers.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center mb-16">
          <button
            onClick={onEnter}
            className="px-8 py-3.5 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-xl transition-all shadow-2xl shadow-cyan-900/50 text-sm border border-cyan-400/30"
          >
            Launch Simulator
          </button>
          <button
            onClick={onEnter}
            className="px-8 py-3.5 bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 font-semibold rounded-xl transition-all border border-slate-600 text-sm backdrop-blur"
          >
            View Theory
          </button>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 text-left">
          {features.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="bg-slate-900/70 backdrop-blur border border-slate-700/50 rounded-xl p-4 hover:border-cyan-700/50 transition-all"
            >
              <div className="w-9 h-9 rounded-lg bg-cyan-950 border border-cyan-800/50 flex items-center justify-center mb-3">
                <Icon size={18} className="text-cyan-400" />
              </div>
              <div className="font-semibold text-slate-200 text-sm mb-1">{title}</div>
              <div className="text-xs text-slate-500 leading-relaxed">{desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-slate-600">
        <span className="text-xs">Scroll to explore</span>
        <ChevronDown size={16} className="animate-bounce" />
      </div>

      {/* Tagline */}
      <div className="absolute bottom-4 left-0 right-0 text-center text-xs text-slate-700 italic">
        "Simulating Quantum Physics Inside the Smallest Transistors on Earth"
      </div>
    </div>
  );
}
