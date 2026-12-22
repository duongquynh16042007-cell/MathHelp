"""Authoritative numerical & symbolic verification for the 3 MathHelp1 Linear Algebra tools.

Covers:
1. Projection & Least Squares (Ch.9): full column rank vs rank-deficient pivot columns D,
   normal equations, orthogonal projection p, residual e, polynomial fitting, SymPy exact check.
2. SVD & Moore-Penrose Pseudoinverse (Ch.11 & Ch.13): full SVD A = U Sigma V^T, A+,
   all 4 Moore-Penrose axiom residuals, orthonormal bases for 4 fundamental subspaces.
3. Symmetric, Definite, Cholesky & 5 Matrix Norms (Ch.10): symmetry test, symmetric part A_s,
   eigenvalues, PD/PSD/ND/NSD/INDEF classification, Sylvester leading minors, no-swap Gauss
   pivots, Cholesky LL^T & L1 D L1^T (only when symmetric PD), and all 5 published norms.
"""

from __future__ import annotations

import math
from fractions import Fraction
from typing import Any

import numpy as np
import scipy.linalg as la
import sympy as sp


def _clean_float(x: float, tol: float = 1e-12) -> float:
    fx = float(x)
    if abs(fx) < tol:
        return 0.0
    return fx


def _mat_to_list(M: np.ndarray) -> list[list[float]]:
    return [[_clean_float(v) for v in row] for row in M.tolist()]


def _vec_to_list(v: np.ndarray) -> list[float]:
    return [_clean_float(x) for x in v.tolist()]


def _try_sympy_rational_matrix(mat: list[list[float]]) -> sp.Matrix | None:
    """Convert small matrices with clean rational entries into exact SymPy Rational matrix."""
    if len(mat) > 6 or len(mat[0]) > 6:
        return None
    rows: list[list[sp.Rational]] = []
    for r in mat:
        srow: list[sp.Rational] = []
        for val in r:
            frac = Fraction(val).limit_denominator(10000)
            if abs(float(frac) - val) > 1e-9:
                return None
            srow.append(sp.Rational(frac.numerator, frac.denominator))
        rows.append(srow)
    return sp.Matrix(rows)


def _try_sympy_rational_vector(vec: list[float]) -> sp.Matrix | None:
    if len(vec) > 8:
        return None
    out: list[sp.Rational] = []
    for val in vec:
        frac = Fraction(val).limit_denominator(10000)
        if abs(float(frac) - val) > 1e-9:
            return None
        out.append(sp.Rational(frac.numerator, frac.denominator))
    return sp.Matrix(out)


def _find_pivot_columns(A: np.ndarray, tol: float = 1e-8) -> list[int]:
    """Deterministic RREF pivot column extraction matching Ch.9 TH2."""
    M = A.astype(float).copy()
    m, n = M.shape
    pivots: list[int] = []
    row = 0
    for col in range(n):
        if row >= m:
            break
        sub = np.abs(M[row:, col])
        rel_idx = int(np.argmax(sub))
        if sub[rel_idx] < tol:
            continue
        piv_row = row + rel_idx
        if piv_row != row:
            M[[row, piv_row]] = M[[piv_row, row]]
        M[row] = M[row] / M[row, col]
        for r in range(m):
            if r != row and abs(M[r, col]) > 1e-12:
                M[r] = M[r] - M[r, col] * M[row]
        pivots.append(col)
        row += 1
    return pivots


def verify_projection(
    mode: str,
    matrix_a: list[list[float]] | None = None,
    vector_b: list[float] | None = None,
    points: list[dict[str, float]] | None = None,
    degree: int = 1,
) -> tuple[dict[str, Any], dict[str, Any]]:
    """Run Projection / Least Squares verification using NumPy/SciPy (+ SymPy exact check)."""
    if mode == "polynomial":
        assert points is not None
        ts = [float(pt["t"]) for pt in points]
        ys = [float(pt["y"]) for pt in points]
        distinct_t = {round(t, 8) for t in ts}
        if len(distinct_t) < degree + 1:
            return (
                {
                    "ok": False,
                    "error": f"Cần ít nhất {degree + 1} giá trị t phân biệt để ma trận thiết kế A đủ hạng cột.",
                },
                {"full_column_rank": False},
            )
        A_list = [[t**p for p in range(degree + 1)] for t in ts]
        b_list = ys
        res, inv = _verify_matrix_projection(A_list, b_list)
        if res["case_type"] != "full_column_rank":
            return (
                {
                    "ok": False,
                    "error": "Ma trận thiết kế bị thiếu hạng cột nên không thể xác định bộ hệ số duy nhất.",
                },
                inv,
            )
        coeffs = res["x_hat_unique"]
        rmse = math.sqrt(res["err_sq"] / len(points))
        res.update(
            {
                "ok": True,
                "degree": degree,
                "design_matrix_a": A_list,
                "vector_b": b_list,
                "coeffs": coeffs,
                "fitted_y": res["p"],
                "errors": res["e"],
                "sse": res["err_sq"],
                "rmse": _clean_float(rmse),
            }
        )
        return res, inv

    assert matrix_a is not None and vector_b is not None
    return _verify_matrix_projection(matrix_a, vector_b)


def _verify_matrix_projection(
    matrix_a: list[list[float]],
    vector_b: list[float],
) -> tuple[dict[str, Any], dict[str, Any]]:
    A = np.array(matrix_a, dtype=np.float64)
    b = np.array(vector_b, dtype=np.float64)
    m, n = A.shape

    svals = la.svdvals(A)
    sigma_max = float(svals[0]) if svals.size else 0.0
    rank_tol = max(1e-9, max(m, n) * np.finfo(float).eps * sigma_max * 100)
    rank = int(np.sum(svals > rank_tol))
    pivot_cols = _find_pivot_columns(A, tol=max(1e-8, sigma_max * 1e-8))
    if len(pivot_cols) != rank:
        rank = len(pivot_cols)
    free_cols = [c for c in range(n) if c not in pivot_cols]

    AtA = A.T @ A
    Atb = A.T @ b

    if rank == 0:
        p = np.zeros(m, dtype=np.float64)
        e = b.copy()
        P = np.zeros((m, m), dtype=np.float64)
        return (
            {
                "case_type": "zero",
                "m": m,
                "n": n,
                "rank": 0,
                "pivot_cols": [],
                "free_cols": list(range(n)),
                "at_a": _mat_to_list(AtA),
                "at_b": _vec_to_list(Atb),
                "p": _vec_to_list(p),
                "e": _vec_to_list(e),
                "err_norm": _clean_float(la.norm(e)),
                "err_sq": _clean_float(float(e @ e)),
                "orth_residual": 0.0,
                "projection_matrix": _mat_to_list(P),
                "x_hat_unique": None,
                "x_min_norm": [0.0] * n,
                "sympy_exact_p": None,
            },
            {
                "p_in_col_space_err": 0.0,
                "orthogonality_at_e_norm": 0.0,
                "idempotency_p_err": 0.0,
                "symmetry_p_err": 0.0,
                "full_column_rank": False,
                "invariants_passed": True,
            },
        )

    # Minimum-norm least-squares solution via SVD-based pinv (never inverts singular A^T A)
    A_pinv = np.linalg.pinv(A, rcond=rank_tol / sigma_max if sigma_max > 0 else 1e-12)
    x_min_norm = A_pinv @ b
    p = A @ x_min_norm
    e = b - p

    full_column_rank = rank == n
    if full_column_rank:
        # Solve normal equations robustly via lstsq (equivalent to (A^T A)^-1 A^T b)
        x_hat, *_ = la.lstsq(A, b)
        p = A @ x_hat
        e = b - p
        D = A
        DtD = AtA
        Dtb = Atb
        x_d = x_hat
        x_pivot_particular = x_hat
        # Projection matrix P = Q Q^T from economy QR of full-column-rank A
        Q, _ = la.qr(A, mode="economic")
        P = Q @ Q.T
        case_type = "full_column_rank"
        x_hat_unique_out: list[float] | None = _vec_to_list(x_hat)
    else:
        # Rank-deficient TH2: extract pivot columns D (m x r), DO NOT invert A^T A!
        D = A[:, pivot_cols]
        DtD = D.T @ D
        Dtb = D.T @ b
        x_d, *_ = la.lstsq(D, b)
        p = D @ x_d
        e = b - p
        x_pivot_particular = np.zeros(n, dtype=np.float64)
        for idx, c in enumerate(pivot_cols):
            x_pivot_particular[c] = x_d[idx]
        Q, _ = la.qr(D, mode="economic")
        P = Q @ Q.T
        case_type = "rank_deficient"
        x_hat_unique_out = None

    orth_residual = float(la.norm(A.T @ e))
    p_recon_err = float(la.norm(P @ b - p))
    p_idem_err = float(la.norm(P @ P - P))
    p_sym_err = float(la.norm(P.T - P))

    # Optional SymPy exact verification for small rational matrices
    sympy_exact_p: list[str] | None = None
    sympy_exact_err_sq: str | None = None
    sp_A = _try_sympy_rational_matrix(matrix_a)
    sp_b = _try_sympy_rational_vector(vector_b)
    if sp_A is not None and sp_b is not None:
        sp_D = sp_A[:, pivot_cols]
        sp_DtD = sp_D.T * sp_D
        if sp_DtD.det() != 0:
            sp_xd = sp_DtD.LUsolve(sp_D.T * sp_b)
            sp_p = sp_D * sp_xd
            sp_e = sp_b - sp_p
            sympy_exact_p = [str(sp.simplify(v)) for v in sp_p]
            sympy_exact_err_sq = str(sp.simplify((sp_e.T * sp_e)[0]))

    scale = max(1.0, float(la.norm(A)) * float(la.norm(b)))
    invariants_passed = (
        orth_residual <= 1e-7 * scale
        and p_recon_err <= 1e-7 * max(1.0, float(la.norm(b)))
        and p_idem_err <= 1e-8
        and p_sym_err <= 1e-8
    )

    result = {
        "case_type": case_type,
        "m": m,
        "n": n,
        "rank": rank,
        "pivot_cols": pivot_cols,
        "free_cols": free_cols,
        "at_a": _mat_to_list(AtA),
        "at_b": _vec_to_list(Atb),
        "d_matrix": _mat_to_list(D),
        "dt_d": _mat_to_list(DtD),
        "dt_b": _vec_to_list(Dtb),
        "x_d": _vec_to_list(x_d),
        "x_hat_unique": x_hat_unique_out,
        "x_pivot_particular": _vec_to_list(x_pivot_particular),
        "x_min_norm": _vec_to_list(x_min_norm),
        "p": _vec_to_list(p),
        "e": _vec_to_list(e),
        "err_norm": _clean_float(la.norm(e)),
        "err_sq": _clean_float(float(e @ e)),
        "orth_residual": _clean_float(orth_residual),
        "projection_matrix": _mat_to_list(P),
        "sympy_exact_p": sympy_exact_p,
        "sympy_exact_err_sq": sympy_exact_err_sq,
    }
    invariants = {
        "p_in_col_space_err": _clean_float(p_recon_err),
        "orthogonality_at_e_norm": _clean_float(orth_residual),
        "idempotency_p_err": _clean_float(p_idem_err),
        "symmetry_p_err": _clean_float(p_sym_err),
        "full_column_rank": full_column_rank,
        "invariants_passed": bool(invariants_passed),
    }
    return result, invariants


def verify_svd(matrix_a: list[list[float]]) -> tuple[dict[str, Any], dict[str, Any]]:
    """Full SVD A = U Sigma V^T and Moore-Penrose A+ via SciPy/LAPACK."""
    A = np.array(matrix_a, dtype=np.float64)
    m, n = A.shape
    U, s, Vt = la.svd(A, full_matrices=True)
    V = Vt.T

    sigma_max = float(s[0]) if s.size else 0.0
    rank_tol = max(1e-9, max(m, n) * np.finfo(float).eps * sigma_max * 100)
    rank = int(np.sum(s > rank_tol))

    Sigma = np.zeros((m, n), dtype=np.float64)
    Sigma_plus = np.zeros((n, m), dtype=np.float64)
    sigmas_clean: list[float] = []
    for i in range(min(m, n)):
        val = float(s[i]) if s[i] > rank_tol else 0.0
        sigmas_clean.append(_clean_float(val))
        Sigma[i, i] = val
        if val > 0.0:
            Sigma_plus[i, i] = 1.0 / val

    A_plus = V @ Sigma_plus @ U.T
    A_recon = U @ Sigma @ Vt
    recon_err = float(la.norm(A - A_recon, ord="fro"))
    u_orth_err = float(la.norm(U.T @ U - np.eye(m), ord="fro"))
    v_orth_err = float(la.norm(V.T @ V - np.eye(n), ord="fro"))

    AAp = A @ A_plus
    ApA = A_plus @ A
    mp1 = float(la.norm(AAp @ A - A, ord="fro"))
    mp2 = float(la.norm(ApA @ A_plus - A_plus, ord="fro"))
    mp3 = float(la.norm(AAp.T - AAp, ord="fro"))
    mp4 = float(la.norm(ApA.T - ApA, ord="fro"))

    scale_a = max(1.0, float(la.norm(A, ord="fro")))
    scale_ap = max(1.0, float(la.norm(A_plus, ord="fro")))
    invariants_passed = (
        all(val >= 0.0 for val in sigmas_clean)
        and recon_err <= 1e-8 * scale_a
        and u_orth_err <= 1e-8 * m
        and v_orth_err <= 1e-8 * n
        and mp1 <= 1e-7 * scale_a
        and mp2 <= 1e-7 * scale_ap
        and mp3 <= 1e-7 * max(1.0, float(la.norm(AAp, ord="fro")))
        and mp4 <= 1e-7 * max(1.0, float(la.norm(ApA, ord="fro")))
    )

    if rank == 0:
        special_case = "Ma trận không Oₘₓₙ ⇒ A⁺ = Oₙₓₘ."
    elif m == n and rank == n:
        special_case = "Ma trận vuông khả nghịch (r(A) = m = n) ⇒ A⁺ = A⁻¹."
    elif rank == 1:
        special_case = "Ma trận hạng 1 (r(A) = 1): A = σ₁u₁v₁ᵀ ⇒ A⁺ = (1/σ₁)v₁u₁ᵀ."
    elif rank == n and m > n:
        special_case = "Đủ hạng cột (r(A) = n < m): nghịch đảo trái A⁺ = (AᵀA)⁻¹Aᵀ."
    elif rank == m and n > m:
        special_case = "Đủ hạng hàng (r(A) = m < n): nghịch đảo phải A⁺ = Aᵀ(AAᵀ)⁻¹."
    else:
        special_case = "Trường hợp tổng quát: tính trực tiếp qua SVD A⁺ = VΣ⁺Uᵀ."

    result = {
        "m": m,
        "n": n,
        "rank": rank,
        "sigmas": sigmas_clean,
        "u": _mat_to_list(U),
        "sigma": _mat_to_list(Sigma),
        "v": _mat_to_list(V),
        "sigma_plus": _mat_to_list(Sigma_plus),
        "a_plus": _mat_to_list(A_plus),
        "special_case": special_case,
        "subspaces": {
            "col_space": [_vec_to_list(U[:, i]) for i in range(rank)],
            "left_null": [_vec_to_list(U[:, i]) for i in range(rank, m)],
            "row_space": [_vec_to_list(V[:, i]) for i in range(rank)],
            "null_space": [_vec_to_list(V[:, i]) for i in range(rank, n)],
        },
    }
    invariants = {
        "recon_err": _clean_float(recon_err),
        "u_orth_err": _clean_float(u_orth_err),
        "v_orth_err": _clean_float(v_orth_err),
        "mp_cond1_err": _clean_float(mp1),
        "mp_cond2_err": _clean_float(mp2),
        "mp_cond3_err": _clean_float(mp3),
        "mp_cond4_err": _clean_float(mp4),
        "sigmas_non_negative": all(v >= 0.0 for v in sigmas_clean),
        "invariants_passed": bool(invariants_passed),
    }
    return result, invariants


def verify_symmetric(matrix_a: list[list[float]]) -> tuple[dict[str, Any], dict[str, Any]]:
    """Symmetric check, definiteness via A_s=(A+A^T)/2, Sylvester minors, Gauss pivots, Cholesky, 5 norms."""
    A = np.array(matrix_a, dtype=np.float64)
    n = A.shape[0]
    As = 0.5 * (A + A.T)
    max_asym = float(np.max(np.abs(A - A.T)))
    is_symmetric = max_asym < 1e-8

    eigvals, eigvecs = la.eigh(As)
    # Sort descending to match MathHelp1 UI convention
    order = np.argsort(eigvals)[::-1]
    eigvals = eigvals[order]
    eigvecs = eigvecs[:, order]

    tol = 1e-8
    all_pos = bool(np.all(eigvals > tol))
    all_nonneg = bool(np.all(eigvals >= -tol))
    all_neg = bool(np.all(eigvals < -tol))
    all_nonpos = bool(np.all(eigvals <= tol))

    if all_pos:
        classification, class_code = "Xác định dương (Positive Definite)", "PD"
    elif all_nonneg:
        classification, class_code = "Bán xác định dương (Positive Semi-definite)", "PSD"
    elif all_neg:
        classification, class_code = "Xác định âm (Negative Definite)", "ND"
    elif all_nonpos:
        classification, class_code = "Bán xác định âm (Negative Semi-definite)", "NSD"
    else:
        classification, class_code = "Không xác định dấu (Indefinite)", "INDEF"

    minors = [_clean_float(float(la.det(As[:k, :k]))) for k in range(1, n + 1)]

    # Gaussian elimination without row swaps on A_s
    U = As.copy()
    gauss_pivots: list[float] = []
    no_swap_failed = False
    for k in range(n):
        if abs(U[k, k]) < 1e-10:
            gauss_pivots.append(0.0)
            no_swap_failed = True
            break
        gauss_pivots.append(_clean_float(float(U[k, k])))
        for r in range(k + 1, n):
            factor = U[r, k] / U[k, k]
            U[r, k:] = U[r, k:] - factor * U[k, k:]

    # Cholesky ONLY when symmetric AND strictly positive definite
    cholesky_out: dict[str, Any] | None = None
    cholesky_err: float | None = None
    if is_symmetric and class_code == "PD":
        L = la.cholesky(A, lower=True)
        diag_L = np.diag(L)
        D = np.diag(diag_L**2)
        L1 = L / diag_L[np.newaxis, :]
        cholesky_err = float(la.norm(A - L @ L.T, ord="fro"))
        cholesky_out = {
            "l": _mat_to_list(L),
            "l1": _mat_to_list(L1),
            "d": _mat_to_list(D),
            "check_err": _clean_float(cholesky_err),
        }

    # Exact 5 norms published on MathHelp1 UI (Ch.10 Slides 61-66)
    norm1 = float(np.max(np.sum(np.abs(A), axis=0)))  # max column absolute sum
    norm_inf = float(np.max(np.sum(np.abs(A), axis=1)))  # max row absolute sum
    svals = la.svdvals(A)
    norm2 = float(svals[0]) if svals.size else 0.0  # spectral norm sigma_max
    norm_f = float(la.norm(A, ord="fro"))  # Frobenius norm
    norm21 = float(np.sum(np.sqrt(np.sum(A**2, axis=0))))  # sum of L2 norms of columns

    spectral_err = float(la.norm(As - eigvecs @ np.diag(eigvals) @ eigvecs.T, ord="fro"))
    norm2_le_normf = norm2 <= norm_f + 1e-8
    cholesky_ok = cholesky_err is None or cholesky_err <= 1e-8 * max(1.0, norm_f)
    invariants_passed = spectral_err <= 1e-8 * max(1.0, norm_f) and norm2_le_normf and cholesky_ok

    result = {
        "n": n,
        "is_symmetric": is_symmetric,
        "max_asym": _clean_float(max_asym),
        "a_sym": _mat_to_list(As),
        "eigenvalues": _vec_to_list(eigvals),
        "q": _mat_to_list(eigvecs),
        "classification": classification,
        "class_code": class_code,
        "minors": minors,
        "gauss_pivots": gauss_pivots,
        "no_swap_failed": no_swap_failed,
        "cholesky": cholesky_out,
        "norms": {
            "norm1": _clean_float(norm1),
            "norm_inf": _clean_float(norm_inf),
            "norm2": _clean_float(norm2),
            "norm21": _clean_float(norm21),
            "norm_f": _clean_float(norm_f),
        },
    }
    invariants = {
        "spectral_recon_err": _clean_float(spectral_err),
        "norm2_le_norm_f": norm2_le_normf,
        "cholesky_err": _clean_float(cholesky_err) if cholesky_err is not None else None,
        "sylvester_consistent": (all(m_val > 1e-8 for m_val in minors) == (class_code == "PD")),
        "invariants_passed": bool(invariants_passed),
    }
    return result, invariants
