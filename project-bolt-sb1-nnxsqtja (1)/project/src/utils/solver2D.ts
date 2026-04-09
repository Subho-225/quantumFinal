import { getKineticConstant, linspace } from './quantum';
import { lanczos } from './matrixOps';

export interface Solver2DParams {
  effectiveMass: number;
  gridSize: number;      // N (NxN grid)
  domainSize: number;    // nm
  numEigen: number;
  potentialMap?: number[];  // NxN flattened potential in eV
  potentialType: '2d_well' | 'harmonic_2d' | 'double_well' | 'custom';
}

export interface Solver2DResult {
  x: Float64Array;
  y: Float64Array;
  energies: Float64Array;
  densities: Float64Array[];  // |ψ|² on NxN grid
  wavefunctions: Float64Array[];
  potential: Float64Array;
}

function build2DPotential(
  x: Float64Array,
  y: Float64Array,
  params: Solver2DParams
): Float64Array {
  const N = x.length;
  const V = new Float64Array(N * N);
  const Lx = params.domainSize;
  const Ly = params.domainSize;

  switch (params.potentialType) {
    case '2d_well':
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const xi = x[j], yi = y[i];
          const inX = Math.abs(xi) < Lx * 0.3;
          const inY = Math.abs(yi) < Ly * 0.3;
          V[i * N + j] = (inX && inY) ? 0 : 20;
        }
      }
      break;

    case 'harmonic_2d':
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          V[i * N + j] = 0.5 * (x[j] * x[j] + y[i] * y[i]);
        }
      }
      break;

    case 'double_well': {
      const a = Lx * 0.2;
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const xi = x[j], yi = y[i];
          const r2 = xi * xi + yi * yi;
          const a2 = a * a;
          const t2 = r2 / a2;
          V[i * N + j] = Math.max(0, -2 * t2 + t2 * t2);
        }
      }
      break;
    }

    case 'custom':
      if (params.potentialMap && params.potentialMap.length === N * N) {
        for (let i = 0; i < N * N; i++) V[i] = params.potentialMap[i];
      }
      break;
  }

  return V;
}

export function solve2D(params: Solver2DParams): Solver2DResult {
  const { gridSize: N, effectiveMass, numEigen } = params;
  const L = params.domainSize / 2;
  const x = linspace(-L, L, N);
  const y = linspace(-L, L, N);
  const dx = x[1] - x[0];
  const V = build2DPotential(x, y, params);

  const C = getKineticConstant(effectiveMass);
  const t = C / (dx * dx);
  const totalN = N * N;

  // Sparse matvec for H = I⊗H_x + H_y⊗I + V
  function matvec(psi: Float64Array): Float64Array {
    const result = new Float64Array(totalN);

    for (let iy = 0; iy < N; iy++) {
      for (let ix = 0; ix < N; ix++) {
        const idx = iy * N + ix;
        const psiVal = psi[idx];

        // Diagonal: (2*t + 2*t + V) * psi
        result[idx] += (4 * t + V[idx]) * psiVal;

        // x-direction coupling
        if (ix > 0) result[idx] += -t * psi[iy * N + (ix - 1)];
        if (ix < N - 1) result[idx] += -t * psi[iy * N + (ix + 1)];

        // y-direction coupling
        if (iy > 0) result[idx] += -t * psi[(iy - 1) * N + ix];
        if (iy < N - 1) result[idx] += -t * psi[(iy + 1) * N + ix];
      }
    }

    return result;
  }

  const k = Math.min(numEigen, 6);
  const { values, vectors } = lanczos(matvec, totalN, k, Math.min(60, totalN));

  const densities: Float64Array[] = vectors.map(psi => {
    const rho = new Float64Array(totalN);
    let maxVal = 0;
    for (let i = 0; i < totalN; i++) {
      rho[i] = psi[i] * psi[i];
      if (rho[i] > maxVal) maxVal = rho[i];
    }
    if (maxVal > 0) for (let i = 0; i < totalN; i++) rho[i] /= maxVal;
    return rho;
  });

  return { x, y, energies: values, densities, wavefunctions: vectors, potential: V };
}
