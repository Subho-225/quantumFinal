/**
 * Symmetric tridiagonal eigenvalue solver using the QL algorithm with implicit shifts.
 * Based on the classical Householder reduction + QL iteration.
 * Returns the first `numEigen` eigenvalues and eigenvectors sorted ascending.
 */
export function tridiagEigen(
  diag: Float64Array,
  offDiag: Float64Array,
  numEigen: number
): { values: Float64Array; vectors: Float64Array[] } {
  const n = diag.length;
  const d = new Float64Array(diag);
  const e = new Float64Array(n);
  for (let i = 1; i < n; i++) e[i] = offDiag[i - 1];

  // Build identity matrix for eigenvectors
  const Z = Array.from({ length: n }, (_, i) => {
    const row = new Float64Array(n);
    row[i] = 1;
    return row;
  });

  const maxIter = 50;
  for (let l = 0; l < n; l++) {
    let iter = 0;
    let m: number;
    do {
      for (m = l; m < n - 1; m++) {
        const dd = Math.abs(d[m]) + Math.abs(d[m + 1]);
        if (Math.abs(e[m + 1]) + dd === dd) break;
      }
      if (m !== l) {
        if (iter++ >= maxIter) break;
        let g = (d[l + 1] - d[l]) / (2.0 * e[l + 1]);
        let r = Math.hypot(g, 1.0);
        g = d[m] - d[l] + e[l + 1] / (g + Math.sign(g) * r);
        let s = 1.0, c = 1.0, p = 0.0;
        let i: number;
        for (i = m - 1; i >= l; i--) {
          let f = s * e[i + 1];
          let b = c * e[i + 1];
          r = Math.hypot(f, g);
          e[i + 2] = r;
          if (r === 0.0) {
            d[i + 1] -= p;
            e[m + 1] = 0.0;
            break;
          }
          s = f / r;
          c = g / r;
          g = d[i + 1] - p;
          r = (d[i] - g) * s + 2.0 * c * b;
          p = s * r;
          d[i + 1] = g + p;
          g = c * r - b;
          for (let k = 0; k < n; k++) {
            f = Z[k][i + 1];
            Z[k][i + 1] = s * Z[k][i] + c * f;
            Z[k][i] = c * Z[k][i] - s * f;
          }
        }
        if (r === 0.0 && i >= l) continue;
        d[l] -= p;
        e[l + 1] = g;
        e[m + 1] = 0.0;
      }
    } while (m !== l);
  }

  // Sort eigenvalues ascending and reorder eigenvectors
  const indices = Array.from({ length: n }, (_, i) => i).sort((a, b) => d[a] - d[b]);
  const k = Math.min(numEigen, n);
  const values = new Float64Array(k);
  const vectors: Float64Array[] = [];

  for (let i = 0; i < k; i++) {
    const idx = indices[i];
    values[i] = d[idx];
    const vec = new Float64Array(n);
    for (let j = 0; j < n; j++) vec[j] = Z[j][idx];
    vectors.push(vec);
  }

  return { values, vectors };
}

/**
 * Sparse matrix-vector product for 2D Hamiltonian stored in CSR format.
 * H is stored as: row indices, col indices, values arrays.
 */
export function sparseMatVec(
  rowPtr: Int32Array,
  colIdx: Int32Array,
  vals: Float64Array,
  x: Float64Array
): Float64Array {
  const n = x.length;
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let j = rowPtr[i]; j < rowPtr[i + 1]; j++) {
      sum += vals[j] * x[colIdx[j]];
    }
    y[i] = sum;
  }
  return y;
}

/**
 * Lanczos algorithm to find the first numEigen smallest eigenvalues of
 * a symmetric matrix defined by a matvec function.
 */
export function lanczos(
  matvec: (v: Float64Array) => Float64Array,
  n: number,
  numEigen: number,
  numSteps?: number
): { values: Float64Array; vectors: Float64Array[] } {
  const m = Math.min(numSteps ?? Math.min(80, n), n);
  const alpha = new Float64Array(m);
  const beta = new Float64Array(m);
  const V: Float64Array[] = [];

  // Start with random normalized vector
  let v = new Float64Array(n);
  for (let i = 0; i < n; i++) v[i] = Math.random() - 0.5;
  const v0norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
  for (let i = 0; i < n; i++) v[i] /= v0norm;
  V.push(v.slice());

  let vPrev = new Float64Array(n);

  for (let j = 0; j < m; j++) {
    let w = matvec(V[j]);

    // w = w - beta[j] * vPrev
    if (j > 0) {
      for (let i = 0; i < n; i++) w[i] -= beta[j - 1] * vPrev[i];
    }

    // alpha[j] = V[j]^T w
    let aj = 0;
    for (let i = 0; i < n; i++) aj += V[j][i] * w[i];
    alpha[j] = aj;

    // w = w - alpha[j] * V[j]
    for (let i = 0; i < n; i++) w[i] -= aj * V[j][i];

    // Re-orthogonalize
    for (let k = 0; k <= j; k++) {
      let dot = 0;
      for (let i = 0; i < n; i++) dot += V[k][i] * w[i];
      for (let i = 0; i < n; i++) w[i] -= dot * V[k][i];
    }

    const bj = Math.sqrt(w.reduce((s, x) => s + x * x, 0));
    if (j < m - 1) {
      beta[j] = bj;
      vPrev = V[j].slice();
      if (bj > 1e-14) {
        const vNext = new Float64Array(n);
        for (let i = 0; i < n; i++) vNext[i] = w[i] / bj;
        V.push(vNext);
      } else {
        // Lucky breakdown - pad with random vectors
        const vNext = new Float64Array(n);
        for (let i = 0; i < n; i++) vNext[i] = Math.random() - 0.5;
        const nn = Math.sqrt(vNext.reduce((s, x) => s + x * x, 0));
        for (let i = 0; i < n; i++) vNext[i] /= nn;
        V.push(vNext);
      }
    }
  }

  // Solve tridiagonal eigenvalue problem
  const offDiag = new Float64Array(m - 1);
  for (let i = 0; i < m - 1; i++) offDiag[i] = beta[i];

  const { values: tValues, vectors: tVectors } = tridiagEigen(alpha, offDiag, numEigen);

  // Ritz vectors: x_i = V * y_i
  const vectors: Float64Array[] = [];
  for (let i = 0; i < tValues.length; i++) {
    const ritz = new Float64Array(n);
    for (let k = 0; k < Math.min(m, V.length); k++) {
      const coeff = tVectors[i][k];
      for (let j = 0; j < n; j++) ritz[j] += coeff * V[k][j];
    }
    // Normalize
    const norm = Math.sqrt(ritz.reduce((s, x) => s + x * x, 0));
    if (norm > 1e-15) for (let j = 0; j < n; j++) ritz[j] /= norm;
    vectors.push(ritz);
  }

  return { values: tValues, vectors };
}

/**
 * Solve tridiagonal complex system Ax = b using Thomas algorithm.
 * a = lower diag, b = main diag, c = upper diag (all complex as {re, im}).
 */
export function tridiagSolveComplex(
  aRe: Float64Array, aIm: Float64Array,
  bRe: Float64Array, bIm: Float64Array,
  cRe: Float64Array, cIm: Float64Array,
  rRe: Float64Array, rIm: Float64Array
): { re: Float64Array; im: Float64Array } {
  const n = bRe.length;
  const wRe = new Float64Array(n);
  const wIm = new Float64Array(n);
  const gRe = new Float64Array(n);
  const gIm = new Float64Array(n);

  // Forward sweep
  const denom0 = bRe[0] * bRe[0] + bIm[0] * bIm[0];
  wRe[0] = (cRe[0] * bRe[0] + cIm[0] * bIm[0]) / denom0;
  wIm[0] = (cIm[0] * bRe[0] - cRe[0] * bIm[0]) / denom0;
  gRe[0] = (rRe[0] * bRe[0] + rIm[0] * bIm[0]) / denom0;
  gIm[0] = (rIm[0] * bRe[0] - rRe[0] * bIm[0]) / denom0;

  for (let i = 1; i < n; i++) {
    // tmp = b[i] - a[i]*w[i-1]
    const tmpRe = bRe[i] - (aRe[i] * wRe[i - 1] - aIm[i] * wIm[i - 1]);
    const tmpIm = bIm[i] - (aRe[i] * wIm[i - 1] + aIm[i] * wRe[i - 1]);
    const denom = tmpRe * tmpRe + tmpIm * tmpIm;
    if (i < n - 1) {
      wRe[i] = (cRe[i] * tmpRe + cIm[i] * tmpIm) / denom;
      wIm[i] = (cIm[i] * tmpRe - cRe[i] * tmpIm) / denom;
    }
    const nRe = rRe[i] - (aRe[i] * gRe[i - 1] - aIm[i] * gIm[i - 1]);
    const nIm = rIm[i] - (aRe[i] * gIm[i - 1] + aIm[i] * gRe[i - 1]);
    gRe[i] = (nRe * tmpRe + nIm * tmpIm) / denom;
    gIm[i] = (nIm * tmpRe - nRe * tmpIm) / denom;
  }

  // Back substitution
  const xRe = new Float64Array(n);
  const xIm = new Float64Array(n);
  xRe[n - 1] = gRe[n - 1];
  xIm[n - 1] = gIm[n - 1];
  for (let i = n - 2; i >= 0; i--) {
    xRe[i] = gRe[i] - (wRe[i] * xRe[i + 1] - wIm[i] * xIm[i + 1]);
    xIm[i] = gIm[i] - (wRe[i] * xIm[i + 1] + wIm[i] * xRe[i + 1]);
  }

  return { re: xRe, im: xIm };
}
