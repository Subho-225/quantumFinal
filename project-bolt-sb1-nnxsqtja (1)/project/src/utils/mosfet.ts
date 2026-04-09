import { getKineticConstant, linspace, normalizeWavefunction } from './quantum';
import { tridiagEigen } from './matrixOps';

export interface MOSFETParams {
  electricField: number;    // MV/m
  effectiveMass: number;    // in units of m_e
  wellDepth: number;        // eV (oxide barrier height)
  oxideThickness: number;   // nm
  domainWidth: number;      // nm (into semiconductor)
  numPoints: number;
  numSubbands: number;
}

export interface MOSFETResult {
  z: Float64Array;
  energies: Float64Array;
  wavefunctions: Float64Array[];
  potential: Float64Array;
  electronDensity: Float64Array;
  occupiedSubbands: number;
}

export function solveMOSFET(params: MOSFETParams): MOSFETResult {
  const {
    electricField,
    effectiveMass,
    wellDepth,
    domainWidth,
    numPoints,
    numSubbands,
  } = params;

  // z: 0 = oxide interface, into semiconductor
  const z = linspace(0, domainWidth, numPoints);
  const dz = z[1] - z[0];

  // Triangular potential well due to electric field at oxide interface
  // V(z) = -e*F*z for z > 0 (in semiconductor)
  // V(z) = wellDepth (oxide barrier) for z <= 0
  // F in MV/m = 10^6 V/m, z in nm = 10^-9 m
  // eV = e * V, so V(z) [eV] = -F[MV/m] * z[nm] * 10^6 * 10^-9 = -F * z * 10^-3
  const F_eV_per_nm = electricField * 1e6 * 1e-9;  // eV/nm (= F [MV/m] * 1e-3)

  const V = new Float64Array(numPoints);
  for (let i = 0; i < numPoints; i++) {
    V[i] = -F_eV_per_nm * z[i];
  }
  // Hard wall at z = 0 (oxide interface)
  V[0] = wellDepth;

  const C = getKineticConstant(effectiveMass);
  const t = C / (dz * dz);

  const diag = new Float64Array(numPoints);
  const offDiag = new Float64Array(numPoints - 1);

  for (let i = 0; i < numPoints; i++) {
    diag[i] = 2 * t + V[i];
  }
  for (let i = 0; i < numPoints - 1; i++) {
    offDiag[i] = -t;
  }

  const k = Math.min(numSubbands, numPoints - 2);
  const { values, vectors } = tridiagEigen(diag, offDiag, k);

  // Normalize wavefunctions
  const wavefunctions = vectors.map(psi => normalizeWavefunction(psi, dz));

  // Compute electron density (assume each subband below Fermi level contributes)
  // Simplified: use Boltzmann occupation
  const kT = 0.026; // eV at room temperature
  const E0 = values[0];
  const electronDensity = new Float64Array(numPoints);

  const occupiedSubbands = Math.min(k, values.length);
  for (let n = 0; n < occupiedSubbands; n++) {
    const En = values[n];
    const occupation = Math.exp(-(En - E0) / kT);
    for (let i = 0; i < numPoints; i++) {
      const psiN = wavefunctions[n][i];
      electronDensity[i] += occupation * psiN * psiN;
    }
  }

  // Normalize electron density
  let maxDens = 0;
  for (let i = 0; i < numPoints; i++) if (electronDensity[i] > maxDens) maxDens = electronDensity[i];
  if (maxDens > 0) for (let i = 0; i < numPoints; i++) electronDensity[i] /= maxDens;

  return {
    z,
    energies: values,
    wavefunctions,
    potential: V,
    electronDensity,
    occupiedSubbands,
  };
}
