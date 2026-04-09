export const HBAR = 1.0546e-34;
export const ME = 9.109e-31;
export const EV = 1.602e-19;

// ħ²/(2mₑ) in eV·nm²
export const HBAR2_OVER_2ME = 0.038099820;

export function getKineticConstant(effectiveMass: number): number {
  return HBAR2_OVER_2ME / effectiveMass;
}

export function normalizeWavefunction(psi: Float64Array, dx: number): Float64Array {
  let norm2 = 0;
  for (let i = 0; i < psi.length; i++) norm2 += psi[i] * psi[i] * dx;
  const norm = Math.sqrt(norm2);
  const result = new Float64Array(psi.length);
  for (let i = 0; i < psi.length; i++) result[i] = psi[i] / norm;
  return result;
}

export function normalizeWavefunctionComplex(
  re: Float64Array,
  im: Float64Array,
  dx: number
): { re: Float64Array; im: Float64Array } {
  let norm2 = 0;
  for (let i = 0; i < re.length; i++) norm2 += (re[i] * re[i] + im[i] * im[i]) * dx;
  const norm = Math.sqrt(norm2);
  const normRe = new Float64Array(re.length);
  const normIm = new Float64Array(im.length);
  for (let i = 0; i < re.length; i++) {
    normRe[i] = re[i] / norm;
    normIm[i] = im[i] / norm;
  }
  return { re: normRe, im: normIm };
}

export function computeProbabilityDensity(psi: Float64Array): Float64Array {
  const rho = new Float64Array(psi.length);
  for (let i = 0; i < psi.length; i++) rho[i] = psi[i] * psi[i];
  return rho;
}

export function computeProbabilityDensityComplex(
  re: Float64Array,
  im: Float64Array
): Float64Array {
  const rho = new Float64Array(re.length);
  for (let i = 0; i < re.length; i++) rho[i] = re[i] * re[i] + im[i] * im[i];
  return rho;
}

export function linspace(start: number, end: number, n: number): Float64Array {
  const arr = new Float64Array(n);
  const step = (end - start) / (n - 1);
  for (let i = 0; i < n; i++) arr[i] = start + i * step;
  return arr;
}

export function gaussianWavePacket(
  x: Float64Array,
  x0: number,
  sigma: number,
  k0: number
): { re: Float64Array; im: Float64Array } {
  const n = x.length;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const xi = x[i];
    const dx2 = (xi - x0) * (xi - x0);
    const env = Math.exp(-dx2 / (4 * sigma * sigma));
    re[i] = env * Math.cos(k0 * xi);
    im[i] = env * Math.sin(k0 * xi);
  }
  const dx = x[1] - x[0];
  return normalizeWavefunctionComplex(re, im, dx);
}
