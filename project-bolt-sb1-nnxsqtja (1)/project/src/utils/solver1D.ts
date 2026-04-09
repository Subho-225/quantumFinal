import { getKineticConstant, linspace, normalizeWavefunction } from './quantum';
import { tridiagEigen } from './matrixOps';

export type PotentialType = 'infinite_well' | 'finite_well' | 'harmonic' | 'custom';

export interface Solver1DParams {
  potentialType: PotentialType;
  effectiveMass: number;   // in units of m_e
  wellWidth: number;        // nm
  wellDepth: number;        // eV (for finite well)
  numPoints: number;
  numEigen: number;
  customPotential?: number[];  // eV values at each grid point
  harmonicOmega?: number;     // eV/nm² for harmonic V = 0.5 * omega * x²
}

export interface Solver1DResult {
  x: Float64Array;
  energies: Float64Array;
  wavefunctions: Float64Array[];
  potential: Float64Array;
}

function buildPotential(
  x: Float64Array,
  params: Solver1DParams
): Float64Array {
  const n = x.length;
  const V = new Float64Array(n);
  const L = params.wellWidth;
  const xMin = x[0];
  const xMax = x[n - 1];
  const center = (xMin + xMax) / 2;

  switch (params.potentialType) {
    case 'infinite_well':
      for (let i = 0; i < n; i++) {
        const xi = x[i];
        if (xi <= center - L / 2 || xi >= center + L / 2) {
          V[i] = 100;
        }
      }
      break;

    case 'finite_well':
      for (let i = 0; i < n; i++) {
        const xi = x[i];
        if (xi < center - L / 2 || xi > center + L / 2) {
          V[i] = params.wellDepth;
        }
      }
      break;

    case 'harmonic': {
      const omega = params.harmonicOmega ?? 0.5;
      for (let i = 0; i < n; i++) {
        const diff = x[i] - center;
        V[i] = 0.5 * omega * diff * diff;
      }
      break;
    }

    case 'custom':
      if (params.customPotential && params.customPotential.length === n) {
        for (let i = 0; i < n; i++) V[i] = params.customPotential[i];
      }
      break;
  }

  return V;
}

export function solve1D(params: Solver1DParams): Solver1DResult {
  const { numPoints, effectiveMass, numEigen } = params;
  const L = params.wellWidth;
  const domainSize = L * 3;
  const x = linspace(-domainSize / 2, domainSize / 2, numPoints);
  const dx = x[1] - x[0];

  const V = buildPotential(x, params);
  const C = getKineticConstant(effectiveMass);
  const t = C / (dx * dx);

  // Find potential minimum for energy offset to improve numerical stability
  let Vmin = V[0];
  for (let i = 1; i < numPoints; i++) {
    if (V[i] < Vmin) Vmin = V[i];
  }

  // Build tridiagonal Hamiltonian with energy offset
  const diag = new Float64Array(numPoints);
  const offDiag = new Float64Array(numPoints - 1);

  for (let i = 0; i < numPoints; i++) {
    diag[i] = 2 * t + (V[i] - Vmin);
  }
  for (let i = 0; i < numPoints - 1; i++) {
    offDiag[i] = -t;
  }

  const k = Math.min(numEigen, Math.max(3, numPoints - 10));
  const { values, vectors } = tridiagEigen(diag, offDiag, k);

  if (!values || values.length === 0 || !vectors || vectors.length === 0) {
    console.error('Eigenvalue solver returned empty results');
    return {
      x,
      energies: new Float64Array([0]),
      wavefunctions: [new Float64Array(numPoints).fill(0)],
      potential: V,
    };
  }

  // Shift energies back
  const shiftedEnergies = new Float64Array(values.length);
  for (let i = 0; i < values.length; i++) {
    const e = values[i];
    shiftedEnergies[i] = isFinite(e) ? e + Vmin : Vmin;
  }

  // Normalize wavefunctions
  const wavefunctions = vectors.map(psi => {
    try {
      return normalizeWavefunction(psi, dx);
    } catch {
      return psi;
    }
  });

  return { x, energies: shiftedEnergies, wavefunctions, potential: V };
}
