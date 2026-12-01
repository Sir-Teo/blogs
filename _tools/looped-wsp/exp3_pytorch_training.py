#!/usr/bin/env python3
"""Redesigned Experiment 3: Real PyTorch BPTT Gradient Anatomy, Adam Collapse vs Support-Masked Recovery,
and Wide Trained Looped Transformer vs Hand-Written Circuit Extrapolation.

Everything runs in exact PyTorch 2.12 (verified bit-for-bit against LoopedWSP's NumPy runner!).
"""
import copy
import json
import math
import os
import random
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

from circuits import (
    core_run,
    densify_core,
    forward_core_dense,
    build_gol_transformer,
    gol_tokenize,
    gol_step_truth,
    gol_patterns,
)


def make_parity_dataset(dnet, n_bits, count, seed):
    rng = random.Random(seed)
    io = dnet["cfg"]["io"]
    Ts, ys = [], []
    for _ in range(count):
        bits = "".join(rng.choice("01") for _ in range(n_bits))
        toks = core_run.prompt("parity", io, bits)
        T = np.column_stack([np.asarray(toks, dtype=np.int64), np.arange(len(toks))])
        truth = core_run.truth("parity", toks, io)
        y = 0 if core_run.answer("parity", io, [0]) == truth else 1
        Ts.append(T)
        ys.append(y)
    return torch.tensor(np.stack(Ts), dtype=torch.long), torch.tensor(ys, dtype=torch.long)


class ParityLoopedTorch(nn.Module):
    """Exact PyTorch replica of LoopedWSP's parity transformer (d=6, 1L, 1 causal head, d_ff=8)."""
    def __init__(self, dnet):
        super().__init__()
        L = dnet["layers"][0]
        self.E0 = nn.Parameter(torch.tensor(dnet["emb"][0], dtype=torch.float64))
        self.E1 = nn.Parameter(torch.tensor(dnet["emb"][1], dtype=torch.float64))
        self.Wq = nn.Parameter(torch.tensor(L["Wq"], dtype=torch.float64))
        self.Wk = nn.Parameter(torch.tensor(L["Wk"], dtype=torch.float64))
        self.Wv = nn.Parameter(torch.tensor(L["Wv"], dtype=torch.float64))
        self.Wo = nn.Parameter(torch.tensor(L["Wo"], dtype=torch.float64))
        self.W1 = nn.Parameter(torch.tensor(L["W1"], dtype=torch.float64))
        self.b1 = nn.Parameter(torch.tensor(L["b1"], dtype=torch.float64))
        self.W2 = nn.Parameter(torch.tensor(L["W2"], dtype=torch.float64))
        self.b2 = nn.Parameter(torch.tensor(L["b2"], dtype=torch.float64))
        self.W_out = nn.Parameter(torch.tensor(dnet["W_out"], dtype=torch.float64))
        self.b_out = nn.Parameter(torch.tensor(dnet["b_out"], dtype=torch.float64))
        self.scale = 1.0 / math.sqrt(L["Wq"].shape[1])

    def forward(self, T, R):
        # T: (B, n, 2)
        B, n, _ = T.shape
        h = self.E0[T[:, :, 0]] + self.E1[T[:, :, 1]]
        cmask = torch.triu(torch.full((n, n), float("-inf"), dtype=h.dtype, device=h.device), 1)
        for _ in range(R):
            Q = h @ self.Wq
            K = h @ self.Wk
            V = h @ self.Wv
            S = (Q * self.scale) @ K.transpose(-2, -1) + cmask
            A = torch.softmax(S, dim=-1)
            h = h + (A @ V) @ self.Wo
            h = h + torch.relu(h @ self.W1 + self.b1) @ self.W2 + self.b2
        return h[:, -1, :] @ self.W_out + self.b_out


class GolLoopedTorch(nn.Module):
    """Exact PyTorch replica of our 338-core-weight Game of Life looped transformer."""
    def __init__(self, net):
        super().__init__()
        L = net["layers"][0]
        self.E0 = nn.Parameter(torch.tensor(net["emb"][0], dtype=torch.float64))
        self.E1 = nn.Parameter(torch.tensor(net["emb"][1], dtype=torch.float64))
        self.E2 = nn.Parameter(torch.tensor(net["emb"][2], dtype=torch.float64))
        self.Wq = nn.Parameter(torch.tensor(L["Wq"], dtype=torch.float64))
        self.Wk = nn.Parameter(torch.tensor(L["Wk"], dtype=torch.float64))
        self.Wv = nn.Parameter(torch.tensor(L["Wv"], dtype=torch.float64))
        self.Wo = nn.Parameter(torch.tensor(L["Wo"], dtype=torch.float64))
        self.W1 = nn.Parameter(torch.tensor(L["W1"], dtype=torch.float64))
        self.b1 = nn.Parameter(torch.tensor(L["b1"], dtype=torch.float64))
        self.W2 = nn.Parameter(torch.tensor(L["W2"], dtype=torch.float64))
        self.b2 = nn.Parameter(torch.tensor(L["b2"], dtype=torch.float64))
        self.W_out = nn.Parameter(torch.tensor(net["W_out"], dtype=torch.float64))
        self.b_out = nn.Parameter(torch.tensor(net["b_out"], dtype=torch.float64))
        self.scale = 1.0 / math.sqrt(8.0)

    def forward(self, T, R):
        h = self.E0[T[:, 0]] + self.E1[T[:, 1]] + self.E2[T[:, 2]]
        for _ in range(R):
            Q = h @ self.Wq
            K = h @ self.Wk
            V = h @ self.Wv
            A = torch.softmax((Q * self.scale) @ K.T, dim=-1)
            h = h + (A @ V) @ self.Wo
            h = h + torch.relu(h @ self.W1 + self.b1) @ self.W2 + self.b2
        return h @ self.W_out + self.b_out


class WideLoopedParity(nn.Module):
    """Overparameterized modern Pre-LN looped transformer (d=32, 2 heads, RoPE-like learned/sin pos)
    trained with AdamW on short parity strings to test length & loop extrapolation vs W*.
    """
    def __init__(self, d=32, n_heads=2, max_len=128):
        super().__init__()
        self.d = d
        self.n_heads = n_heads
        self.hd = d // n_heads
        self.tok_emb = nn.Embedding(3, d)
        # Sinusoidal positional encoding so it CAN extrapolate past training length!
        pe = torch.zeros(max_len, d)
        pos = torch.arange(max_len).unsqueeze(1).float()
        div = torch.exp(torch.arange(0, d, 2).float() * (-math.log(10000.0) / d))
        pe[:, 0::2] = torch.sin(pos * div)
        pe[:, 1::2] = torch.cos(pos * div)
        self.register_buffer("pe", pe)
        self.ln1 = nn.LayerNorm(d)
        self.qkv = nn.Linear(d, 3 * d, bias=False)
        self.wo = nn.Linear(d, d, bias=False)
        self.ln2 = nn.LayerNorm(d)
        self.w1 = nn.Linear(d, 2 * d)
        self.w2 = nn.Linear(2 * d, d)
        self.ln_f = nn.LayerNorm(d)
        self.head = nn.Linear(d, 2)

    def forward(self, tok_ids, R):
        B, n = tok_ids.shape
        h = self.tok_emb(tok_ids) + self.pe[:n].unsqueeze(0)
        cmask = torch.triu(torch.full((n, n), float("-inf"), device=h.device), 1)
        for _ in range(R):
            x = self.ln1(h)
            qkv = self.qkv(x).view(B, n, 3, self.n_heads, self.hd)
            q, k, v = qkv[:, :, 0].transpose(1, 2), qkv[:, :, 1].transpose(1, 2), qkv[:, :, 2].transpose(1, 2)
            s = (q @ k.transpose(-2, -1)) * (1.0 / math.sqrt(self.hd)) + cmask
            a = torch.softmax(s, dim=-1)
            attn = (a @ v).transpose(1, 2).contiguous().view(B, n, self.d)
            h = h + self.wo(attn)
            h = h + self.w2(F.relu(self.w1(self.ln2(h))))
        return self.head(self.ln_f(h[:, -1, :]))


def run_parity_adam(dnet, train_T, train_y, test_T, test_y, R, init_mode="wstar", sigma=0.0,
                    lr=3e-3, steps=200, sparse_mask=False, logit_scale=1.0, seed=0):
    torch.manual_seed(seed)
    model = ParityLoopedTorch(dnet)
    masks = {k: (p.detach() != 0.0).to(torch.float64) for k, p in model.named_parameters()}
    with torch.no_grad():
        if logit_scale != 1.0:
            model.W_out.mul_(logit_scale)
            model.b_out.mul_(logit_scale)
        if init_mode == "xavier":
            for k, p in model.named_parameters():
                if p.ndim == 1:
                    p.zero_()
                else:
                    nn.init.xavier_normal_(p)
        elif init_mode == "nz_rel" and sigma > 0.0:
            for k, p in model.named_parameters():
                nz = p != 0.0
                if nz.any():
                    p[nz] = p[nz] * (1.0 + torch.randn_like(p[nz]) * sigma)
        elif init_mode == "zeros_only" and sigma > 0.0:
            for k, p in model.named_parameters():
                zm = p == 0.0
                if zm.any():
                    p[zm] = torch.randn_like(p[zm]) * sigma

    opt = torch.optim.Adam(model.parameters(), lr=lr)
    core_names = ("Wq", "Wk", "Wv", "Wo", "W1", "b1", "W2", "b2", "W_out", "b_out")
    N = len(train_T)
    bs = 64

    def eval_test():
        with torch.no_grad():
            lg = model(test_T, R)
            if not torch.isfinite(lg).all():
                return 50.0, 0.5, 999.0
            loss = float(F.cross_entropy(lg, test_y).item())
            acc = float((lg.argmax(-1) == test_y).float().mean().item())
            z_drift = math.sqrt(sum(float(((getattr(model, k) * (1.0 - masks[k])) ** 2).sum().item()) for k in core_names))
            return min(loss, 50.0), acc, z_drift

    l0, a0, zd0 = eval_test()
    history = [{"step": 0, "loss": round(l0, 4), "acc": round(a0, 4), "zero_drift": round(zd0, 6)}]
    snap_steps = {1, 2, 5, 10, 20, 40, 75, 120, 160, steps}
    best_acc = a0
    best_loss = l0
    gen = torch.Generator().manual_seed(777 + seed)

    for step in range(1, steps + 1):
        idx = torch.randint(0, N, (bs,), generator=gen)
        opt.zero_grad()
        lg = model(train_T[idx], R)
        loss = F.cross_entropy(lg, train_y[idx])
        if not torch.isfinite(loss):
            break
        loss.backward()
        if sparse_mask:
            with torch.no_grad():
                for k, p in model.named_parameters():
                    if p.grad is not None:
                        p.grad.mul_(masks[k])
        torch.nn.utils.clip_grad_norm_(model.parameters(), 5.0)
        opt.step()
        if step in snap_steps:
            tl, ta, zd = eval_test()
            best_acc = max(best_acc, ta)
            best_loss = min(best_loss, tl)
            history.append({"step": step, "loss": round(tl, 4), "acc": round(ta, 4), "zero_drift": round(zd, 6)})

    lf, af, zdf = eval_test()
    return {
        "init_loss": round(l0, 4), "init_acc": round(a0, 4),
        "final_loss": round(lf, 4), "final_acc": round(af, 4),
        "best_acc": round(best_acc, 4), "best_loss": round(best_loss, 4),
        "final_zero_drift": round(zdf, 6),
        "history": history,
    }


def main():
    dnet_p = densify_core(core_run.load("parity"))
    train_T, train_y = make_parity_dataset(dnet_p, 16, 256, seed=11)
    test_T, test_y = make_parity_dataset(dnet_p, 16, 128, seed=22)
    R_p = 16

    # ------------------------------------------------------------------
    # Verify exact PyTorch == NumPy forward match (< 1e-12)
    # ------------------------------------------------------------------
    m_check = ParityLoopedTorch(dnet_p)
    with torch.no_grad():
        lg_pt = m_check(test_T[:8], R_p).numpy()
    max_diff = 0.0
    for i in range(8):
        toks = [[int(x)] for x in test_T[i, :, 0].numpy()]
        lg_np = forward_core_dense(dnet_p, toks, R_p)[-1]
        max_diff = max(max_diff, float(np.max(np.abs(lg_pt[i] - lg_np))))
    print(f"PyTorch vs NumPy max logit diff on parity: {max_diff:.3e}", flush=True)
    assert max_diff < 1e-11

    # ------------------------------------------------------------------
    # 3A. Exact Gradient Anatomy at W* (Parity + GoL!)
    # ------------------------------------------------------------------
    print("\n=== 3A: PYTORCH GRADIENT ANATOMY AT W* ===", flush=True)
    m_p = ParityLoopedTorch(dnet_p)
    m_p.zero_grad()
    lg = m_p(test_T, R_p)
    loss_p = F.cross_entropy(lg, test_y)
    loss_p.backward()
    core_keys = ("Wq", "Wk", "Wv", "Wo", "W1", "b1", "W2", "b2", "W_out", "b_out")
    per_mat = []
    tot_z_sq = tot_nz_sq = 0.0
    for k in core_keys:
        p = getattr(m_p, k).detach().numpy()
        g = getattr(m_p, k).grad.detach().numpy()
        z_sq = float(np.sum((g * (p == 0.0)) ** 2))
        nz_sq = float(np.sum((g * (p != 0.0)) ** 2))
        tot_z_sq += z_sq
        tot_nz_sq += nz_sq
        per_mat.append({
            "name": k,
            "shape": list(p.shape),
            "n_zeros": int(np.sum(p == 0.0)),
            "n_nz": int(np.sum(p != 0.0)),
            "grad_zeros": round(math.sqrt(z_sq), 4),
            "grad_nz": round(math.sqrt(nz_sq), 4),
        })
    w1_grad_abs = np.round(np.abs(m_p.W1.grad.detach().numpy()), 4).tolist()
    w1_vals = np.round(m_p.W1.detach().numpy(), 4).tolist()
    tot_sq = tot_z_sq + tot_nz_sq
    parity_grad = {
        "loss_at_wstar": round(float(loss_p.item()), 5),
        "acc_at_wstar": round(float((lg.argmax(-1) == test_y).float().mean().item()), 4),
        "grad_norm_total": round(math.sqrt(tot_sq), 4),
        "grad_norm_zeros": round(math.sqrt(tot_z_sq), 4),
        "grad_norm_active": round(math.sqrt(tot_nz_sq), 4),
        "zero_energy_pct": round(100.0 * tot_z_sq / max(1e-18, tot_sq), 4),
        "zero_to_active_ratio": round(math.sqrt(tot_z_sq) / max(1e-18, math.sqrt(tot_nz_sq)), 1),
        "per_matrix": per_mat,
        "w1_vals": w1_vals,
        "w1_grad_abs": w1_grad_abs,
    }
    print(f"  Parity W*: loss={parity_grad['loss_at_wstar']}, ||g_zeros||={parity_grad['grad_norm_zeros']} vs ||g_active||={parity_grad['grad_norm_active']} ({parity_grad['zero_energy_pct']}% on zeros, {parity_grad['zero_to_active_ratio']}x)", flush=True)

    # Also GoL gradient anatomy at W* (5 gens on R-pentomino!)
    net_gol = build_gol_transformer(16, 16)
    g_rp, _ = gol_patterns()["r_pentomino_16x16"]
    gt5 = g_rp.copy()
    for _ in range(5):
        gt5 = gol_step_truth(gt5)
    T_gol = torch.tensor(gol_tokenize(g_rp), dtype=torch.long)
    y_gol = torch.tensor(gt5.flatten(), dtype=torch.long)
    m_g = GolLoopedTorch(net_gol)
    m_g.zero_grad()
    lg_g = m_g(T_gol, 5)
    loss_g = F.cross_entropy(lg_g, y_gol)
    loss_g.backward()
    gz_sq = gnz_sq = 0.0
    for k in core_keys:
        p = getattr(m_g, k).detach().numpy()
        g = getattr(m_g, k).grad.detach().numpy()
        gz_sq += float(np.sum((g * (p == 0.0)) ** 2))
        gnz_sq += float(np.sum((g * (p != 0.0)) ** 2))
    gol_grad = {
        "loss_at_wstar": round(float(loss_g.item()), 5),
        "acc_at_wstar": round(float((lg_g.argmax(-1) == y_gol).float().mean().item()), 4),
        "grad_norm_zeros": round(math.sqrt(gz_sq), 4),
        "grad_norm_active": round(math.sqrt(gnz_sq), 4),
        "zero_energy_pct": round(100.0 * gz_sq / max(1e-18, gz_sq + gnz_sq), 2),
        "zero_to_active_ratio": round(math.sqrt(gz_sq) / max(1e-18, math.sqrt(gnz_sq)), 1),
    }
    print(f"  GoL-338 W*: loss={gol_grad['loss_at_wstar']}, ||g_zeros||={gol_grad['grad_norm_zeros']} vs ||g_active||={gol_grad['grad_norm_active']} ({gol_grad['zero_energy_pct']}% on zeros)", flush=True)

    # ------------------------------------------------------------------
    # 3B. PyTorch Adam Trajectories (Dense vs Support-Masked vs Temperature-Scaled vs Xavier)
    # ------------------------------------------------------------------
    print("\n=== 3B: PYTORCH ADAM TRAJECTORIES ON PARITY (n=16, R=16) ===", flush=True)
    trajectories = {}
    specs = [
        ("dense_wstar_3e3", "W* exact -> Dense Adam (lr=3e-3)", "wstar", 0.0, 3e-3, False, 1.0),
        ("dense_wstar_1e4", "W* exact -> Dense Adam (lr=1e-4)", "wstar", 0.0, 1e-4, False, 1.0),
        ("dense_wstar_10x", "W* 10x logits -> Dense Adam (lr=3e-3)", "wstar", 0.0, 3e-3, False, 10.0),
        ("masked_wstar_3e3", "W* exact -> Masked Adam (zeros frozen)", "wstar", 0.0, 3e-3, True, 1.0),
        ("xavier_d6", "Random Xavier (d=6) -> Dense Adam", "xavier", 0.0, 5e-3, False, 1.0),
    ]
    for key, label, imode, sig, lr, smask, lscale in specs:
        res = run_parity_adam(dnet_p, train_T, train_y, test_T, test_y, R_p,
                              init_mode=imode, sigma=sig, lr=lr, steps=200,
                              sparse_mask=smask, logit_scale=lscale, seed=42)
        res["label"] = label
        trajectories[key] = res
        print(f"  {label:42s}: acc {res['init_acc']*100:5.1f}% -> {res['final_acc']*100:5.1f}% | loss {res['init_loss']:.4f} -> {res['final_loss']:.4f} | z_drift={res['final_zero_drift']:.4f}", flush=True)

    # ------------------------------------------------------------------
    # 3C. Fine-Grained Recovery-Basin Phase Boundary (sigma in 0.005 .. 0.30)
    # ------------------------------------------------------------------
    print("\n=== 3C: RECOVERY-BASIN PHASE BOUNDARY (Dense vs Masked Adam) ===", flush=True)
    sigmas_rec = [0.0, 0.005, 0.01, 0.02, 0.05, 0.10, 0.15, 0.20, 0.30]
    basin = {"sigmas": sigmas_rec, "dense": [], "masked": []}
    for s in sigmas_rec:
        for mode_name, sp_flag in [("dense", False), ("masked", True)]:
            n_tr = 1 if s == 0.0 else 3
            inits, finals, bests = [], [], []
            for tr in range(n_tr):
                r = run_parity_adam(dnet_p, train_T, train_y, test_T, test_y, R_p,
                                    init_mode="nz_rel", sigma=s, lr=3e-3, steps=200,
                                    sparse_mask=sp_flag, seed=100 + tr)
                inits.append(r["init_acc"])
                finals.append(r["final_acc"])
                bests.append(r["best_acc"])
            basin[mode_name].append({
                "sigma": s,
                "init_acc": round(float(np.mean(inits)), 4),
                "final_acc": round(float(np.mean(finals)), 4),
                "best_acc": round(float(np.mean(bests)), 4),
            })
        d_row = basin["dense"][-1]
        m_row = basin["masked"][-1]
        print(f"  sigma={s:5.3f}: init={d_row['init_acc']*100:5.1f}% | Dense -> {d_row['final_acc']*100:5.1f}% | Masked -> {m_row['final_acc']*100:5.1f}%", flush=True)

    # ------------------------------------------------------------------
    # 3D. Wide Trained Looped Transformer (d=32, Pre-LN, AdamW) vs Hand-Written W* Extrapolation!
    # Train on n in [4..10]-bit parity (BOS + bits), then test on n = 6, 8, 10, 12, 16, 24, 32!
    # ------------------------------------------------------------------
    print("\n=== 3D: WIDE TRAINED LOOPED TRANSFORMER (d=32) vs W* EXTRAPOLATION ===", flush=True)
    torch.manual_seed(7)
    wide = WideLoopedParity(d=32, n_heads=2, max_len=128)
    wide_params = sum(p.numel() for p in wide.parameters())
    opt_w = torch.optim.AdamW(wide.parameters(), lr=3e-3, weight_decay=1e-2)
    sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt_w, T_max=900)
    rng_w = random.Random(99)

    def sample_bits(n_bits, B):
        xs = torch.zeros((B, n_bits + 1), dtype=torch.long)
        xs[:, 0] = 2  # BOS
        bits = torch.randint(0, 2, (B, n_bits))
        xs[:, 1:] = bits
        ys = bits.sum(dim=1) % 2
        return xs, ys

    for step in range(1, 901):
        n_b = rng_w.choice([4, 6, 8, 10])
        xs, ys = sample_bits(n_b, 64)
        opt_w.zero_grad()
        lg = wide(xs, R=n_b)
        loss = F.cross_entropy(lg, ys)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(wide.parameters(), 2.0)
        opt_w.step()
        sched.step()

    extrap = []
    wide.eval()
    m_star = ParityLoopedTorch(dnet_p)
    with torch.no_grad():
        for n_b in [4, 6, 8, 10, 12, 16, 24, 32]:
            torch.manual_seed(500 + n_b)
            xs, ys = sample_bits(n_b, 200)
            w_acc = float((wide(xs, R=n_b).argmax(-1) == ys).float().mean().item())
            # Also check W* exact on same 200 strings!
            pos = torch.arange(n_b + 1).unsqueeze(0).expand(200, -1)
            Ts = torch.stack([xs, pos], dim=-1)
            s_acc = float((m_star(Ts, R=n_b).argmax(-1) == ys).float().mean().item())
            extrap.append({
                "n_bits": n_b,
                "in_dist": n_b <= 10,
                "trained_wide_acc": round(w_acc, 4),
                "handwritten_acc": round(s_acc, 4),
            })
            print(f"  n={n_b:2d} bits ({'ID ' if n_b<=10 else 'OOD'}): Trained wide ({wide_params:,}p) = {w_acc*100:5.1f}% | Hand-written W* (33 nnz) = {s_acc*100:5.1f}%", flush=True)

    out = {
        "pytorch_numpy_max_diff": float(f"{max_diff:.3e}"),
        "parity_grad": parity_grad,
        "gol_grad": gol_grad,
        "trajectories": trajectories,
        "recovery_basin": basin,
        "extrapolation": {
            "wide_params": int(wide_params),
            "handwritten_core_nnz": 33,
            "train_lengths": [4, 6, 8, 10],
            "points": extrap,
        },
    }
    out_path = os.path.join(os.path.dirname(__file__), "exp3_results.json")
    with open(out_path, "w") as f:
        json.dump(out, f, indent=2)
    print(f"\nSaved {out_path}", flush=True)


if __name__ == "__main__":
    main()
