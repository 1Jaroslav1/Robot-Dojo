# JEPA and world models for robotics (state of 27 December 2026)

Reading conventions. "Author claim" = reported by the people who built the method. "Independent" = measured by a different group. Most 2026 items are arXiv preprints. Success rates come from different protocols and must not be compared across papers unless a finding says they were run together. `sg` = stop-gradient, EMA = exponential moving average, CEM = cross-entropy method.

## 1. What did LeCun's 2022 position paper propose, and how do energy-based, joint-embedding and generative architectures differ?

### Takeaway
The paper proposes a modular, differentiable agent that plans by minimising cost through a learned world model, and JEPA is the proposed form of that world model: predict the *representation* of y from the representation of x, not y itself. The price of leaving pixel space is that collapse becomes possible, so an anti-collapse mechanism is a required part of the design.

### Cited Findings

**The agent architecture**
- Six modules: configurator (sets up the others for the task), perception (estimates world state), world model (fills in missing state and predicts future states under proposed actions), cost (hard-wired intrinsic cost plus trainable critic that predicts future intrinsic cost), actor (proposes action sequences, outputs the first action), short-term memory (states and their costs) — [Meta AI blog on the paper](https://ai.meta.com/blog/yann-lecun-advances-in-ai-research/)
- The perception-planning-action cycle is akin to model predictive control; the difference is that the world model is learned. It differs from RL because the cost function is known and all modules are differentiable — [Dawid & LeCun lecture notes, arXiv 2306.02572](https://arxiv.org/abs/2306.02572)
- Hierarchical version (H-JEPA): stacked JEPAs, lower level predicts short-term with much detail, higher level predicts longer-term with less detail. High-level planned states act as subgoals for the lower level; only the first low-level action is executed, then the loop repeats — [Meta AI blog](https://ai.meta.com/blog/yann-lecun-advances-in-ai-research/); [arXiv 2306.02572](https://arxiv.org/abs/2306.02572)

**Energy-based models (EBM)**
- An EBM assigns a scalar energy F(x,y), low for compatible pairs and high for incompatible ones. Inference is y* = argmin_y F(x,y). With a latent variable z: F(x,y) = min_z E(x,y,z). The energy is used for inference; it is not itself the training loss — [arXiv 2306.02572](https://arxiv.org/abs/2306.02572)
- Motivation: normalised probability densities are intractable for high-dimensional continuous data such as video. Cost: energies are uncalibrated, so two separately trained EBMs are hard to combine and uncertainty is harder to read — [arXiv 2306.02572](https://arxiv.org/abs/2306.02572)
- Two training families. Contrastive: push energy down on data and up on generated negatives; scales badly with dimension. Regularised: limit the volume of space that can have low energy. The authors favour the second — [arXiv 2306.02572](https://arxiv.org/abs/2306.02572)

**JEPA**
- Two encoders give s_x = Enc(x) and s_y = Enc(y); a predictor estimates s_y from s_x with help of a latent z that holds information about y missing from x. Energy = distance between the prediction and s_y — [arXiv 2306.02572](https://arxiv.org/abs/2306.02572)
- Four training criteria: (1) s_x maximally informative about x; (2) s_y maximally informative about y; (3) s_y easily predictable from s_x; (4) minimal information taken from z. VICReg is named as one implementation — [Meta AI blog](https://ai.meta.com/blog/yann-lecun-advances-in-ai-research/)

**The three architectures side by side** (taxonomy of the I-JEPA paper, Fig. 2)

| | Compared quantity | Collapse risk | Source |
|---|---|---|---|
| Joint-embedding (JEA) | embeddings of two compatible views should be similar | yes: constant encoder gives a flat energy landscape | [I-JEPA, arXiv 2301.08243](https://arxiv.org/abs/2301.08243) |
| Generative | decoder reconstructs y itself from x and z | not a concern as long as z has low information capacity compared with y | [I-JEPA](https://arxiv.org/abs/2301.08243) |
| JEPA | predictor output against the *embedding* of y, conditioned on z | yes, as for JEA | [I-JEPA](https://arxiv.org/abs/2301.08243) |

- Evidence that the target space matters: in I-JEPA, applying the loss in pixel space instead of representation space significantly degrades the semantic level of the features (author ablation, 1% ImageNet) — [I-JEPA](https://arxiv.org/abs/2301.08243). V-JEPA reports the same direction for video — [V-JEPA, arXiv 2404.08471](https://arxiv.org/abs/2404.08471)

### Inferences
- A clean teaching order: regression in pixel space (blurry average) → predict in embedding space → constant encoder gives zero loss → why every later method is an answer to "how do we forbid the constant?".
- In V-JEPA-type masked models, "z" is only a mask-position token, and in robot world models it is the known action. The stochastic latent z of the 2022 proposal is absent from the mainstream models in section 2. So they predict a single value, not a set of futures.

### Gaps
- The paper itself ("A Path Towards Autonomous Machine Intelligence", v0.9.2, 27 June 2022, https://openreview.net/pdf?id=BZ5a1r-kVsf) sits behind a browser check and was not opened. The findings above come from Meta's own summary and the lecture notes co-authored by LeCun. Check section numbers, the Mode-1/Mode-2 wording and equations against the PDF before quoting them.

## 2. What is the lineage, with losses, scale, results and openness?

### Takeaway
Three generations: (a) two-view image methods (BYOL, SimSiam, VICReg), (b) masked latent prediction with an EMA teacher (I-JEPA → V-JEPA → V-JEPA 2 → 2.1), (c) action-conditioned world models, either on a frozen encoder (DINO-WM, V-JEPA 2-AC, RoboJEPA) or trained end to end with a statistical regulariser (PLDM, LeWM, H-JEPA). In 2026 the end-to-end SIGReg branch became the common research baseline.

### Cited Findings

**2.1 BYOL (2020)** — [arXiv 2006.07733](https://arxiv.org/abs/2006.07733)
- Online network (encoder f, projector g, predictor q; weights θ) and target network (f, g; weights ξ).
- Loss: L = || q̄_θ(z_θ) − z̄'_ξ ||² = 2 − 2·cos(q_θ(z_θ), z'_ξ), bars = L2-normalised; symmetrised by swapping views; minimised over θ only.
- Target update: ξ ← τξ + (1−τ)θ.
- Setup: ResNet-50, 1000 epochs, LARS. 74.3% ImageNet top-1 linear, 79.6% with a larger ResNet.
- Ablation of target (300 epochs): fixed random target 18.8%; τ=0.999 69.8%; τ=0.99 72.5%; τ=0.9 68.4%; τ=0 (stop-grad copy) 0.3%.

**2.2 SimSiam (2020)** — [arXiv 2011.10566](https://arxiv.org/abs/2011.10566)
- D(p,z) = − (p/‖p‖)·(z/‖z‖); L = ½ D(p1, sg(z2)) + ½ D(p2, sg(z1)). Shared weights, no EMA, no negatives, batch 256.
- ImageNet linear, ResNet-50: 68.1 / 70.0 / 70.8 / 71.3% at 100 / 200 / 400 / 800 epochs.
- Removing stop-gradient makes the loss reach its minimum and the outputs become constant.
- Code [facebookresearch/simsiam](https://github.com/facebookresearch/simsiam) (archived; non-standard licence tag).

**2.3 VICReg (2021)** — [arXiv 2105.04906](https://arxiv.org/abs/2105.04906)
- Batch embeddings Z, Z' (n × d):
  - invariance s(Z,Z') = (1/n) Σ_i ‖z_i − z'_i‖²
  - variance v(Z) = (1/d) Σ_j max(0, γ − sqrt(Var(z^j) + ε))
  - covariance c(Z) = (1/d) Σ_{i≠j} [C(Z)]²_{ij}, with C the batch covariance matrix
  - ℓ = λ s(Z,Z') + μ [v(Z)+v(Z')] + ν [c(Z)+c(Z')]
- Settings: λ = μ = 25, ν = 1, γ = 1, ε = 1e-4; ResNet-50 + 3-layer expander of width 8192. 73.2% ImageNet linear at 1000 epochs.
- Code [facebookresearch/vicreg](https://github.com/facebookresearch/vicreg), MIT.

**2.4 I-JEPA (2023)** — [arXiv 2301.08243](https://arxiv.org/abs/2301.08243)
- ViT context encoder, narrow ViT predictor conditioned on mask tokens, EMA target encoder.
- Loss: (1/M) Σ_{i=1..M} Σ_{j∈B_i} ‖ŝ_{y_j} − s_{y_j}‖²₂ (patch-level, in representation space).
- Masking: M = 4 target blocks, scale (0.15, 0.2), aspect (0.75, 1.5); one context block, scale (0.85, 1.0), unit aspect, with overlap with targets removed. Targets are cut from the *output* of the target encoder.
- Compute: ViT-H/14 on ImageNet with 16 A100 in under 72 h (<1200 GPU-hours); authors say over 10× more efficient than ViT-H/14 MAE.
- ImageNet linear: ViT-B/16 72.9, L/16 77.5, H/14 79.3, H/16 at 448 px 81.1 (MAE H/14: 77.2).
- Code and weights open but **CC BY-NC 4.0**, repository archived — [facebookresearch/ijepa](https://github.com/facebookresearch/ijepa)

**2.5 V-JEPA (February 2024)** — [arXiv 2404.08471](https://arxiv.org/abs/2404.08471)
- Loss: min_{θ,φ} ‖ P_φ(E_θ(x), Δ_y) − sg(Ē_θ(y)) ‖₁, Ē = EMA encoder, Δ_y = position of masked tokens. L1, not L2.
- Masking: short-range = union of 8 blocks covering 15% of each frame; long-range = union of 2 blocks covering 70%; average masking ratio about 90%.
- Scale: VideoMix2M (2M videos), 90K iterations, batch 3072, up to ViT-H/16.
- Frozen-backbone results: 81.9% Kinetics-400, 72.2% Something-Something v2 (SSv2), 77.9% ImageNet-1K.
- Licence **CC BY-NC 4.0** — [facebookresearch/jepa](https://github.com/facebookresearch/jepa)

**2.6 V-JEPA 2 (June 2025)** — [arXiv 2506.09985](https://arxiv.org/abs/2506.09985)
- Loss: min ‖ P_φ(Δ_y, E_θ(x)) − sg(E_θ̄(y)) ‖₁ on masked patches only. Tubelets 2×16×16, 3D-RoPE, the V-JEPA multiblock masking, fixed EMA coefficient (0.99925 in the hyperparameter table).
- Scale: VideoMix22M (22M samples, over 1M hours), ViT-L (300M) to ViT-g (1B). Schedule: 12K warm-up, 228K constant learning rate, 12K cool-down at higher resolution and longer clips.
- Results: 77.3% SSv2, 39.7 recall@5 on Epic-Kitchens-100 anticipation; aligned with an LLM 84.0 on PerceptionTest.
- Code and weights open, mostly **MIT**, parts Apache 2.0 — [facebookresearch/vjepa2](https://github.com/facebookresearch/vjepa2)

**2.7 V-JEPA 2-AC (June 2025), the action-conditioned model** — [arXiv 2506.09985](https://arxiv.org/abs/2506.09985)
- Frozen ViT-g encoder applied per frame: feature map 16×16×1408. Predictor: ~300M parameters, 24 layers, 16 heads, width 1024, block-causal attention over interleaved (a_k, s_k, z_k).
- s_k: 7-D end-effector state (3 position, 3 Euler angles, 1 gripper). a_k: 7-D change of state between frames.
- Data: under 62 hours of unlabelled DROID video (~23k trajectories, successes and failures), 4 s clips at 4 fps, batch 256.
- Losses:
  - teacher forcing: L_TF = (1/T) Σ_{k=1..T} ‖ P_φ((a_t, s_t, E(x_t))_{t≤k}) − E(x_{k+1}) ‖₁, T = 15
  - rollout: L_roll = ‖ P_φ(a_{1:T}, s_1, z_1) − z_{T+1} ‖₁, T = 2
  - total = L_TF + L_roll
- Zero-shot on Franka arms in two labs not in DROID, 10 trials per cell, average of labs:

| | Reach | Grasp cup | Grasp box | Reach w/ cup | Reach w/ box | Pick-place cup | Pick-place box |
|---|---|---|---|---|---|---|---|
| Octo (fine-tuned on DROID) | 100 | 15 | 0 | 15 | 70 | 15 | 10 |
| V-JEPA 2-AC | 100 | 65 | 25 | 75 | 75 | 80 | 65 |

- Pick-and-place used human-provided **sub-goal images** (grasped, near target, final), followed for 4, 10 and 4 steps. The camera position was chosen by hand after trying several.
- **Later correction, by the JEPA-WMs study (code hosted by Meta FAIR, so not fully independent):** the public code miscomputed the 2-step rollout loss; it computed ‖P(a_{1:T}, s_1, z_1) − z_T‖₁. The public checkpoint had a much lower action score on their DROID protocol than their bug-fixed retraining, although its decoded rollouts looked similar — [JEPA-WMs study, arXiv 2512.24497, App. C](https://arxiv.org/abs/2512.24497)

**2.8 V-JEPA 2.1 (March 2026)** — [arXiv 2603.14482](https://arxiv.org/abs/2603.14482)
- Problem: V-JEPA 2 dense features are weak (22.2 mIoU ADE20K, 0.682 RMSE NYUv2, linear probe). Fix: L_dense = L_predict + L_ctx, with L_ctx = (1/|C|) Σ_{i∈C} λ_i ‖ P_φ(E_θ(x),Δ_y)_i − sg(E_θ̄(y)_i) ‖₁ on *visible* tokens and λ_i = λ / sqrt(d_min(i, M)), distance to the nearest masked token. λ is warmed up over epochs 50–100.
- Also: the loss is applied at several encoder depths, separate image/video tokenisers, 163M-sample dataset, ViT-G (2B).
- Results: SSv2 77.7%, NYUv2 0.307 RMSE (linear probe), EK100 40.8 recall@5.
- Robot result needs care. The abstract says +20% grasping. Table 6 (cup, 10 tasks per skill) shows 60% → 70% with identical planner settings and 80% only with a longer horizon (300 samples, 15 iterations, horizon 8). Pick-and-place stayed at 80%.
- Weights: ViT-B 80M, L 300M (distilled), g 1B, G 2B, in the same repository — [facebookresearch/vjepa2](https://github.com/facebookresearch/vjepa2)

**2.9 DINO-WM (November 2024)** — [arXiv 2411.04983](https://arxiv.org/abs/2411.04983)
- Frozen DINOv2 patch features (14×14×384 from 196 px images); causal ViT predictor, depth 6, 16 heads, ~19M parameters; action embedding concatenated to each patch.
- Loss: L = ‖ p_θ(enc(o_{t−H:t}), φ(a_{t−H:t})) − enc(o_{t+1}) ‖². Optional decoder trained separately, for visualisation only.
- Success rate: PointMaze 0.98, Wall 0.96, Reacher 0.92, PushT 0.90. DreamerV3 trained without reward: 1.00, 1.00, 0.64, 0.30. TD-MPC2 without reward: 0 on all four. This is not those methods' intended setting.
- Code MIT — [gaoyuezhou/dino_wm](https://github.com/gaoyuezhou/dino_wm)

**2.10 PLDM (February 2025)** — [arXiv 2502.14819](https://arxiv.org/abs/2502.14819)
- End-to-end JEPA: L = L_sim + α L_var + β L_cov + δ L_time-sim + ω L_IDM (VICReg terms, temporal smoothness, inverse dynamics that regresses the action from two consecutive latents).
- Author finding: planning generalises better to new layouts and copes better with suboptimal data, while model-free RL benefits most from large, high-quality data. Code MIT — [vladisai/PLDM](https://github.com/vladisai/PLDM)

**2.11 LeJEPA / SIGReg (November 2025)** — [arXiv 2511.08544](https://arxiv.org/abs/2511.08544)
- L_pred = (1/V) Σ_{v'} ‖ μ_n − z_{n,v'} ‖², μ_n = mean of the V_g global-view embeddings.
- SIGReg = (1/|A|) Σ_{a∈A} T({aᵀ z_n}), A = random unit directions, T = Epps–Pulley statistic: EP = N ∫ |φ̂(t) − e^{−t²/2}|² w(t) dt, with φ̂(t) = (1/N) Σ_n e^{i t aᵀz_n}.
- L_LeJEPA = (λ/V) Σ_v SIGReg({z_{n,v}}_n) + ((1−λ)/B) Σ_n L_pred.
- Defaults: λ = 0.05, 2 global + 8 local views; reference code uses 256 slices (default argument), 17 integration points on [−5, 5], directions resampled every step. O(N) time and memory.
- No stop-gradient, no teacher, no predictor needed for images. 79% ImageNet linear with ViT-H/14. In the paper's own frozen transfer table, I-JEPA ViT-H variants average about the same or slightly higher (LeJEPA ViT-L 79.48 vs I-JEPA ViT-H 78.50 and 80.70 with STOP).
- Code [galilai-group/lejepa](https://github.com/galilai-group/lejepa), **CC BY-NC 4.0**.

**2.12 LeWorldModel, LeWM (March 2026; NeurIPS 2026 poster)** — [arXiv 2603.19312](https://arxiv.org/abs/2603.19312), [NeurIPS page](https://neurips.cc/virtual/2026/poster/150076)
- L = ‖ẑ_{t+1} − z_{t+1}‖² + λ·SIGReg(Z), ẑ_{t+1} = pred_φ(z_t, a_t); λ = 0.1, M = 1024 projections. Gradients flow through everything.
- ~15M parameters: ViT-Tiny encoder (~5M, patch 14, [CLS] → one 192-D vector, projector with BatchNorm) + 6-layer transformer predictor (~10M, actions through AdaLN, 10% dropout). 224 px, batch 128, 4-frame sub-trajectories, frame-skip 5, 10 epochs, single GPU, a few hours.
- Success (as tabulated by a later paper, which took DINO-WM and PLDM numbers from LeWM): TwoRoom / Reacher / PushT / Cube = LeWM 87 / 86 / 96 / 74; PLDM 97 / 78 / 78 / 65; DINO-WM 100 / 79 / 74 / 86 — [PACE-WM, arXiv 2611.27173, Table 1](https://arxiv.org/abs/2611.27173)
- Authors note it is *worse* on the simplest task, TwoRoom, possibly because a high-dimensional Gaussian prior fits low-dimensional data badly.
- Code MIT, checkpoints and datasets on Hugging Face — [lucas-maes/le-wm](https://github.com/lucas-maes/le-wm)

**2.13 Other 2026 work**
- **JEPA-WMs study** (December 2025, revised 2026): systematic ablation. DINO encoders beat V-JEPA encoders for planning; 2-step rollout loss best in simulation, 6-step on DROID; larger models help on real data but not in simulation; proprioception helps. Best model vs DINO-WM vs bug-fixed V-JEPA 2-AC on DROID score: 48.2 / 39.4 / 42.9. Code CC BY-NC 4.0 — [arXiv 2512.24497](https://arxiv.org/abs/2512.24497), [repo](https://github.com/facebookresearch/jepa-wms)
- **EB-JEPA** (February 2026): teaching-oriented library, each example trains on one GPU in a few hours: CIFAR-10 (91% probe accuracy), Moving MNIST, Two Rooms planning (97 ± 2%). Apache 2.0 — [arXiv 2602.03604](https://arxiv.org/abs/2602.03604), [repo](https://github.com/facebookresearch/eb_jepa)
- **RoboJEPA** (October 2026, FAIR at Meta): frozen V-JEPA 2.1 encoder, predictors from 22M to 8B parameters, 23 datasets, 12 embodiments, 15,022 h of video (6,692 h with actions). Loss ½ L_TF + ½ L_AR, both L1, final rollout length 10. Prediction error follows L(C) = E + A·C^(α − γ ln C) in training compute. All checkpoints released, repository **CC BY-NC-SA 4.0** — [arXiv 2610.10515](https://arxiv.org/abs/2610.10515), [repo](https://github.com/facebookresearch/robo_jepa)
- **H-JEPA** (October 2026): first end-to-end hierarchy found; per level L^(ℓ) = L_pred^(ℓ) + λ_ℓ SIGReg(Z^(ℓ)). Visual AntMaze 18% → 73% with three levels at less planner compute. Control results are in simulation; on DROID only offline planning fidelity — [arXiv 2610.06805](https://arxiv.org/abs/2610.06805)
- **INTACT** (July 2026): learns the goal-to-action map during world-model training, so no search at test time: 95.61% macro success, 3.9–4.8 ms vs 1,650 ms for CEM; 60% on unseen real-robot scenes without real fine-tuning — [arXiv 2607.26056](https://arxiv.org/abs/2607.26056)
- **AdaJEPA** (June 2026): one self-supervised gradient step on the observed transition per MPC replan — [arXiv 2606.32026](https://arxiv.org/abs/2606.32026)
- **A²-JEPA** (December 2026): training only on expert data teaches "continuation", not consequences. Perturbed actions + inverse dynamics raise success on goals beyond the expert path from 23.9% to 71.9% on seven Meta-World tasks — [arXiv 2612.28528](https://arxiv.org/abs/2612.28528)
- **VL-JEPA** (December 2025): predicts continuous text embeddings instead of tokens — [arXiv 2512.10942](https://arxiv.org/abs/2512.10942)
- An X post of 13 December 2026 claiming to have "completely solved JEPA" had no paper or code as of 24 December 2026 — [Turing Post](https://www.turingpost.com/p/jepa-world-models-2026). Do not teach it as a result.

### Inferences
- For a student with one GPU, the practical set is EB-JEPA (Apache), LeWM (MIT) and DINO-WM (MIT). I-JEPA, V-JEPA 1, LeJEPA, JEPA-WMs and RoboJEPA are non-commercial; this matters if course labs reuse their code.
- Loss norm is a design choice, not theory: V-JEPA family uses L1, I-JEPA, DINO-WM and LeWM squared L2. In the JEPA-WMs study L2 beat L1 *as a planning cost* on all setups.

### Gaps
- No V-JEPA 3 was found. No independent real-robot replication of the V-JEPA 2-AC success table was found.
- BYOL code/licence was not checked. LeWM's exact success values were read from a secondary table because its own are in a figure.

## 3. What is collapse, how does each method prevent it, and what is proven?

### Takeaway
Collapse means the encoder maps different inputs to the same (or a low-rank) output, which makes prediction trivially perfect. Stop-gradient/EMA prevents it empirically with only partial theory; variance-covariance and SIGReg terms forbid it explicitly in the loss. But a regulariser on the *marginal* distribution does not guarantee that the representation keeps what the robot needs, and 2026 work proves and measures this.

### Cited Findings

**Forms of collapse**
- Complete: constant output, zero loss. V-JEPA states that the naive objective ‖P(E(x)) − E(y)‖₁ admits this solution — [arXiv 2404.08471](https://arxiv.org/abs/2404.08471)
- Informational (dimensional): variables vary together and carry redundant information; targeted by VICReg's covariance term — [arXiv 2105.04906](https://arxiv.org/abs/2105.04906)
- Slow-feature: the encoder keeps only what is constant in an episode (background) and drops the agent. JEPA with VICReg or SimCLR handled noise that changes each step, but failed when distractor noise was fixed — [Sobal et al., arXiv 2211.10831](https://arxiv.org/abs/2211.10831)

**Mechanism by method**

| Method | Mechanism | Status of the explanation |
|---|---|---|
| BYOL | predictor + EMA target + sg | Hypothesis. Authors: dynamics "still admit undesirable equilibria" but were not observed to converge there; with an optimal predictor the update follows the gradient of a conditional variance ([2006.07733](https://arxiv.org/abs/2006.07733)) |
| SimSiam | predictor + sg | Empirical; EM-like alternating optimisation offered as hypothesis ([2011.10566](https://arxiv.org/abs/2011.10566)) |
| I-JEPA, V-JEPA 1/2/2.1 | EMA target + sg + predictor | Empirical. V-JEPA adapts BYOL's argument to L1 (predictor → conditional median, encoder gradient → median absolute deviation) as motivation ([2404.08471](https://arxiv.org/abs/2404.08471)) |
| VICReg, PLDM | variance hinge + covariance penalty | Explicit in the loss; controls second moments only ([2105.04906](https://arxiv.org/abs/2105.04906)) |
| DINO-WM, V-JEPA 2-AC, RoboJEPA | frozen encoder, fixed targets | Collapse is impossible by construction, but the encoder cannot adapt to the task |
| LeJEPA, LeWM, H-JEPA | SIGReg | Theorems below; "provable" applies under stated assumptions |

**Ablation useful for teaching** (VICReg paper, 100 epochs, ImageNet linear) — [arXiv 2105.04906, Table 4](https://arxiv.org/abs/2105.04906)
- SimSiam with sg + predictor + BatchNorm: 67.9. Without BatchNorm: 35.1. With stop-gradient only (no predictor, no BatchNorm): collapse. Adding variance regularisation to that collapsed case: 56.8; variance + covariance: 66.1.
- Symmetric network with no regularisation: collapse. Variance only: 57.5. Variance + covariance: 68.6.

**Theory for EMA/stop-gradient**
- Tian et al. analysed *linear* networks: predictor and stop-gradient are both essential, EMA is not strictly necessary if the predictor learns faster, weight decay helps stability. The theory led to DirectPred, 72.4% ImageNet at 300 epochs against 72.5% for default BYOL — [arXiv 2102.06810](https://arxiv.org/abs/2102.06810)
- The LeWM authors state that EMA and stop-gradient in general do not minimise a well-defined objective and that their theory remains limited — [arXiv 2603.19312](https://arxiv.org/abs/2603.19312)

**What is proven about SIGReg / LeJEPA**
- Isotropic Gaussian embeddings minimise the integrated squared bias for k-NN and kernel probes under a covariance constraint; for linear probes, isotropic beats anisotropic embeddings — [arXiv 2511.08544](https://arxiv.org/abs/2511.08544)
- Cramér–Wold: if all 1-D projections match, the full distributions match. In practice only finitely many random directions are used; the paper gives error bounds depending on smoothness. Matching a finite number of moments is not sufficient (Theorem 3). Mini-batch gradient bias is O(1/N) — [arXiv 2511.08544](https://arxiv.org/abs/2511.08544)
- VICReg is a degenerate case of SIGReg, with a mean/std test on many slices — [arXiv 2511.08544](https://arxiv.org/abs/2511.08544)
- "When Does LeJEPA Learn a World Model?" (May 2026): alignment + Gaussian regularisation recovers the true latent variables up to a linear map if and only if those latents are Gaussian, within a class of stationary worlds with independent additive noise. It then follows that planning in latent space is optimal. It does **not** cover the action-conditioned transition, and goal-directed robot trajectories violate the assumptions — [arXiv 2605.26379](https://arxiv.org/abs/2605.26379)

**What is shown to fail**
- H-JEPA, Proposition 1: for *any* regulariser that looks only at the marginal distribution of z (VICReg, whitening, SIGReg), an encoder exists that copies the per-episode background, reaches zero prediction loss and zero regulariser loss, and uses the identity as predictor. Their remedy is an inverse-dynamics loss. With one fixed background the construction fails, so SIGReg suffices there — [arXiv 2610.06805, App. L](https://arxiv.org/abs/2610.06805)
- SADL (November 2026): regularising after a BatchNorm projector can hide collapse in the encoder before it. In LeWM/INTACT experiments, 50% of ten seeds collapsed; their added encoder constraint reduced this to 0% — [arXiv 2611.21596](https://arxiv.org/abs/2611.21596), [code, MIT](https://github.com/zju3dv/SADL)
- SLIM benchmark: a LeWM setup that solves PushT at 98% succeeds in 3 of 1200 trials when only small objects move. Adding an inverse-dynamics loss raises success from 0.003 to 0.35 — [arXiv 2610.03137](https://arxiv.org/abs/2610.03137)
- A closer Gaussian match or a higher effective rank does not consistently predict better control; keeping SIGReg during fine-tuning lowered success in all three runs — [arXiv 2612.39328, December 2026](https://arxiv.org/abs/2612.39328)

### Inferences
- "Not collapsed" and "useful for control" are two different properties. A good lab: train a tiny JEPA on a moving dot with a fixed random background per episode; SIGReg stays satisfied while the dot position cannot be decoded; then add inverse dynamics.
- "Provable" in the LeJEPA title should be taught as "proven for the ideal objective under assumptions", next to SADL's 50% seed-collapse result for a practical implementation.

### Gaps
- No proof was found that EMA + stop-gradient prevents collapse for deep nonlinear networks.
- SADL's collapse rate has not been reproduced by another group as far as found.

## 4. How is an action-conditioned latent world model used for planning?

### Takeaway
Encode the current image and a goal image, roll candidate action sequences through the predictor, score by latent distance to the goal, refine with CEM or MPPI, execute the first action(s), and replan. Published planning time ranges from milliseconds (search-free) through about 1 s (single-vector latents) to 16–53 s (patch latents).

### Cited Findings

**The objective**
- V-JEPA 2-AC goal energy: E(â_{1:T}; z_k, s_k, z_g) = ‖ P(â_{1:T}; s_k, z_k) − z_g ‖₁; a* = argmin E. Terminal state only — [arXiv 2506.09985](https://arxiv.org/abs/2506.09985)
- DINO-WM and LeWM: C = ‖ẑ_H − z_g‖²₂ — [arXiv 2411.04983](https://arxiv.org/abs/2411.04983), [arXiv 2603.19312](https://arxiv.org/abs/2603.19312)

**CEM as published (LeWM Algorithm 2)** — [arXiv 2603.19312](https://arxiv.org/abs/2603.19312)
1. μ = 0, Σ = I. 2. Sample N sequences from N(μ, Σ). 3. Roll out and compute cost. 4. Keep the K best (elites). 5. μ, Σ ← mean, variance of elites. 6. Repeat; return μ.
- The authors warn: no global-optimum guarantee for non-convex costs, and poor scaling with action dimension.

**MPPI variant**
- TD-MPC2 updates μ, σ by a return-weighted average, mixes in samples from a learned policy, warm-starts from the previous solution shifted by one step, and adds a learned terminal value beyond the horizon — [arXiv 2310.16828](https://arxiv.org/abs/2310.16828). PLDM uses MPPI with latent goal distance; one published configuration has 500 samples, noise σ = 5, λ = 0.005 — [arXiv 2502.14819](https://arxiv.org/abs/2502.14819)

**Published settings**

| System | Samples × iterations | Elites | Horizon (model steps) | Executed before replan | Time and hardware | Source |
|---|---|---|---|---|---|---|
| V-JEPA 2-AC | 800 × 10 | top-k | 1 | 1 | 16 s per action, RTX 4090 | [2506.09985](https://arxiv.org/abs/2506.09985) |
| Cosmos (7B latent diffusion, fine-tuned on DROID), same task | 80 × 10 | top-k | 1 | 1 | 4 min per action, RTX 4090 | [2506.09985](https://arxiv.org/abs/2506.09985) |
| V-JEPA 2 / 2.1 predictor | 800 × 10 | – | 1 | – | 3 s, A100 | [2603.14482](https://arxiv.org/abs/2603.14482) |
| V-JEPA 2.1, longer horizon | 300 × 15 | – | 8 | – | 14 s, A100 | [2603.14482](https://arxiv.org/abs/2603.14482) |
| DINO-WM timing test | 100 × 10 | – | – | – | 53 s, A6000 | [2411.04983](https://arxiv.org/abs/2411.04983) |
| LeWM | 300 × 30 (PushT) or × 10 | 30 | 5 (= 25 env steps) | all 5 | under 1 s; up to 48× faster than DINO-WM | [2603.19312](https://arxiv.org/abs/2603.19312) |
| JEPA-WMs, DROID | 300 × 15 | 10 | 3 | 3 | – | [2512.24497](https://arxiv.org/abs/2512.24497) |
| RoboJEPA, Franka | 4096 × 15 cold / 10 warm | 20 | 5 | 2 | "several seconds" even for 8B, on multiple GPUs; not real time | [2610.10515](https://arxiv.org/abs/2610.10515) |
| TD-MPC2 (MPPI) | 512 (24 from policy) × 6 | 64 | 3 | 1 | – | [2310.16828](https://arxiv.org/abs/2310.16828) |
| INTACT direct | 0 | – | – | – | 3.9–4.8 ms (their pure CEM: 1,650 ms for 300 × 30) | [2607.26056](https://arxiv.org/abs/2607.26056) |

- V-JEPA 2-AC limits each sampled action to an L1 ball of radius 0.075 (max about 13 cm), because larger actions are out of distribution. Reaching ended within 4 cm of the goal — [arXiv 2506.09985](https://arxiv.org/abs/2506.09985)

**Which optimiser?**
- CEM with L2 cost was best overall. Gradient methods (Adam, GD) win on smooth Meta-World costs, but get stuck in local minima on 2-D navigation and do worse on DROID — [arXiv 2512.24497](https://arxiv.org/abs/2512.24497)
- DINO-WM: open-loop CEM vs gradient descent vs MPC with CEM on PushT: 0.86 / 0.28 / 0.90; on PointMaze 0.80 / 0.22 / 0.98 — [arXiv 2411.04983](https://arxiv.org/abs/2411.04983)
- Long gradient search exploits model errors: predicted cost keeps falling after real execution stops improving. Using the frozen model to *rank* learned proposals works better — [CriticJEPA, arXiv 2611.32357](https://arxiv.org/abs/2611.32357)

### Inferences
- Planning time is roughly samples × iterations × horizon × cost of one predictor pass. LeWM's speed comes mainly from one token per frame instead of ~200 patches, not from a better planner.
- V-JEPA 2-AC's published real-robot result uses horizon 1: greedy one-step visual servoing toward sub-goal images. Call it "planning" with that caveat.
- MPC reuses the students' existing knowledge of optimal control: replace the dynamics f(x,u) with the predictor and the quadratic cost with latent distance.

### Gaps
- Planning times were measured on different hardware and with different settings; no common benchmark was found.
- The exact MPPI weight formula was not extracted from a source here; take it from Williams et al. for the lesson.

## 5. How does JEPA compare with other world models and with VLAs, and are there hybrids?

### Takeaway
The families differ in what supervises the latent (pixels, reward, or latent prediction) and in when the model is used (training in imagination, search at test time, or as an auxiliary loss). By the end of 2026 the most active meeting point is hybrid: JEPA features or targets inside a VLA-like policy, usually with the future prediction dropped at inference.

### Cited Findings

**Other world models**

| Family | Latent shaped by | Use | Evidence |
|---|---|---|---|
| DreamerV3 | reconstruction + reward + continuation; loss β_pred L_pred + β_dyn L_dyn + β_rep L_rep, weights 1, 1, 0.1, KL clipped at 1 nat ("free bits") | actor-critic trained in imagination, horizon 16 | first to collect Minecraft diamonds from scratch without human data ([2301.04104](https://arxiv.org/abs/2301.04104)), MIT code |
| Dreamer 4 (Sept 2025) | video tokeniser + "shortcut forcing" objective | RL inside the model, real time on one GPU | Minecraft diamonds from offline data only ([2509.24527](https://arxiv.org/abs/2509.24527)) |
| TD-MPC2 | ‖z' − sg(h(s'))‖² + reward + value cross-entropy, no decoder; SimNorm latents | MPPI at test time | 104 online RL tasks with one hyperparameter set; 317M model on 80 tasks ([2310.16828](https://arxiv.org/abs/2310.16828)), MIT code |
| Cosmos (Jan 2025) | video diffusion / autoregressive, ~20M h raw video | data generation, policy evaluation, possible MPC | authors list missing object permanence, inaccurate contact dynamics, poor instruction following ([2501.03575](https://arxiv.org/abs/2501.03575)) |
| Cosmos 3 (June 2026) | one model for language, image, video, audio, action | world simulator and world-action policy | open weights under OpenMDW-1.1; authors report top RoboArena policy rank at time of writing ([2606.02800](https://arxiv.org/abs/2606.02800)); 4B Edge policy at 15 Hz on Jetson Thor ([NVIDIA blog, Aug 2026](https://developer.nvidia.com/blog/beyond-vlas-how-world-action-models-reshape-robot-manipulation/)) |
| Genie 3 (Aug 2025), Genie 4 (Oct 2026) | generative interactive video | agent training and testing | Genie 3: a few minutes of continuous interaction ([DeepMind](https://deepmind.google/blog/genie-3-a-new-frontier-for-world-models/)). Genie 4: limited preview, drift, approximate physics ([TechTarget, secondary](https://www.techtarget.com/news/google-genie-4-brings-world-model-closer-to-robot-and-ai-testing/873464/)) |

- TD-MPC2's authors themselves call the first loss term "joint-embedding prediction" — [arXiv 2310.16828](https://arxiv.org/abs/2310.16828)
- Probe study over many encoders: action-relevant structure comes mainly from temporal video pretraining, not from pixel fidelity. V-JEPA vs VideoMAE suggests latent prediction adds a *smaller* extra benefit — [arXiv 2606.07687](https://arxiv.org/abs/2606.07687)

**Against VLAs**
- V-JEPA 2-AC against Octo: table in 2.7 (author claim, 10 trials per cell, 2025).
- RoboJEPA against VLA references on a real Franka, success rate (grasp / lift / pick-and-place): RoboJEPA-8B 67 / 50 / 27; π0-FAST 22 / 12 / 40; π0.5 5 / 0 / 53. The authors say these are contextual references, not directly comparable: VLAs got text, RoboJEPA a goal image, and training data differ. No one-number winner — [arXiv 2610.10515, Table 12](https://arxiv.org/abs/2610.10515)

**Hybrids of VLA and JEPA**
- **VLA-JEPA** (February 2026, listed as ECCV 2026 in its repository): Qwen3-VL emits latent-action tokens; a world-model predictor uses them to predict future *frozen V-JEPA 2* features; a flow-matching head outputs actions. Future frames are only targets, never inputs. L = L_FM + β L_WM, L_FM = E‖v_θ(a_t, t | z_a) − (a_{0:H} − ε)‖². Pretraining: 220K human videos (SSv2) + 76K DROID trajectories. LIBERO 97.2 (OpenVLA-OFT 97.1), LIBERO-Plus 78.1 vs 69.6. Real-world: ahead of π0 and π0.5 in distribution and on new layouts, second on new tasks. Human video did *not* help on SimplerEnv Google Robot (78.4 without vs 65.2 with) but did on LIBERO-Plus (62.9 → 78.1) — [arXiv 2602.10098](https://arxiv.org/abs/2602.10098), [code, Apache 2.0](https://github.com/ginwind/VLA-JEPA), [LeRobot port](https://huggingface.co/docs/lerobot/vla_jepa)
- **JEPA-VLA** (February 2026): adds V-JEPA video embeddings as policy input — [arXiv 2602.11832](https://arxiv.org/abs/2602.11832)
- **JEPA-WAM** (August 2026): shared predictor for latent transitions and actions; LIBERO-Plus 79.2 without robot pretraining; added to π0.5 it moves 84.5 → 86.3 — [arXiv 2608.09381](https://arxiv.org/abs/2608.09381). A different paper uses the same name — [arXiv 2609.20277](https://arxiv.org/abs/2609.20277)
- **Juno** (October 2026): one action-conditioned JEPA as backbone, teacher and adaptable dynamics model; SimplerEnv 60.9 → 68.5, 72.7 with test-time adaptation — [arXiv 2610.09940](https://arxiv.org/abs/2610.09940)
- **La-JEPA** (November 2026): compact policy trained from scratch in V-JEPA 2.1 feature space; predicts future features only during training — [arXiv 2611.08156](https://arxiv.org/abs/2611.08156)
- **Frozen π0.5 + JEPA features** (December 2026): about four times the baseline success on skill *compositions* in RoboCasa365; gains on single skills did not predict this — [arXiv 2612.33834](https://arxiv.org/abs/2612.33834)
- **JAM, "Just Action Models"** (October 2026): the VLA-vs-world-action debate mixes three separate choices: backbone initialisation, the loss on future observations, and whether that machinery stays at inference. A discarded foresight head matched or beat video-generation counterparts, e.g. LIBERO-Plus 55.3 → 64.5 against FastWAM — [arXiv 2610.37219](https://arxiv.org/abs/2610.37219)
- Survey for definitions of world-action models (Cascaded vs Joint) — [arXiv 2605.12090](https://arxiv.org/abs/2605.12090); surveys on robot world models that place V-JEPA 2 and VLA-JEPA — [arXiv 2605.00080](https://arxiv.org/abs/2605.00080), [arXiv 2606.00113](https://arxiv.org/abs/2606.00113)

### Inferences
- Two uses of JEPA should be kept apart in a course: (1) *world model + search* (goal image, slow, no demonstrations of the task needed) and (2) *representation or auxiliary loss inside a policy* (language, fast, needs demonstrations). Most 2026 benchmark gains belong to (2).
- TD-MPC2 is a good bridge from RL: it is close to a JEPA whose collapse is held off by stop-gradient plus reward and value losses.

### Gaps
- No independent, same-protocol real-robot comparison of a JEPA planner, a VLA and a video world-action model was found.
- The RoboArena ranking of Cosmos 3 was not checked against the live leaderboard.

## 6. What are the main criticisms and open problems?

### Takeaway
The weak points are planning range, action sensitivity, goal specification and evidence quality. Several 2026 studies show that low prediction error or a healthy latent distribution does not ensure good control.

### Cited Findings
- **Short plannable range.** With 5-step rollouts, actions are ranked reliably only for targets 5–10 control steps away, while task goals are 16–53 steps away. An 81× larger predictor or longer-rollout training did not extend this. Even with a perfect simulator as the model, success falls from 92% to 41% when the target moves from 5 to 20 steps. The study tested frozen backbones including V-JEPA 2 and 2.1 — [The Planning Limits of Latent World Models, arXiv 2609.39235](https://arxiv.org/abs/2609.39235)
- **Latent distance is a poor long-range cost, and imitation can win.** In LeWM's standard protocol, start and goal lie on one training trajectory, and a goal-conditioned imitation policy can beat the planner by a wide margin. With goals from other trajectories both mostly fail on PushT. Causes named: L2 distance saturates, and the predictor is optimistic about plans the search selects — [arXiv 2612.22322, December 2026](https://arxiv.org/abs/2612.22322)
- **Misjudged actions.** In LeWM, the Cube action encoder nearly ignores differences that move the object, and single-frame input hides velocity in Reacher — [arXiv 2612.32755, December 2026](https://arxiv.org/abs/2612.32755)
- **Distribution shift.** Recolouring the agent damages the encoder's plan ranking (Spearman 0.45 → 0.27); a larger, slower agent damages the predictor (−0.09 on predicted latents) (one LeWM-style model, one task) — [arXiv 2612.07580](https://arxiv.org/abs/2612.07580). When current and goal image differ in camera or background, original LeWM success is 1.2% — [MV-JEPA, arXiv 2612.39254](https://arxiv.org/abs/2612.39254)
- **Deterministic predictor.** MSE learns the conditional mean of possibly multi-modal futures; a stochastic latent or latent diffusion would be needed for real uncertainty — [arXiv 2512.24497](https://arxiv.org/abs/2512.24497)
- **Limits the authors state for V-JEPA 2-AC:** sensitive to camera position because the action axes must be inferred from the image; error accumulation; search space growing exponentially with horizon; image goals instead of language — [arXiv 2506.09985](https://arxiv.org/abs/2506.09985)
- **Limits stated for LeWM:** short horizons, need for offline data with good coverage, SIGReg weak on low-diversity data, need for action labels — [arXiv 2603.19312](https://arxiv.org/abs/2603.19312)
- **Scaling is mixed.** RoboJEPA reports predictable improvement with compute, but with short-rollout training smaller models often beat larger ones on longer-horizon tasks, and object pushing needed over 10²² FLOPs. On real pick-and-place, 8B (27%) was below 2B (31%) — [arXiv 2610.10515](https://arxiv.org/abs/2610.10515)
- **Identifiability with actions.** Recovering causal states requires enough action-induced variation in the dynamics — [A-JEPA, arXiv 2609.31161](https://arxiv.org/abs/2609.31161)
- **Broader critique.** A 2025 essay proposes an alternative, Generative Latent Prediction: hierarchical, mixed continuous/discrete latents trained with a *generative* self-supervised objective — [Critique of World Models, arXiv 2507.05169](https://arxiv.org/abs/2507.05169) (abstract only)

### Inferences
- Four remedies recur across independent 2026 groups: inverse-dynamics loss, more varied action data, subgoals or hierarchy, and learned proposals instead of blind search. These are more robust teaching content than any one model name.
- Evidence quality is a topic in itself: 10-trial robot tables, start/goal taken from training trajectories, a loss bug found after publication, and headline "+20%" that is +10 at equal planner settings. With 10 trials, 60% vs 80% is a difference of two episodes.

### Gaps
- Many December 2026 papers were read only as abstracts (2612.22322, 2612.32755, 2612.39254, 2612.39328, 2612.33834, 2609.39235, 2610.37219). They are recent preprints without independent confirmation; open the full text before building a lesson on them.
- No evidence was found of a JEPA planner in commercial robot deployment; absence was not searched for systematically.
