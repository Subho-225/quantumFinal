import { getKineticConstant, linspace, gaussianWavePacket } from './quantum';
import { tridiagSolveComplex } from './matrixOps';

export interface TunnelingParams {
  effectiveMass: number;
  barrierHeight: number;   // eV
  barrierWidth: number;    // nm
  barrierCenter: number;   // nm (position in domain)
  waveEnergy: number;      // eV (central energy of packet)
  domainSize: number;      // nm
  numPoints: number;
  dt: number;              // time step in fs
}

export interface TunnelingState {
  x: Float64Array;
  re: Float64Array;
  im: Float64Array;
  density: Float64Array;
  potential: Float64Array;
  time: number;
  transmissionCoeff: number;
  reflectionCoeff: number;
}

export class TunnelingSimulator {
  private x: Float64Array;
  private re: Float64Array;
  private im: Float64Array;
  private V: Float64Array;
  private params: TunnelingParams;
  private time: number = 0;
  private dx: number;
  private dt: number;
  private C: number;

  // Crank-Nicolson coefficients
  private aRe!: Float64Array;
  private aIm!: Float64Array;
  private bRe!: Float64Array;
  private bIm!: Float64Array;
  private cUpperRe!: Float64Array;
  private cUpperIm!: Float64Array;

  constructor(params: TunnelingParams) {
    this.params = params;
    const { domainSize, numPoints } = params;
    this.x = linspace(-domainSize / 2, domainSize / 2, numPoints);
    this.dx = this.x[1] - this.x[0];
    this.C = getKineticConstant(params.effectiveMass);

    // Convert dt from fs to natural units (eV·fs ≈ 0.6582 ħ)
    // Using ħ ≈ 0.6582 eV·fs
    this.dt = params.dt * 0.6582 / 1000; // convert fs to eV^-1 natural unit

    this.V = this.buildPotential();
    this.setupCrankNicolson();

    // Initialize wave packet to the left of barrier
    const x0 = -domainSize / 4;
    const sigma = domainSize / 16;
    // k0 from energy: E = ħ²k²/(2m) => k = sqrt(2mE)/ħ
    // In our units: k0 = sqrt(E/C) nm^-1
    const k0 = Math.sqrt(Math.max(0, params.waveEnergy / this.C));
    const { re, im } = gaussianWavePacket(this.x, x0, sigma, k0);
    this.re = re;
    this.im = im;
  }

  private buildPotential(): Float64Array {
    const { barrierHeight, barrierWidth, barrierCenter } = this.params;
    const n = this.x.length;
    const V = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const xi = this.x[i];
      if (Math.abs(xi - barrierCenter) <= barrierWidth / 2) {
        V[i] = barrierHeight;
      }
    }
    return V;
  }

  private setupCrankNicolson(): void {
    const n = this.x.length;
    const dx2 = this.dx * this.dx;
    const r = this.C * this.dt / (2 * dx2);

    // CN scheme: (I + iH*dt/2ħ) ψ^{n+1} = (I - iH*dt/2ħ) ψ^n
    // In our units (ħ=1): (I + i*H*dt/2) ψ^{n+1} = (I - i*H*dt/2) ψ^n
    // H diagonal: 2*C/dx² + V[i]
    // H off-diagonal: -C/dx²

    this.aRe = new Float64Array(n).fill(0);
    this.aIm = new Float64Array(n).fill(r);
    this.cUpperRe = new Float64Array(n).fill(0);
    this.cUpperIm = new Float64Array(n).fill(r);

    this.bRe = new Float64Array(n);
    this.bIm = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      this.bRe[i] = 1;
      this.bIm[i] = -(2 * r + this.V[i] * this.dt / 2);
    }
  }

  step(numSteps: number = 5): TunnelingState {
    const n = this.x.length;

    for (let s = 0; s < numSteps; s++) {
      // Build RHS: (I - i*H*dt/2) ψ
      const rRe = new Float64Array(n);
      const rIm = new Float64Array(n);
      const dx2 = this.dx * this.dx;
      const r = this.C * this.dt / (2 * dx2);

      for (let i = 0; i < n; i++) {
        const diagRe = 1;
        const diagIm = 2 * r + this.V[i] * this.dt / 2;
        rRe[i] = diagRe * this.re[i] - diagIm * this.im[i];
        rIm[i] = diagRe * this.im[i] + diagIm * this.re[i];

        if (i > 0) {
          rRe[i] += r * this.im[i - 1];
          rIm[i] -= r * this.re[i - 1];
        }
        if (i < n - 1) {
          rRe[i] += r * this.im[i + 1];
          rIm[i] -= r * this.re[i + 1];
        }
      }

      // Zero boundary conditions
      rRe[0] = rIm[0] = rRe[n - 1] = rIm[n - 1] = 0;

      const { re: newRe, im: newIm } = tridiagSolveComplex(
        this.aRe, this.aIm,
        this.bRe, this.bIm,
        this.cUpperRe, this.cUpperIm,
        rRe, rIm
      );

      // Absorbing boundaries (damp near edges)
      const absorbWidth = Math.floor(n * 0.1);
      for (let i = 0; i < absorbWidth; i++) {
        const ratio = (absorbWidth - i) / (absorbWidth * 0.5);
        const damp = Math.exp(-(ratio * ratio));
        newRe[i] *= damp;
        newIm[i] *= damp;
        newRe[n - 1 - i] *= damp;
        newIm[n - 1 - i] *= damp;
      }

      this.re = newRe;
      this.im = newIm;
      this.time += this.dt;
    }

    const density = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      density[i] = this.re[i] * this.re[i] + this.im[i] * this.im[i];
    }

    // Compute transmission and reflection
    const barrierIdx = Math.floor(n / 2);
    let leftNorm = 0, rightNorm = 0;
    for (let i = 0; i < barrierIdx; i++) leftNorm += density[i] * this.dx;
    for (let i = barrierIdx; i < n; i++) rightNorm += density[i] * this.dx;
    const totalNorm = leftNorm + rightNorm;

    return {
      x: this.x,
      re: this.re.slice(),
      im: this.im.slice(),
      density,
      potential: this.V,
      time: this.time,
      transmissionCoeff: totalNorm > 0 ? rightNorm / totalNorm : 0,
      reflectionCoeff: totalNorm > 0 ? leftNorm / totalNorm : 1,
    };
  }

  reset(newParams?: Partial<TunnelingParams>): void {
    if (newParams) {
      this.params = { ...this.params, ...newParams };
      this.V = this.buildPotential();
      this.dt = this.params.dt * 0.6582 / 1000;
      this.setupCrankNicolson();
    }
    const domainSize = this.params.domainSize;
    const x0 = -domainSize / 4;
    const sigma = domainSize / 16;
    const k0 = Math.sqrt(Math.max(0, this.params.waveEnergy / this.C));
    const { re, im } = gaussianWavePacket(this.x, x0, sigma, k0);
    this.re = re;
    this.im = im;
    this.time = 0;
    this.setupCrankNicolson();
  }

  getPotential(): Float64Array { return this.V; }
  getX(): Float64Array { return this.x; }
}

export function analyticalTransmission(
  energy: number,
  barrierHeight: number,
  barrierWidth: number,
  effectiveMass: number
): number {
  if (energy >= barrierHeight) {
    // Propagating
    const C = getKineticConstant(effectiveMass);
    const k1 = Math.sqrt(Math.max(0, energy / C));
    const k2 = Math.sqrt(Math.max(0, (energy - barrierHeight) / C));
    if (k2 === 0) return 0;
    const kL = k2 * barrierWidth;
    const kDiff = k1 * k1 - k2 * k2;
    const sinKL = Math.sin(kL);
    const T = 1 / (1 + (kDiff * kDiff * sinKL * sinKL) / (4 * k1 * k1 * k2 * k2));
    return T;
  } else {
    // Evanescent
    const C = getKineticConstant(effectiveMass);
    const k1 = Math.sqrt(Math.max(0, energy / C));
    const kappa = Math.sqrt(Math.max(0, (barrierHeight - energy) / C));
    if (kappa === 0) return 1;
    const kL = kappa * barrierWidth;
    const sinhVal = (Math.exp(kL) - Math.exp(-kL)) / 2;
    const sinh2 = sinhVal * sinhVal;
    const kSum = k1 * k1 + kappa * kappa;
    const T = 1 / (1 + (kSum * kSum * sinh2) / (4 * k1 * k1 * kappa * kappa));
    return T;
  }
}
