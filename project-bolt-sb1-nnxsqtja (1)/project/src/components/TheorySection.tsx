import { BookOpen, Zap, Layers, Cpu } from 'lucide-react';

const sections = [
  {
    id: 'schrodinger',
    icon: BookOpen,
    title: 'The Schrödinger Equation',
    color: 'cyan',
    equation: '-ħ²/2m · ∇²ψ + V(x)ψ = Eψ',
    content: [
      {
        subtitle: 'What it means',
        text: 'The time-independent Schrödinger equation is the quantum equivalent of Newton\'s second law. It describes how the quantum state ψ (wavefunction) of a particle evolves in a potential V(x). The left side is the Hamiltonian operator H acting on ψ, and E is the total energy.',
      },
      {
        subtitle: 'Finite Difference Method',
        text: 'We discretize space into N grid points separated by Δx. The second derivative is approximated as:\nd²ψ/dx² ≈ (ψᵢ₊₁ - 2ψᵢ + ψᵢ₋₁) / Δx²\nThis transforms the differential equation into a matrix eigenvalue problem: Hψ = Eψ, where H is a tridiagonal N×N matrix.',
        code: 'H[i,i] = ħ²/(m·Δx²) + V[i]\nH[i,i±1] = -ħ²/(2m·Δx²)',
      },
    ],
  },
  {
    id: 'confinement',
    icon: Layers,
    title: 'Quantum Confinement',
    color: 'emerald',
    equation: 'Eₙ = n²π²ħ²/(2mL²)',
    content: [
      {
        subtitle: 'Physical Origin',
        text: 'When a particle is confined to a nanometer-scale region, quantum mechanics demands that its wavefunction must fit boundary conditions. Only specific wavelengths (and thus energies) are allowed — these are called quantized energy levels.',
      },
      {
        subtitle: 'Device Impact',
        text: 'In semiconductor quantum wells (L ~ 5-20 nm), the energy spacing ΔE ~ meV-eV becomes comparable to thermal energy kT ≈ 26 meV at room temperature, fundamentally changing optical and electronic properties. This is exploited in laser diodes, LEDs, and HEMT transistors.',
      },
    ],
  },
  {
    id: 'tunneling',
    icon: Zap,
    title: 'Quantum Tunneling',
    color: 'amber',
    equation: 'T ≈ exp(-2·d·√(2m*(V₀-E))/ħ)',
    content: [
      {
        subtitle: 'Classical Impossibility',
        text: 'Classically, a particle with energy E < V₀ cannot pass through a barrier of height V₀. Quantum mechanically, the wavefunction decays exponentially inside the barrier but remains non-zero, giving a finite transmission probability.',
      },
      {
        subtitle: 'Crank-Nicolson Method',
        text: 'We solve the time-dependent Schrödinger equation (iħ ∂ψ/∂t = Hψ) using the Crank-Nicolson implicit scheme, which is unconditionally stable and unitary (norm-conserving):\n(I + iHΔt/2ħ)ψⁿ⁺¹ = (I - iHΔt/2ħ)ψⁿ',
        code: 'κ = √(2m*(V₀-E)) / ħ\nT = 1 / [1 + (V₀²sinh²(κd)) / (4E(V₀-E))]',
      },
      {
        subtitle: 'Applications',
        text: 'Tunneling underlies: scanning tunneling microscopy (STM), tunnel diodes, flash memory cells, and gate oxide leakage in MOSFETs. At oxide thicknesses below ~2 nm, direct tunneling becomes the dominant leakage mechanism.',
      },
    ],
  },
  {
    id: 'mosfet',
    icon: Cpu,
    title: 'MOSFET Quantum Behavior',
    color: 'rose',
    equation: 'V(z) = -eF·z (triangular well)',
    content: [
      {
        subtitle: 'Sub-10nm Scaling',
        text: 'As MOSFET channel lengths shrink below 10 nm, quantum effects become critical. The gate electric field (F ~ 1-20 MV/m) creates a triangular potential well at the SiO₂/Si interface, quantizing carrier motion in the vertical direction.',
      },
      {
        subtitle: 'Subbands',
        text: 'Instead of a 3D free-electron gas, carriers occupy discrete 2D subbands. The lowest subband energy E₁ determines the threshold voltage, and inter-subband spacing affects transport. These subbands shift with gate voltage, causing quantum capacitance effects.',
      },
      {
        subtitle: 'Triangular Well Approximation',
        text: 'The Airy function solution gives subband energies:\nEₙ = [ħ²/(2m*)]^(1/3) · [3πeF(n+3/4)/2]^(2/3)\nFor the first subband (n=0), this approximately equals:\nE₁ ≈ 1.5 · (ħ²e²F²/2m*)^(1/3)',
        code: 'E₁(Si) ≈ 0.045 eV  at F = 5 MV/m\nE₂ - E₁ ≈ 20-50 meV  (subband spacing)',
      },
    ],
  },
];

const colorMap: Record<string, string> = {
  cyan: 'border-cyan-500/30 bg-cyan-950/20',
  emerald: 'border-emerald-500/30 bg-emerald-950/20',
  amber: 'border-amber-500/30 bg-amber-950/20',
  rose: 'border-rose-500/30 bg-rose-950/20',
};

const titleColorMap: Record<string, string> = {
  cyan: 'text-cyan-400',
  emerald: 'text-emerald-400',
  amber: 'text-amber-400',
  rose: 'text-rose-400',
};

const eqColorMap: Record<string, string> = {
  cyan: 'border-cyan-700/50 bg-cyan-950/30 text-cyan-300',
  emerald: 'border-emerald-700/50 bg-emerald-950/30 text-emerald-300',
  amber: 'border-amber-700/50 bg-amber-950/30 text-amber-300',
  rose: 'border-rose-700/50 bg-rose-950/30 text-rose-300',
};

export default function TheorySection() {
  return (
    <div className="max-w-screen-xl mx-auto px-4 py-12">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-bold text-white mb-3">Quantum Theory Reference</h2>
        <p className="text-slate-400 max-w-2xl mx-auto">
          A concise but rigorous overview of the physics implemented in this simulator,
          from first principles to numerical methods.
        </p>
      </div>

      <div className="space-y-8">
        {sections.map(section => {
          const Icon = section.icon;
          return (
            <div
              key={section.id}
              className={`rounded-2xl border p-6 ${colorMap[section.color]}`}
            >
              <div className="flex items-start gap-4 mb-4">
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${eqColorMap[section.color]}`}>
                  <Icon size={20} />
                </div>
                <div className="flex-1">
                  <h3 className={`text-xl font-bold mb-2 ${titleColorMap[section.color]}`}>
                    {section.title}
                  </h3>
                  <div className={`inline-block px-4 py-2 rounded-lg border font-mono text-sm mb-4 ${eqColorMap[section.color]}`}>
                    {section.equation}
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6 pl-14">
                {section.content.map((item, i) => (
                  <div key={i}>
                    <h4 className={`text-sm font-semibold mb-2 uppercase tracking-wide ${titleColorMap[section.color]}`}>
                      {item.subtitle}
                    </h4>
                    <p className="text-slate-400 text-sm leading-relaxed whitespace-pre-line mb-2">
                      {item.text}
                    </p>
                    {'code' in item && item.code && (
                      <div className="bg-slate-900/80 border border-slate-700 rounded-lg p-3 font-mono text-xs text-slate-300 whitespace-pre">
                        {item.code}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Numerical methods summary */}
      <div className="mt-12 bg-slate-900/60 border border-slate-700/50 rounded-2xl p-6">
        <h3 className="text-lg font-bold text-slate-200 mb-4">Numerical Methods Summary</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: '1D Eigenvalue', method: 'QL Algorithm', detail: 'Symmetric tridiagonal, O(N²)' },
            { label: '2D Eigenvalue', method: 'Lanczos', detail: 'Sparse Krylov subspace, O(kN)' },
            { label: 'Time Evolution', method: 'Crank-Nicolson', detail: 'Unitary, unconditionally stable' },
            { label: 'Boundary Cond.', method: 'Dirichlet + Absorbing', detail: 'ψ=0 at walls, damped edges' },
          ].map(item => (
            <div key={item.label} className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
              <div className="text-xs text-slate-500 mb-1">{item.label}</div>
              <div className="text-sm font-semibold text-cyan-400">{item.method}</div>
              <div className="text-xs text-slate-500 mt-0.5">{item.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
