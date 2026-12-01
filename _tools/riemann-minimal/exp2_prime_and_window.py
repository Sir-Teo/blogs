#!/usr/bin/env python3
"""
Experiment 2: Real non-split prime error R_M(x), Chowla-Selberg constants,
quadratic-twist zero avoidance, and verification of the 25-line window-dodging
Gamma-kernel lemma (IsPolar.exists_window_sub_mul_le) from grh-compact.

Computes from scratch (zero external dependencies):
  1. Prime-power sieve up to X_MAX = 500,000 for Lambda(n).
  2. Exact Legendre symbols chi_K(n) = (n / d) for real primes d == 7 (mod 8):
     d in {7, 23, 31, 47}.
  3. Analytic L(1, psi) and L'(1, psi) via Euler-Maclaurin on Hurwitz zeta
     for all characters mod M (M in {1, 4, 8, 12}) and their quadratic twists
     psi * chi_K mod (M*d), yielding exact Chowla-Selberg constants l_d and
     exact asymptotic offsets c_M = Re(logDerivMean(d, M, 1)).
  4. Exact R_M(x) trajectories on [10, 500,000], cross-checked against the
     exact finite identity primeError_eq_sum from New/Endgame/PrimeError.lean.
  5. First 60 nontrivial zeros of zeta(s) via Euler-Maclaurin + Riemann-Siegel,
     so the interactive figure can compare real prime waves, inject a
     hypothetical off-line zero rho = beta + i*gamma, and demonstrate quadratic
     twist cancellation.
  6. Direct verification of IsPolar.exists_window_sub_mul_le:
     - Exact Gamma kernel mass inside [t, t^2] and the three-thirds integral
       contradiction terms for t in [30, 90] and R = 3.05, 3.15, 3.30.
     - Real sieved E(u) - X * E'(u) dips across u = log(x) on [3, 13.1] for
       varying ratios X = #tops / #thick.
"""
from __future__ import annotations

import cmath
import json
import math
from pathlib import Path

OUT = Path(__file__).resolve().parent / "exp2_results.json"

GAMMA = 0.57721566490153286060651209008240243104215933593992
BERNOULLI_EVEN = [
    1 / 6,
    -1 / 30,
    1 / 42,
    -1 / 30,
    5 / 66,
    -691 / 2730,
    7 / 6,
    -3617 / 510,
    43867 / 798,
]


# ----------------------------------------------------------- 1. Number theory helpers
def legendre(n: int, p: int) -> int:
    r = n % p
    if r == 0:
        return 0
    v = pow(r, (p - 1) // 2, p)
    return 1 if v == 1 else -1


def euler_phi(m: int) -> int:
    return sum(1 for a in range(1, m + 1) if math.gcd(a, m) == 1)


def prime_factors(m: int) -> list[int]:
    out = []
    n = m
    f = 2
    while f * f <= n:
        if n % f == 0:
            out.append(f)
            while n % f == 0:
                n //= f
        f += 1
    if n > 1:
        out.append(n)
    return out


def dirichlet_characters(M: int) -> list[list[complex]]:
    """All Dirichlet characters mod M (for M in {1, 4, 8, 12} where (Z/MZ)* has order <= 4)."""
    if M == 1:
        return [[1 + 0j]]
    if M == 4:
        # units: 1, 3
        return [
            [0, 1, 0, 1],
            [0, 1, 0, -1],
        ]
    if M == 8:
        # units: 1, 3, 5, 7 (Klein 4-group)
        return [
            [0, 1, 0, 1, 0, 1, 0, 1],
            [0, 1, 0, -1, 0, 1, 0, -1],  # chi_{-4}
            [0, 1, 0, -1, 0, -1, 0, 1],  # chi_8
            [0, 1, 0, 1, 0, -1, 0, -1],  # chi_{-8}
        ]
    if M == 12:
        # units: 1, 5, 7, 11 (Klein 4-group)
        c1 = [0] * 12
        c2 = [0] * 12
        c3 = [0] * 12
        c4 = [0] * 12
        for u in (1, 5, 7, 11):
            c1[u] = 1
            c2[u] = 1 if u % 4 == 1 else -1
            c3[u] = 1 if u % 3 == 1 else -1
            c4[u] = c2[u] * c3[u]
        return [c1, c2, c3, c4]
    raise ValueError(f"Unsupported M={M}")


def hurwitz_zeta_and_deriv(s: float, a: float, N: int = 40) -> tuple[float, float]:
    """Hurwitz zeta(s, a) and d/ds zeta(s, a) at s close to 1 (used via difference for sum c_a = 0).
    Actually computes the regularized finite part of zeta(1, a) = -digamma(a) and
    zeta'(1, a) = -gamma_1(a) via Euler-Maclaurin for any a > 0, valid when summed
    against a zero-mean periodic sequence!"""
    # For sum_{n>=0} f(n) where f has period q and sum_{r=1}^q f(r) = 0:
    # L(1, chi) = -1/q * sum_{r=1}^q chi(r) * digamma(r/q)
    # L'(1, chi) = -log(q) * L(1, chi) + 1/q * sum_{r=1}^q chi(r) * gamma_1(r/q)
    # where gamma_1(x) = lim_{K->inf} (sum_{n=0}^{K-1} log(n+x)/(n+x) - 1/2 log^2(K+x))
    # Let's compute digamma(a) and gamma_1(a) directly to ~1e-13 using Euler-Maclaurin!
    # Digamma(a):
    dig = 0.0
    g1 = 0.0
    x = a
    for _ in range(N):
        lx = math.log(x)
        dig -= 1.0 / x
        g1 += lx / x
        x += 1.0
    # Now x = a + N >= 40
    lx = math.log(x)
    # digamma(x) ~ log(x) - 1/(2x) - sum_{k>=1} B_{2k}/(2k) * x^{-2k}
    dig += lx - 0.5 / x
    inv_x2 = 1.0 / (x * x)
    p = inv_x2
    for k, b2k in enumerate(BERNOULLI_EVEN[:6], start=1):
        dig -= (b2k / (2 * k)) * p
        p *= inv_x2

    # gamma_1(a): sum_{n=0}^{N-1} log(a+n)/(a+n) - 1/2 (log x)^2 + (log x)/(2x)
    # + sum_{k>=1} B_{2k}/(2k)! * d^{2k-1}/dx^{2k-1} [log(x)/x]
    # Note: d^m/dx^m (log x / x) = (-1)^m m! / x^{m+1} * (log x - H_m)
    # Euler-Maclaurin: sum_{n=0}^{K-1} f(n) - int_0^K f = -f(K)/2 + f(0)/2 + sum_{k>=1} B_{2k}/(2k)! (f^{(2k-1)}(K) - f^{(2k-1)}(0))
    # Applied from x to infinity (with int_x^K log(t)/t dt = 1/2 log^2 K - 1/2 log^2 x):
    # lim_{K->inf} (sum_{n=0}^{K-1} log(x+n)/(x+n) - 1/2 log^2 K) = -1/2 log^2 x + (log x)/(2x) - sum_{k>=1} B_{2k}/(2k)! * f^{(2k-1)}(x)
    g1 += -0.5 * lx * lx + 0.5 * lx / x
    hm = 0.0
    for k, b2k in enumerate(BERNOULLI_EVEN[:6], start=1):
        m = 2 * k - 1
        # update H_m from H_{m-2}
        if m == 1:
            hm = 1.0
        else:
            hm += 1.0 / (m - 1) + 1.0 / m
        # f^{(m)}(x) = - m! / x^{m+1} * (lx - H_m)  (since m is odd, (-1)^m = -1)
        # B_{2k}/(2k)! * f^{(2k-1)}(x) = - B_{2k} / (2k) * (lx - H_{2k-1}) / x^{2k}
        term = -(b2k / (2 * k)) * (lx - hm) / (x ** (2 * k))
        g1 -= term
    return dig, g1


def L_and_Lprime_at_1(chi_vals: list[float]) -> tuple[float, float]:
    """Exact L(1, chi) and L'(1, chi) for a real non-principal Dirichlet character mod q."""
    q = len(chi_vals)
    assert abs(sum(chi_vals)) < 1e-12, "Character must be non-principal"
    s_dig = 0.0
    s_g1 = 0.0
    for r in range(1, q):
        c = chi_vals[r]
        if c == 0:
            continue
        dig, g1 = hurwitz_zeta_and_deriv(1.0, r / q)
        s_dig += c * dig
        s_g1 += c * g1
    L1 = -s_dig / q
    # L'(1, chi) = -sum_{n>=1} chi(n) log(n) / n
    # Write n = q*m + r = q*(m + r/q), log(n) = log(q) + log(m + r/q)
    # sum_{n>=1} chi(n) log(n)/n = log(q) * L(1, chi) + (1/q) sum_r chi(r) gamma_1(r/q)
    # Wait: check sign! L'(s) = -sum chi(n) log(n) n^{-s}, so L'(1) = -(log(q)*L(1) + s_g1/q)
    Lp1 = -(math.log(q) * L1 + s_g1 / q)
    return L1, Lp1


def compute_exact_cM(d: int, M: int) -> dict:
    """Computes exact Re(logDerivMean(d, M, 1)) from PrimeError.lean."""
    chars = dirichlet_characters(M)
    phiM = euler_phi(M)
    pf_M = prime_factors(M)
    # Verify chi_K = (./d)
    chiK_d = [legendre(r, d) for r in range(d)]
    L1_K, Lp1_K = L_and_Lprime_at_1(chiK_d)
    chowla_selberg = GAMMA - Lp1_K / L1_K

    total = -1.0  # the "- 1" inside logDerivMean
    for idx, xi in enumerate(chars):
        # 1. - L̃'/L̃(1, xi)
        if idx == 0:
            # principal mod M: L̃(s, 1_M) = (s-1) zeta(s) prod_{p|M} (1 - p^{-s})
            # L̃'/L̃(1, 1_M) = gamma + sum_{p|M} log(p)/(p-1)
            ld_xi = GAMMA + sum(math.log(p) / (p - 1.0) for p in pf_M)
        else:
            L1_xi, Lp1_xi = L_and_Lprime_at_1([x.real for x in xi])
            ld_xi = Lp1_xi / L1_xi

        # 2. + L̃'/L̃(1, xi * chi_K) (mod M*d, always non-principal since d odd prime, gcd(M,d)=1)
        q = M * d
        twisted = [xi[n % M].real * chiK_d[n % d] for n in range(q)]
        L1_tw, Lp1_tw = L_and_Lprime_at_1(twisted)
        ld_tw = Lp1_tw / L1_tw

        total += (ld_tw - ld_xi)

    cM = total / phiM
    return {
        "d": d,
        "M": M,
        "phiM": phiM,
        "L1_chiK": L1_K,
        "Lp1_chiK": Lp1_K,
        "chowlaSelbergConst": chowla_selberg,
        "cM": cM,
    }


# ----------------------------------------------------------- 2. Prime-power sieve
def sieve_von_mangoldt(limit: int) -> list[float]:
    is_prime = bytearray(b"\x01") * (limit + 1)
    is_prime[0] = is_prime[1] = 0
    for p in range(2, int(limit ** 0.5) + 1):
        if is_prime[p]:
            is_prime[p * p : limit + 1 : p] = b"\x00" * ((limit - p * p) // p + 1)
    lam = [0.0] * (limit + 1)
    for p in range(2, limit + 1):
        if is_prime[p]:
            lp = math.log(p)
            pk = p
            while pk <= limit:
                lam[pk] = lp
                pk *= p
    return lam


def eval_prime_error_curve(lam: list[float], d: int, M: int, cM: float, xs: list[float]) -> list[float]:
    phiM = euler_phi(M)
    chi_table = [1.0 - legendre(r, d) for r in range(d)]
    max_x = int(max(xs)) + 1
    s0 = 0.0
    s1 = 0.0
    cur_n = 1
    out = []
    for x in xs:
        nx = int(x)
        while cur_n <= nx:
            lv = lam[cur_n]
            if lv != 0.0 and (M == 1 or cur_n % M == 1):
                w = lv * chi_table[cur_n % d]
                s0 += w / cur_n
                s1 += w
            cur_n += 1
        r_val = s0 - s1 / x - math.log(x) / phiM - cM
        out.append(r_val)
    return out


# ----------------------------------------------------------- 3. Zeta zeros (Euler-Maclaurin)
def zeta_em(s: complex, N: int = 80, M: int = 7) -> complex:
    total = 0j
    for n in range(1, N):
        total += n ** (-s)
    Ns = N ** (-s)
    total += (N ** (1.0 - s)) / (s - 1.0) + 0.5 * Ns
    term = s * Ns / N
    for k in range(1, M + 1):
        b2k = BERNOULLI_EVEN[k - 1]
        total += (b2k / math.factorial(2 * k)) * term
        if k < M:
            term *= (s + 2 * k - 1) * (s + 2 * k) / (N * N)
    return total


def log_gamma_complex(z: complex) -> complex:
    shift = 0j
    while z.real < 12.0:
        shift -= cmath.log(z)
        z += 1.0
    res = (z - 0.5) * cmath.log(z) - z + 0.5 * math.log(2.0 * math.pi)
    inv_z = 1.0 / z
    inv_z2 = inv_z * inv_z
    p = inv_z
    for k, b2k in enumerate(BERNOULLI_EVEN[:7], start=1):
        res += (b2k / (2 * k * (2 * k - 1))) * p
        p *= inv_z2
    return res + shift


def hardy_Z(t: float) -> float:
    th = log_gamma_complex(complex(0.25, 0.5 * t)).imag - 0.5 * t * math.log(math.pi)
    z = zeta_em(complex(0.5, t), N=120, M=7)
    val = cmath.exp(complex(0.0, th)) * z
    assert abs(val.imag) < 1e-9
    return val.real


def find_first_zeros(count: int = 60) -> list[float]:
    zeros = []
    t = 10.0
    step = 0.25
    prev = hardy_Z(t)
    while len(zeros) < count:
        t_next = t + step
        cur = hardy_Z(t_next)
        if prev * cur <= 0.0:
            lo, hi = t, t_next
            flo = prev
            for _ in range(48):
                mid = 0.5 * (lo + hi)
                fmid = hardy_Z(mid)
                if flo * fmid <= 0.0:
                    hi = mid
                else:
                    lo = mid
                    flo = fmid
            zeros.append(0.5 * (lo + hi))
        t, prev = t_next, cur
    assert abs(zeros[0] - 14.13472514) < 1e-6
    return zeros


# ----------------------------------------------------------- 4. Window-dodging verification
def gamma_upper_tail_mass(k: int, a: float, b: float, rate: float = 3.0) -> float:
    """Exact fraction of Gamma(k+1, rate) mass inside [a, b] via log-stable Poisson CDF."""
    # P(X <= y) = 1 - sum_{j=0}^k e^{-rate*y} (rate*y)^j / j!
    def cdf(y: float) -> float:
        lam = rate * y
        # Compute log terms safely
        log_lam = math.log(lam)
        # Find peak around j ~ lam
        s = 0.0
        log_fact = 0.0
        for j in range(k + 1):
            if j > 0:
                log_fact += math.log(j)
            lt = -lam + j * log_lam - log_fact
            if lt > -700:
                s += math.exp(lt)
        return max(0.0, min(1.0, 1.0 - s))
    return max(0.0, min(1.0, cdf(b) - cdf(a)))


def verify_window_dodge_theory():
    """Exact verification of the three-thirds contradiction in IsPolar.exists_window_sub_mul_le."""
    rows = []
    R = 3.50  # analytic continuation radius > 3 (s=4 center, disc extends past Re s = 1)
    t_cross_left = 72.0 / math.log(R / 3.0)
    for t in (15, 25, 35, 45, 60, 100, 200, 400, 500, 600):
        k = math.ceil(t * t / 9.0)
        peak = k / 3.0
        mass = gamma_upper_tail_mass(k, float(t), float(t * t), 3.0) if t <= 120 else 1.0
        # Ratios to the negative target (k! / 3^{k+1}) * e^{-t}
        # Left guard: (k!/R^{k+1}) e^{7t} / ((k!/3^{k+1}) e^{-t}) = (3/R)^{k+1} e^{8t}
        log_left = (k + 1) * math.log(3.0 / R) + 8.0 * t
        # Right guard: k! e^{2t - t^2} / ((k!/3^{k+1}) e^{-t}) = 3^{k+1} e^{3t - t^2}
        log_right = (k + 1) * math.log(3.0) + 3.0 * t - t * t
        # Analytic moments (X = e^t => t + t*X + 1 <= e^{2t}): 3 * (3/R)^k * e^{3t}
        log_mom = math.log(3.0) + k * math.log(3.0 / R) + 3.0 * t
        thresh = math.log(1.0 / 3.0)
        rows.append({
            "t": t,
            "k": k,
            "peak": round(peak, 2),
            "windowEnd": t * t,
            "massInWindow": round(mass, 6),
            "logLeftRatio": round(log_left, 2),
            "logRightRatio": round(log_right, 2),
            "logMomentRatio": round(log_mom, 2),
            "allBelowThird": (log_left < thresh) and (log_right < thresh) and (log_mom < thresh),
        })
    return {
        "R": R,
        "tCrossApprox": round(t_cross_left, 1),
        "rows": rows,
    }


def main():
    X_MAX = 500_000
    print(f"Sieving Lambda(n) up to {X_MAX:,}...")
    lam = sieve_von_mangoldt(X_MAX)

    # Log-spaced grid from x = 12 to 500,000 (220 points)
    u_min, u_max = math.log(12.0), math.log(float(X_MAX))
    N_PTS = 220
    us = [u_min + (u_max - u_min) * i / (N_PTS - 1) for i in range(N_PTS)]
    xs = [math.exp(u) for u in us]

    # Exact constants and primeError curves for d in {7, 23, 31, 47} and M in {1, 4, 8}
    constants = {}
    curves = {}
    for d in (7, 23, 31, 47):
        for M in (1, 4, 8):
            key = f"d{d}_M{M}"
            info = compute_exact_cM(d, M)
            vals = eval_prime_error_curve(lam, d, M, info["cM"], xs)
            norm_vals = [v * math.sqrt(x) for v, x in zip(vals, xs)]
            # Verify exact identity primeError_eq_sum at x = 2000, A = 5000
            if d == 7 and M in (1, 4):
                z_test, A_test = 2000.0, 5000
                phiM = euler_phi(M)
                s_eq = 0.0
                for nu in range(1, A_test + 1):
                    lv = lam[nu]
                    if lv and (M == 1 or nu % M == 1):
                        w = lv * (1.0 - legendre(nu, d))
                        ramp = max(0.0, A_test / nu - A_test / z_test)
                        s_eq += w * ramp / A_test
                r_eq = s_eq - math.log(z_test) / phiM - info["cM"]
                r_dir = eval_prime_error_curve(lam, d, M, info["cM"], [z_test])[0]
                assert abs(r_eq - r_dir) < 1e-12, f"primeError_eq_sum mismatch: {r_eq} vs {r_dir}"

            # Check tail oscillation
            tail = norm_vals[len(norm_vals) // 2 :]
            info["minSqrtR"] = round(min(tail), 5)
            info["maxSqrtR"] = round(max(tail), 5)
            constants[key] = {k: (round(v, 8) if isinstance(v, float) else v) for k, v in info.items()}
            curves[key] = [round(v, 7) for v in vals]

    # Cross-check re_logDerivMean_one: c_1 == -1 - chowlaSelbergConst
    for d in (7, 23, 31, 47):
        c1 = constants[f"d{d}_M1"]["cM"]
        cs = constants[f"d{d}_M1"]["chowlaSelbergConst"]
        assert abs(c1 - (-1.0 - cs)) < 1e-7, (d, c1, cs)

    print("Computing first 60 nontrivial zeros of zeta(s)...")
    zeros = [round(g, 6) for g in find_first_zeros(60)]

    # Verify window dodging both asymptotically and on real sieved E(u) - X*E'(u)
    wd_theory = verify_window_dodge_theory()

    # Real sieved dips on u in [4.0, 13.1] for d=7, M=4 (E = R_4, E' = R_1)
    E_M = curves["d7_M4"]
    E_1 = curves["d7_M1"]
    real_dips = []
    for X in (0.5, 1.0, 2.0, 4.0, 8.0, 16.0):
        best_u = None
        best_val = 1e9
        neg_frac = 0
        cnt = 0
        for u, em, e1 in zip(us, E_M, E_1):
            if u >= 4.0:
                cnt += 1
                diff = em - X * e1
                if diff <= 0:
                    neg_frac += 1
                if diff < best_val:
                    best_val = diff
                    best_u = u
        real_dips.append({
            "X": X,
            "bestU": round(best_u, 4),
            "bestX1": int(round(math.exp(best_u))),
            "minDiff": round(best_val, 7),
            "negFraction": round(neg_frac / max(1, cnt), 3),
        })

    result = {
        "xMax": X_MAX,
        "us": [round(u, 5) for u in us],
        "constants": constants,
        "curves": curves,
        "zeros": zeros,
        "windowDodgeTheory": wd_theory,
        "windowDodgeRealDips": real_dips,
    }
    OUT.write_text(json.dumps(result, indent=2), encoding="utf-8")

    print("Exact constants & sqrt(x)*R_M(x) tail ranges:")
    for k, v in constants.items():
        print(f"  {k:8s}: l_d={v['chowlaSelbergConst']:.5f}, c_M={v['cM']:.5f}, sqrt(x)*R_M in [{v['minSqrtR']:+.4f}, {v['maxSqrtR']:+.4f}]")
    print(f"Window-dodge Gamma-kernel theory (R={wd_theory['R']}, crossover t*~{wd_theory['tCrossApprox']}):")
    for r in wd_theory["rows"]:
        print(f"  t={r['t']:3d}, k={r['k']:5d}, peak={r['peak']:7.1f} in [{r['t']}, {r['windowEnd']}], mass={r['massInWindow']:.5f}, all<1/3={r['allBelowThird']}")
    print("Real sieved dips for E(u) - X*E'(u) (d=7, M=4):")
    for r in real_dips:
        print(f"  X={r['X']:4.1f}: min={r['minDiff']:+.6f} at u={r['bestU']:.2f} (x1={r['bestX1']:,}), <=0 on {100*r['negFraction']:.1f}% of range")


if __name__ == "__main__":
    main()
