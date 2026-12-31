# Evaluation of VLA and JEPA robot policies, and exercises that run in a browser

Collected 27 December 2026. Labels used below:

- **Published**: stated by the linked source. Most robot success rates are self-reported by the authors of a model.
- **Own measurement**: computed for these notes with numpy, then re-run in Pyodide 314.0.8 (numpy 2.4.6) in desktop Chromium 156 on one Windows PC. The browser pane was hidden, so timings may be pessimistic. They are not published results.
- **Own estimate**: judgement, not measured.

Most papers were read through an extraction tool that summarises the page, and long pages were cut at 100,000 characters. The PolaRiS, CALVIN and evaluation-survey PDFs were read as text for the passages used. Recheck any number before printing it in a lesson.

## Which benchmarks are used, what does each measure, and which are saturated or criticised?

### Takeaway
LIBERO no longer separates strong models (many report 97-99%) and CALVIN is near its ceiling of 5. Perturbed variants (LIBERO-PRO, -Plus, -X, -CF), RoboCasa365, RoboLab-120 and real-robot comparison (RoboArena) still separate them. A teaching unit should show the same model at about 94-97% on LIBERO and far lower on a perturbed version.

### Cited Findings

**Overview**

| Benchmark | What it measures | State in 2026 |
|---|---|---|
| LIBERO | Simulated tabletop tasks; 130 tasks in 4 suites, designed for lifelong learning and knowledge transfer — [LIBERO](https://arxiv.org/abs/2306.03310) | Saturated; criticised for train/test overlap |
| LIBERO-PRO | LIBERO with changed objects, positions, instructions and environments — [LIBERO-PRO](https://arxiv.org/html/2510.03827v2) | Discriminating; many collapses |
| LIBERO-Plus | 10,030 perturbed tasks over 7 factors — [LIBERO-Plus](https://arxiv.org/html/2510.13626v3) | Discriminating |
| LIBERO-X | Five difficulty levels with joint perturbations and new training data — [LIBERO-X](https://arxiv.org/html/2602.06556v1) | Discriminating |
| LIBERO-CF, LangGap | Same scene, different instruction — [LIBERO-CF](https://arxiv.org/html/2602.17659), [LangGap](https://arxiv.org/html/2603.00592) | Discriminating for language |
| CALVIN | 34 tasks; 1,000 chains of 5 instructions; score is the average number completed in a row (0-5) — [CALVIN](https://arxiv.org/pdf/2112.03227) | Near ceiling |
| SimplerEnv (SIMPLER) | Simulated copies of real Google Robot and WidowX setups; built to predict real rankings — [SIMPLER](https://arxiv.org/html/2405.05941) | Some headroom; fixed cameras only |
| RoboCasa365 | 365 kitchen tasks (65 atomic, 300 composite), 2,500 pretraining kitchens — [RoboCasa365](https://arxiv.org/html/2603.04356) | Headroom |
| RoboLab-120 | 120 tabletop simulation tasks for DROID-style policies — [RoboLab leaderboard](https://research.nvidia.com/labs/srl/projects/robolab/leaderboard.html) | Headroom for plain VLAs |
| RoboArena | Double-blind pairwise comparisons on real DROID robots at several sites — [RoboArena](https://arxiv.org/html/2506.18123v2) | Active; relative ranking, not a fixed test |
| PolaRiS | Real scenes rebuilt with Gaussian splats, for evaluating DROID policies — [PolaRiS](https://arxiv.org/pdf/2512.16881) | High reported real correlation |
| DROID | A dataset and hardware setup, not a benchmark: 76k trajectories, 350 h, 564 scenes, 86 tasks — [DROID](https://arxiv.org/abs/2403.12945) | Basis of RoboArena, PolaRiS |

**Saturation**
- LIBERO averages: Xiaomi-Robotics-0 98.7%, EO-1 98.2%, OpenVLA-OFT 97.1%, pi0.5 96.9%, pi0 94.2%, OpenVLA 76.5% (collected by the Xiaomi authors) — [Xiaomi-Robotics-0](https://arxiv.org/html/2602.12684v1)
- CALVIN ABC→D: Xiaomi-Robotics-0 4.75, FLOWER 4.53, UniVLA 4.41, all out of 5 — [Xiaomi-Robotics-0](https://arxiv.org/html/2602.12684v1)
- The same paper gives SimplerEnv scores with more spread: Google Robot visual matching 85.5% (own model) against 71.4% (pi0) and 55.3% (SpatialVLA); WidowX 79.2%, 69.2% and 42.7% — [Xiaomi-Robotics-0](https://arxiv.org/html/2602.12684v1)
- A survey of 582 VLA papers (2023 to May 2026; **not peer-reviewed**) finds that LIBERO, SimplerEnv and CALVIN together account for over 70% of papers with simulation evaluation. It argues that a spread of about two points on LIBERO can come from seeds, checkpoints or implementation details — [Evaluation Bottleneck survey](https://www.preprints.org/manuscript/202606.0425/v1)

**Criticism of LIBERO**
- Evaluation tasks are the same as training tasks except for small changes in the initial object state, so scores overstate ability. OpenVLA and pi0 drop to zero once objects move more than 0.2 units; pi0.5 lasts to about 0.4 units — [LIBERO-PRO](https://arxiv.org/html/2510.03827v2)
- LIBERO-Plus drops in percentage points:

| Model | Original | Camera | Robot start | Language | Layout |
|---|---|---|---|---|---|
| pi0 | 94.2 | 78.4 | 87.6 | 33.2 | 23.8 |
| OpenVLA-OFT | 97.1 | 37.4 | 59.9 | 15.6 | 20.0 |
| UniVLA | 95.2 | 90.9 | 44.9 | 23.4 | 60.9 |

  Source for the table: [LIBERO-Plus](https://arxiv.org/html/2510.13626v3)
- LIBERO-X, level 1 to level 5: pi0.5 falls from 65.2% to 18.0%, GR00T 1.5 from 43.3% to 9.7%, pi0 from 29.4% to 5.1% — [LIBERO-X](https://arxiv.org/html/2602.06556v1)

**Benchmarks with headroom**
- RoboCasa365 multi-task training over 300 tasks: Diffusion Policy 6.1%, pi0 15.0%, pi0.5 16.9%, GR00T N1.5 20.0% — [RoboCasa365](https://arxiv.org/html/2603.04356)
- On the 50-task RoboCasa365 target split, Axiom-0 reports 62.32% (1,558 of 2,500 episodes) against an October 2026 leaderboard snapshot. The authors note that point estimates do not establish significance (seen in a search extract only) — [Axiom-0](https://arxiv.org/pdf/2610.14155)
- RoboLab-120: pi0.5 28.0% (336/1200), DreamZero 25.7%, pi0-FAST 15.5%, GR00T N1.6 7.2%, pi0 5.0%. Agent-style systems built on language models lead with 89.2% (1070/1200). Entries use 5 to 30 episodes per task — [RoboLab leaderboard](https://research.nvidia.com/labs/srl/projects/robolab/leaderboard.html)
- RoboArena's paper covers 612 pairwise comparisons of 7 policies at 7 institutions, ranked with a Bradley-Terry model — [RoboArena](https://arxiv.org/html/2506.18123v2)

### Inferences
- Report LIBERO in the course as a historical baseline and debugging tool, not as evidence of progress.
- "LIBERO score" is ambiguous. State the suites and episode count, because LIBERO has 130 tasks while papers often use smaller splits.
- LIBERO-X fine-tunes on its own data, so its level 1 values are not directly comparable with standard LIBERO scores.
- Leaderboards that mix agent systems with single policies compare different things.

### Gaps
- The live RoboArena ranking was not verified. A secondary wiki reports 24 policies on 1 November 2026, but the page could not be opened.
- Search results gave conflicting top scores for RoboCasa365 (about 57% to 62.6%). The official leaderboard was not checked.
- A community site lists a CALVIN score above 5, which is impossible under the standard metric. Do not use it.
- BEHAVIOR, RoboTwin, ManiSkill and other suites were not researched.

## How should success rates be reported?

### Takeaway
Report successes and trials, a Wilson or Clopper-Pearson interval, the initial conditions and the stopping rule. With 10-20 trials the interval is 35-50 points wide, and separating 80% from 90% needs about 200 trials per policy. If results are checked while trials are running, use a sequential test.

### Cited Findings

**Formulas**
- Wilson interval, with p̂ = k/n and z = 1.96 for 95%:
  `[ p̂ + z²/(2n) ± z·sqrt( p̂(1−p̂)/n + z²/(4n²) ) ] / (1 + z²/n)` — [Binomial intervals, Wikipedia](https://en.wikipedia.org/wiki/Binomial_proportion_confidence_interval)
- Clopper-Pearson interval, with Beta quantiles:
  `lower = BetaInv(α/2; k, n−k+1)`, `upper = BetaInv(1−α/2; k+1, n−k)`. For k = n the lower limit is `(α/2)^(1/n)` — [same source](https://en.wikipedia.org/wiki/Binomial_proportion_confidence_interval)
- The normal (Wald) interval shrinks to zero width near 0 or 1. Clopper-Pearson never covers less than the nominal level but is usually wider than needed — [same source](https://en.wikipedia.org/wiki/Binomial_proportion_confidence_interval)
- Bayesian version: uniform prior, so the posterior is Beta(k+1, n−k+1). For 15/18 against 11/17 the probability that the second policy is better is about 0.11 — [Robot Learning as an Empirical Science](https://arxiv.org/html/2409.09491)
- N-SCORE, a sequential test for bounded scores: `X₀ = 1`, `X_{n+1} = (1 + ξ(r₁,ₙ − r₀,ₙ))·X_n`. Reject "the new policy is not better" when `X_n ≥ 1/α`. It is valid at any stopping time — [Beyond Binary Success](https://arxiv.org/html/2603.13616v1)

**Sequential testing**
- STEP tests H₀: p₁ ≤ p₀ and decides after each trial pair to accept, reject or continue. The paper reports up to 32% fewer trials than earlier sequential methods. Repeatedly applying a fixed-size test, or adding trials after seeing results, breaks the error guarantee — [STEP](https://arxiv.org/html/2503.10966v4)
- STEP separated 56% from 92% on hardware in 19 trials. It estimates about 500 trials to separate 59% from 68% — [STEP](https://arxiv.org/html/2503.10966v4)
- Partial-credit scores reduce trials further: 598 trials against 1,280 for binary STEP in one simulation comparison — [Beyond Binary Success](https://arxiv.org/html/2603.13616v1)

**How many trials**
- The TRI study of large behaviour models used 50 real and 200 simulated rollouts per task, policy and condition, with Beta posteriors and a sequential test — [A Careful Examination of Large Behavior Models](https://arxiv.org/html/2507.05331)
- PhAIL states that a ±5 point Wilson interval needs about 380 rollouts — [PhAIL](https://arxiv.org/html/2605.29710)
- The evaluation survey (not peer-reviewed) recommends at least 50 trials per task for primary claims. It finds many real-robot studies use 10-20, and only 16.7% of papers report any uncertainty — [survey](https://www.preprints.org/manuscript/202606.0425/v1)

**Protocol**
- Interleave policies in one session (A/B), keep the evaluator blind to the policy, control and report initial conditions, define success beforehand, and record subgoals and failure modes. In one example, policy A fell from 13/20 to 0/8 after the lab was reorganised — [Robot Learning as an Empirical Science](https://arxiv.org/html/2409.09491)

**Checked numerical examples (own measurement, 95%)**

| Result | Wald | Wilson | Clopper-Pearson |
|---|---|---|---|
| 8/10 | 0.552-1.048 | 0.490-0.943 | 0.444-0.975 |
| 10/10 | 1.000-1.000 | 0.722-1.000 | 0.692-1.000 |
| 16/20 | 0.625-0.975 | 0.584-0.919 | 0.563-0.943 |
| 18/20 | 0.769-1.031 | 0.699-0.972 | 0.683-0.988 |
| 40/50 | 0.689-0.911 | 0.670-0.888 | 0.663-0.900 |
| 45/50 | 0.817-0.983 | 0.786-0.957 | 0.782-0.967 |
| 63/70 | 0.830-0.970 | 0.808-0.951 | 0.805-0.959 |
| 160/200 | 0.745-0.855 | 0.739-0.850 | 0.738-0.853 |
| 1558/2500 | 0.604-0.642 | 0.604-0.642 | 0.604-0.642 |

- The 63/70 row matches the Clopper-Pearson interval of 80.5% to 95.9% in an NVIDIA post (seen in a search extract) — [NVIDIA](https://developer.nvidia.com/blog/?p=119801)
- Real coverage of nominal 95% intervals, computed exactly from the binomial distribution (own measurement):

| n, true p | Wald | Wilson | Clopper-Pearson |
|---|---|---|---|
| 10, 0.9 | 0.650 | 0.930 | 0.987 |
| 20, 0.9 | 0.876 | 0.957 | 0.989 |
| 20, 0.95 | 0.639 | 0.925 | 0.984 |
| 50, 0.9 | 0.879 | 0.970 | 0.970 |

- Trials per policy for a two-sided 5% test with 80% power, normal approximation (own measurement): 50% vs 80%: 39; 50% vs 60%: 388; 70% vs 80%: 294; 80% vs 90%: 199; 90% vs 95%: 435.
- Wilson half-width at p = 0.5 (own measurement): ±10 points at n = 93, ±5 points at n = 381. The second agrees with PhAIL.
- All successes, one-sided 95% lower bound `0.05^(1/n)` (own measurement): 0.741 for 10/10, 0.861 for 20/20, 0.942 for 50/50.
- P(second better) by posterior sampling (own measurement): 15/18 vs 11/17 gives 0.112, which agrees with the published 0.11; 16/20 vs 12/20 gives 0.089; 13/20 vs 14/20 gives 0.628.
- Peeking with two equal policies at p = 0.5, up to 100 trials each, two-sided z-test at 5%, 20,000 simulations (own measurement): false alarms 5.6% when tested once at the end, 19.2% when checked every 10 trials, 28.8% when checked after every trial from the tenth.
- The betting test above, one-sided at 5%, checked after every trial up to 100 (own measurement): false alarms 3.0% with ξ = 0.4 and 0.4% with ξ = 0.2. For 50% vs 80%, the median stopping point is 33 and 57 trial pairs.

### Inferences
- Wilson is a sensible default for display. Use Clopper-Pearson when guaranteed coverage matters. Wilson can fall slightly below 95% (0.925 above).
- LIBERO with 10 tasks × 50 episodes gives 500 trials per suite, so a one-point gap near 98% is within noise unless trials are paired or much larger.
- Pooling tasks into one interval treats them as equal coins. Show per-task results or resample whole tasks.
- Overlap of two intervals is not itself a test of difference. Compare the two policies directly.

### Gaps
- STEP needs optimised decision regions, so it is not a small numpy exercise. The betting test is.
- No published false-alarm rate for peeking in robotics was found. The figures above are simulated.

## What do independent evaluations say about robustness, language grounding and simulation-to-real correlation?

### Takeaway
Controlled studies find large drops under shifts in camera, position and robot start, and find that models often follow the scene instead of the instruction. Simulation can rank policies well when matched to the real setup, but LIBERO scores predict real performance poorly.

### Cited Findings

**Robustness and real-robot studies**
- A real-robot comparison with 50 trials per task and setting, averaged over four tasks. It was run on one robot type (ALOHA) — [Experiences from Benchmarking VLAs](https://arxiv.org/html/2511.11298v1)

| Model | In distribution | New positions | New objects and positions |
|---|---|---|---|
| pi0 | 72.3% | 66.8% | 58.5% |
| ACT | 48.3% | 17.8% | 5.5% |
| OpenVLA-OFT | 13.0% | 6.5% | 6.0% |

- PhAIL fine-tuned four policies on the same 449 demonstrations and ran about 995 episodes, including 396 human references. pi0.5 (13.8% of human throughput) and GR00T N1.6 (13.3%) could not be separated (p = 0.54). ACT reached 10.5% and SmolVLA 6.4%. The best policy was about 7 times slower than a human — [PhAIL](https://arxiv.org/html/2605.29710)
- TRI found that fine-tuned large behaviour models beat single-task policies on 3 of 16 seen simulation tasks under nominal conditions, but on 10 of 16 under distribution shift. Pretrained models without fine-tuning were often no better than single-task baselines — [TRI](https://arxiv.org/html/2507.05331)
- V-JEPA 2-AC, evaluated by its own authors with 10 trials per task: reach 100%, grasp cup 65%, grasp box 25%, pick-and-place cup 80%, box 65%. It is sensitive to camera position because it must infer the action axes from one uncalibrated camera — [V-JEPA 2](https://arxiv.org/html/2506.09985)

**Language grounding**
- With a blank instruction, OpenVLA-OFT's result on the LIBERO object suite hardly changed. The authors conclude it acts mostly as a vision-action model — [LIBERO-Plus](https://arxiv.org/html/2510.13626v3)
- LangGap keeps the scene and changes the instruction. pi0.5 scores 93.8% (750/800) on original tasks, 21.4% (253/1,180) on extended ones and 0 of 260 when the target changes — [LangGap](https://arxiv.org/html/2603.00592)
- LIBERO-CF: pi0.5 completes the instructed task 13.2% of the time and the task it was trained on in that scene 60.9%. For OpenVLA-OFT the figures are 0.4% and 78.6%. Guidance against a policy without language raises pi0.5 to 21.7% — [LIBERO-CF](https://arxiv.org/html/2602.17659)

**Simulation against reality**
- Two metrics are common: Pearson r between simulated and real scores, and mean maximum rank violation (MMRV). For each policy, MMRV takes the largest real gap to any policy that the simulator ranks in the wrong order, then averages over policies; 0 is best — [SIMPLER](https://arxiv.org/html/2405.05941)
- SIMPLER with visual matching: r = 0.924, MMRV = 0.056. Validation action error as a predictor: r = 0.308, MMRV = 0.375 — [SIMPLER](https://arxiv.org/html/2405.05941)
- PolaRiS: average r = 0.9 over 6 paired environments (worst 0.81), and 0.98 against RoboArena scores. It needs policy co-training on a small amount of simulation data; without it, correlation was too low to rank policies — [PolaRiS](https://arxiv.org/pdf/2512.16881)
- In the same study nearly all policies scored 90-95% on LIBERO while covering the full range from poor to good in the real world — [PolaRiS](https://arxiv.org/pdf/2512.16881)
- PolaRiS says SIMPLER-type methods do not support wrist cameras, and that today's open video models are not reliable enough for diverse evaluation (MMRV 0.22) — [PolaRiS](https://arxiv.org/pdf/2512.16881)
- A conventional fixed evaluation correlated less well with an exhaustive real ranking (r = 0.692) than RoboArena (r = 0.838) under simulated distribution shift — [RoboArena](https://arxiv.org/html/2506.18123v2)

### Inferences
- Open problems suited to a final module: cheap evaluation that predicts reality, language that changes behaviour, statistics with few trials, and metrics beyond success (time, contact safety, partial progress).
- Low action error on held-out data does not imply success. This links to the covariate-shift exercise below.
- High correlations rest on few policies and mostly rigid objects. They support ranking, not absolute prediction.
- LIBERO-PRO, -Plus, -CF and LangGap reuse LIBERO scenes, so they are related evidence, not independent replications.

### Gaps
- No independent, statistically strong real-robot comparison of JEPA planners with VLAs was found.
- PhAIL uses one robot and four objects, so its ranking may not transfer.

## Which toy problems teach each idea faithfully?

### Takeaway
All eight ideas fit in numpy, and every exercise below was run in Pyodide 314.0.8. At their first settings, 2D flow matching (18.8 s), the five-way collapse comparison (12.1 s) and DAgger over three seeds (10.4 s) passed the 10-second limit. Smaller settings or one case per run fix all three.

### Cited Findings

**Published basis and expected results**

| Idea | Published reference | What it states |
|---|---|---|
| Covariate shift | [DAgger](https://ar5iv.labs.arxiv.org/html/1011.0686) | Behaviour cloning cost is bounded by J(π*) + T²ε; DAgger by J(π*) + uTε + O(1) |
| Action chunking | [ACT](https://arxiv.org/html/2304.13705) | Mean success rises from about 1% (k = 1) to 44% (k = 100), then falls slightly; ensembling weights are exp(−m·i), with i = 0 the oldest |
| Chunking theory | [Zhang et al.](https://arxiv.org/html/2507.09061) | Long enough open-loop chunks avoid exponential error if the open-loop system is stable; replanning every step does not; unstable systems need other fixes |
| Flow matching | [Meta standalone notebook](https://facebookresearch.github.io/flow_matching/notebooks/standalone_flow_matching.html) (PyTorch, two moons) | x_t = (1−t)x₀ + t·x₁, target x₁ − x₀; 4 linear layers of 64, batch 256, 10,000 steps, 8 midpoint steps |
| Binning | [OpenVLA](https://arxiv.org/html/2406.09246) | 256 bins per dimension between the 1st and 99th percentile |
| DCT tokens | [FAST](https://arxiv.org/html/2501.09747) | Scale 10, round, flatten, BPE vocabulary 1,024. Toy case: a spline through 4 random points sampled at 25-800 steps; error grows with rate for binning and stays low for DCT. One-second chunks: 700 to 53 tokens at 50 Hz, 35 to 20 at 5 Hz |
| Collapse | [VICReg](https://arxiv.org/html/2105.04906) | Weights 25, 25, 1; γ = 1; ε = 0.0001. Collapse without the variance term |
| EMA targets | [Tian et al.](https://arxiv.org/html/2102.06810) | In a linear BYOL model, weights go to zero without stop-gradient or without the predictor |
| Latent planning | [LeWorldModel](https://arxiv.org/html/2603.19312) | CEM with 300 samples, 30 elites, 10-30 iterations, horizon 5 |
| Latent planning | [V-JEPA 2](https://arxiv.org/html/2506.09985) | CEM with 800 samples, 10 iterations, horizon 1, L1 distance to the goal embedding, 16 s per action |
| JEPA ablation | [EB-JEPA](https://arxiv.org/html/2602.03604) (PyTorch library) | Two Rooms planning 97%; 47% without variance, 46% without covariance, 1% without the inverse-dynamics term |

**Variance and covariance terms for the exercise** — [VICReg](https://arxiv.org/html/2105.04906)
- `v(Z) = mean_j max(0, γ − sqrt(Var(z_j) + ε))`
- `c(Z) = (1/d) Σ_{i≠j} C(Z)_ij²`
- `s(Z,Z') = mean ‖z − z'‖²`
- total `= λs + μ[v(Z)+v(Z')] + ν[c(Z)+c(Z')]`

**Exercises with checked results (all own measurement)**

1. **Error growth on a cliff.** At each step the policy errs with probability ε. After the first error, every remaining step costs 1.
   - Exact expected cost: `T − (1−ε)(1−(1−ε)^T)/ε`.
   - For ε = 0.01: T = 25, 50, 100, 200, 400 gives 3.00, 10.90, 37.24, 114.26, 302.78. The recoverable case costs Tε = 0.25, 0.5, 1, 2, 4.
   - Doubling T from 25 to 50 multiplies the cost by 3.6 (near-quadratic). It becomes linear once Tε is large. The bound T²ε is loose. Time: 0.01 s.
2. **BC against DAgger.** Plant `x ← x + 0.05(1.5x + u) + noise` in 2D, expert `u = −4x`, learner = ridge regression on a 13×13 Gaussian grid.
   - Expert data has little noise (0.02); test noise is 0.12.
   - Training error is about 0.001 in all 3 seeds, yet 69-85% of rollouts diverge. The expert never diverges.
   - One DAgger round (5 trajectories) reduces failure to 0-7%; five rounds to 0-2.3%.
   - BC with the same total amount of data still fails 37-43%.
   - Time: 10.4 s for 3 seeds, so use one seed (about 3.5 s) or fewer than 300 test rollouts.
3. **Action chunking.** Plant `x ← 0.95x + u`, expert `u = −0.25x`. The learned gain has the wrong sign (−0.10). A chunk plays the actions planned along the expert path without feedback.
   - |x| after 100 steps from x = 1: chunk 1: 132; 2: 26.2; 5: 1.38; 10: 0.15; 20: 0.03.
   - Counter-example with an unstable plant (1.1x) and gain error 0.02: chunk 1 gives 9·10⁻⁷ and chunk 20 gives 0.06, so chunking is worse there.
   - Time: under 0.01 s.
4. **1D flow matching in closed form.** Data: equal mix of N(−2, 0.3²) and N(2, 0.3²); source N(0,1).
   - With v = (1−t)² + t²s², the velocity for one component is `μ + (ts² − (1−t))/v · (x − tμ)`. Average it over components with posterior weights.
   - One Euler step sends every sample to the mean, 0 (std 0.000). Std for 2, 4, 8, 16, 64 steps: 1.511, 1.825, 1.919, 1.970, 2.010. Exact: 2.022.
   - The step from 1 to many shows why regression to the mean fails with two valid actions.
   - Check: a single Gaussian must give `x₁ = μ + s·x₀`. The largest error is 0.207, 0.022, 0.0022 for 10, 100, 1,000 steps (first-order).
   - Time: 8.9 s with 20,000 samples, mostly from the 2,000-step reference. Use 2,000 samples.
5. **2D flow matching with a small network.** Two moons, tanh network with 2 hidden layers and hand-written Adam.
   - 1,000 steps, width 32, batch 128: 2.6 s. 1,500 steps, width 48: 4.4 s. 2,000 steps, width 64: 8.2 s. 3,000 steps, width 64, batch 256: 18.8 s (too slow).
   - Energy distance to data for the 4.4 s setting: 1 step 0.63, 2 steps 0.16, 5 steps 0.029, 10 steps 0.015, 50 steps 0.004. Two data samples differ by about 0.002-0.011.
   - The loss levels off near 2.9-3.0, not 0, because the target is random given x_t. State this to learners.
6. **Binning and DCT.** 256 bins on [−1, 1]: maximum error 1/256 = 0.0039, rms 0.00227 (theory: width/√12 = 0.00226).
   - Cubic through 4 random points, DCT scale 10, 200 curves. Average nonzero coefficients for 25, 50, 100, 200 samples: 9.6, 11.4, 13.7, 16.2. RMSE: 0.024, 0.019, 0.015, 0.012.
   - White noise keeps 93% of coefficients, so compression comes from smoothness. Time: 0.2 s.
   - This leaves out BPE and the learned model, so it shows compression, not FAST's learning result.
7. **Attention from scratch.** Checks: rows sum to 1; permuting the input permutes the output (error 3·10⁻¹⁶); with a causal mask, changing later tokens changes earlier outputs by exactly 0.
   - Variance of q·k equals d (4, 63, 1,050 for d = 4, 64, 1,024). Mean largest weight over 10 keys without scaling: 0.49, 0.87, 0.97. With 1/√d: 0.30-0.33. Time: 0.2 s.
8. **Collapse.** Linear encoder, 10 inputs to 4 outputs, two noisy views sharing 4 signal dimensions, 3,000 steps.

| Loss | Std per output | Effective rank (of 4) | Weight on shared signal |
|---|---|---|---|
| Invariance only | 0 | not meaningful | n/a |
| + variance | 0.95 | 1.00 (all outputs copy one feature) | 0.999 |
| + covariance, ν = 1 | 0.89-1.04 | 2.52 | 0.999 |
| + covariance, ν = 5 | 0.88-0.98 | 3.94 | 0.999 |
| Variance and covariance only | 1.10-1.16 | 3.96 | 0.327 (learns noise) |

   - Time: 12.1 s for all five, about 2.4 s each. ν = 25 with learning rate 0.005 diverged, so fix the settings in advance.
9. **EMA targets.** Half-life in steps is ln 0.5 / ln m: 69 for 0.99, 173 for 0.996, 693 for 0.999.
   - Linear BYOL, 8 inputs to 4 outputs, 4,000 steps, weight decay 0.01. Singular values of the encoder: all 0.000 without stop-gradient; 0.007-0.044 and shrinking with EMA but no predictor; 0.45-0.48 with stop-gradient and predictor.
   - Removing EMA (target = current weights) gives almost the same 0.45-0.48. EMA alone does not prevent collapse here. Time: 2.6 s.
10. **CEM against the exact answer.** 2D double integrator, 20 steps, 40 unknowns, quadratic cost, so least squares gives the optimum J* = 0.1453.
    - 300 samples, 30 elites. Cost of the mean after 1, 5, 10, 30 iterations (seed 0): 0.305, 0.211, 0.171, 0.146. The best of the same 9,000 samples drawn at random: 1.16. Time: 0.1 s.
11. **Capstone: plan in a latent space from pixels.** A dot drawn as a 16×16 image, 8-number PCA code, dynamics fitted by least squares on 4,000 random transitions, CEM (200 samples, 20 elites, 5 iterations, horizon 5) to a goal image.
    - Dynamics R² 0.856. Success (within 0.1) 18/20, Wilson 0.70-0.97. Random actions 0/20. Median final distance 0.023. Time: 2.0 s.
    - PCA is fixed here, so this shows latent planning, not JEPA representation learning. Combine with exercise 8 for the full idea.

**Other tutorials**
- 2D flow-matching notebooks — [TorchCFM](https://github.com/atong01/conditional-flow-matching); visual 1D/2D introduction — [Roelants](https://peterroelants.github.io/posts/flow_matching_intro)
- Minimal PyTorch JEPA reimplementations — [keon/jepa](https://github.com/keon/jepa/wiki); a bouncing-ball JEPA in Julia — [doktormike](https://doktormike.gitlab.io/posts/building-a-jepa-world-model-from-scratch/index.html). These were found by search and not opened.

### Inferences
- Exercises 1, 3, 4, 6, 7 and 10 have exact answers, so they suit automatic grading. Grade 2, 5, 8, 9 and 11 with fixed seeds and wide thresholds, for example "failure falls by at least half", not exact values.
- Two common claims need care: "EMA prevents collapse" (exercise 9 and Tian et al. point to stop-gradient plus predictor) and "chunking always helps" (exercise 3 and Zhang et al. show the condition).
- The collapse result in exercise 8 depends on step size and weights. ν = 5 is a toy setting, not the published ν = 1.
- Good labs in TypeScript (own estimate): chunk-length slider, Euler-step slider over the flow field, DCT coefficient editor, CEM sample cloud, and a confidence-interval simulator with a peeking switch.

### Gaps
- No published numpy notebook combining collapse, EMA and CEM was found. The exercises above are new designs based on the cited papers.
- Timings come from one desktop. Phones and older laptops were not tested; a target of 3 s on desktop leaves some margin (own estimate).

## What can current browsers run, and are there small VLA or JEPA models that run there?

### Takeaway
Pyodide gives numpy but no PyTorch, JAX or ONNX Runtime. ONNX Runtime Web and Transformers.js can run pretrained models separately in JavaScript. Tiny VLA demos and a 16M-parameter ACT policy already run in browsers; I-JEPA has ONNX weights but they are at least 358 MB. No browser version of V-JEPA 2, LeWorldModel or SmolVLA was found.

### Cited Findings

**Pyodide**
- The latest stable version is 314.0.8 (13 November 2026) with Python 3.14.2. Classic, non-module workers are no longer supported since 314.0.0 — [Pyodide changelog](https://pyodide.org/en/stable/project/changelog.html)
- Included: numpy 2.4.6, scipy 1.18.0, matplotlib 3.10.8, scikit-learn 1.8.0, sympy 1.14.0, statsmodels 0.14.6. Not listed: torch, jax, onnxruntime, tinygrad, autograd — [Pyodide packages](https://pyodide.org/en/stable/usage/packages-in-pyodide.html)
- Own measurement: loading Pyodide and numpy took 2.9 s. A 256×256 float64 matrix product took 0.03 s and a 1024×1024 one 2.6 s. The exercises ran 1.2 to 4.3 times slower than native numpy on the same PC.
- A different numpy build (Emscripten-forge, not shown to be Pyodide's) reports 15-31 times faster 1024×1024 products with OpenBLAS (secondary summary) — [Zeli summary](https://zeli.app/ja/story/49737326)

**Model runtimes**
- ONNX Runtime Web has wasm, webgpu, webgl and webnn back ends. Only wasm supports all operators — [ONNX Runtime Web](https://onnxruntime.ai/docs/tutorials/web/)
- Limits: about 2 GB per ArrayBuffer in Chrome, 2 GB per protobuf file, and 4 GB of WebAssembly memory — [Large models](https://onnxruntime.ai/docs/tutorials/web/large-models.html)
- Transformers.js is at 4.3.2 (28 October). The release list mentions small vision-language models such as SmolVLM and LFM3-VL, but no VLA, V-JEPA or robotics model — [Transformers.js releases](https://github.com/huggingface/transformers.js/releases)
- WebGPU as of November 2025: Chrome and Edge on Windows, macOS and ChromeOS from 113, and on Android 12+ with Qualcomm or ARM GPUs from 121; Firefox on Windows from 141 and on Apple-silicon Macs from 145; Safari 26. Linux was still in progress — [web.dev](https://web.dev/blog/webgpu-supported-major-browsers)

**Small models**

| Model | Size | Browser status |
|---|---|---|
| nano-vla-stack | 55,666 parameters; 32×32 image, 2-way instruction | Runs in browser. 94.0% stacking; 22.8% with the instruction flipped. CC-BY-4.0 — [model card](https://huggingface.co/physicalai-bmi/nano-vla-stack) |
| nano-vla-pixels | 186,099 parameters; three 48×48 frames | Offline replay on captured frames; the authors call live control impractical — [model card](https://huggingface.co/physicalai-bmi/nano-vla-pixels) |
| ACT on SO-101 arm | About 16M parameters, 33 MB in fp16 | Runs with ONNX Runtime Web and MuJoCo in WASM; about 0.4 s per pass. No success rate given — [forum post](https://discourse.threejs.org/t/a-real-robot-policy-neural-net-physics-running-100-in-the-browser-so-101-arm-three-js-r3f/92415) |
| I-JEPA ViT-H/14 | 358 MB (q4f16) to 2.5 GB | ONNX files made for Transformers.js — [files](https://huggingface.co/onnx-community/ijepa_vith14_1k/tree/main/onnx) |
| DINOv2 base (not a JEPA) | About 60 MB in q4 | ONNX files for Transformers.js — [files](https://huggingface.co/onnx-community/dinov2-base/tree/main/onnx) |
| LeWorldModel | About 15M parameters, MIT licence | PyTorch checkpoints; no ONNX or browser demo mentioned — [repository](https://github.com/lucas-maes/le-wm) |
| SmolVLA | 450M parameters — [launch post](https://huggingface.co/blog/smolvla) | ONNX export shown for Arm Linux CPUs, not browsers — [Arm guide](https://learn.arm.com/learning-paths/cross-platform/smolvla-onnx-conversion/) |

- mjswan (formerly muwanx) packages MuJoCo WASM, ONNX Runtime Web and three.js to run a trained policy as a static site (search extract only) — [muwanx](https://muwanx.readthedocs.io/)

### Inferences
- Use Pyodide for graded exercises and plain TypeScript for labs. Add ONNX Runtime Web only for one or two optional demos.
- nano-vla-stack is the best fit for a lesson: it is tiny, openly licensed and exposes the language question directly. Its instruction is reduced to a 2-way choice, so it is not a VLA built on a language model.
- LeWorldModel is the most promising JEPA demo. At 15M parameters, fp16 weights would be about 30 MB (own estimate). It needs an ONNX export that nobody was found to have published.
- I-JEPA at 358 MB is too large for a default lesson page. Precomputed embeddings stored as static files would work instead.

### Gaps
- None of the browser demos was run for these notes. Their results are the authors' claims.
- WebGPU status on Linux, Android and Intel Macs in December 2026 was not confirmed; the source is 13 months old.
- Exact memory limits for Pyodide on phones were not found.
