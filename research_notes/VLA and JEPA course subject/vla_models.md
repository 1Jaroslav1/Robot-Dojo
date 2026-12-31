# Vision-Language-Action (VLA) models: lineage, mathematics, training and state of the field (December 2026)

Reading guide. Research date: 27 December 2026. Labels used below:
- **[verbatim]**: equation or sentence checked directly against the LaTeX or text of the arXiv HTML page.
- **[page reading]**: taken from an automated reading of the cited page. The number should be right, but re-open the page before quoting it in a lesson.
- **[vendor]**: self-reported by the model's maker, with no independent replication found.
- **[secondary]**: press or aggregator, used only where the primary page was unreachable.

Nearly every success rate in a model's own paper is author-reported. Success rates from different papers use different robots, tasks and scoring, so they must not be ranked against each other.

## 1. What is the lineage from behaviour cloning to the 2026 models, and what are the specs of each key model?

### Takeaway
The line runs from small single-task imitation policies that fixed compounding error and multimodality (ACT, Diffusion Policy), to action-as-token transformers (RT-1, RT-2, OpenVLA), to a VLM backbone plus a small flow-matching action expert (pi0 and most models since). In 2026 the field moved to richer conditioning and memory (pi0.7), 100k-hour-class data (Xiaomi-Robotics-1, GR00T 2), joint video-action "world-action models", and an action-native base model (pi1, 16 December 2026).

### Cited Findings

**Master table.** "Rate" mixes two different things: model inference rate, and the rate at which commands are played out from a chunk. See section 3 on latency.

| Model (date) | Architecture | Params | Action representation | Data | Rate | Open? | Source |
|---|---|---|---|---|---|---|---|
| ACT / ALOHA (Apr 2023) | CVAE + transformer, from scratch per task | ~80M | Continuous joint targets, chunk k=100, L1 | 50 demos per real task (100 for Thread Velcro), ~10-20 min | 50 Hz control, ~0.01 s inference | see Gaps | [ACT](https://arxiv.org/html/2304.13705) |
| Diffusion Policy (Mar 2023) | ResNet-18 encoder + CNN or transformer denoiser | not found | DDPM over an action sequence, position control | Per-task demos | 10 Hz commands interpolated to 125 Hz; 0.1 s latency on RTX 3080 with 10 DDIM steps | Yes, code and data | [Diffusion Policy](https://arxiv.org/html/2303.04137) |
| RT-1 (Dec 2022) | FiLM EfficientNet-B3 + TokenLearner + decoder-only transformer | ~35M (16M tokeniser + 19M transformer) | 256 uniform bins, 11 dims (7 arm, 3 base, 1 mode) | ~130k demos, 744 tasks, 13 robots, 17 months | ~3 Hz | see Gaps | [RT-1](https://arxiv.org/html/2212.06817) |
| RT-2 (Jul 2023) | PaLI-X or PaLM-E fine-tuned to emit action tokens | 3B to 55B | 256 bins as a string of 8 integers | RT-1 data co-trained with web VQA | 55B: 1-3 Hz; 5B: ~5 Hz, multi-TPU cloud | see Gaps | [RT-2](https://arxiv.org/html/2307.15818) |
| Open X-Embodiment / RT-X (Oct 2023) | Dataset plus RT-1-X and RT-2-X | RT-2-X: 55B | Binned tokens | 1M+ trajectories, 22 embodiments, 21 institutions, 527 skills, 160,266 tasks | n/a | Dataset and a selection of RT-X checkpoints | [OXE paper](https://arxiv.org/html/2310.08864), [abstract](https://arxiv.org/abs/2310.08864) |
| Octo (May 2024) | Transformer from scratch, frozen T5-base text encoder, readout tokens, diffusion head | 27M (S), 93M (B) | DDPM head (3-layer MLP), 20 steps | ~800k trajectories, 25 OXE subsets | not reported on page | Yes: weights, pretraining and fine-tuning code | [Octo](https://arxiv.org/html/2405.12213) |
| OpenVLA (Jun 2024) | Prismatic-7B: SigLIP + DINOv2, MLP projector, Llama 2 7B | 7B | 7 dims x 256 bins, autoregressive, one step at a time | ~970k OXE trajectories | ~6 Hz on RTX 4090, 15 GB in bf16 | Yes | [OpenVLA](https://arxiv.org/html/2406.09246) |
| RDT-1B (Oct 2024) | Diffusion transformer (28 layers) with frozen SigLIP and T5-XXL encoders | 1.2B | Diffusion chunk in a 128-dim unified action space | Multi-robot | not checked | see Gaps | [RDT-1B](https://arxiv.org/html/2410.07864) |
| pi0 (Oct 2024) | PaliGemma 3B + ~300M action expert | 3.3B | Flow matching, H=50, 18 dims (padded), 10 Euler steps | ~10,000 h; 7 robot configurations, 68 tasks, plus OXE (~9.1% of the mix) | Up to 50 Hz control; 73 ms per chunk on RTX 4090 | Yes (openpi, Apache-2.0) | [pi0](https://arxiv.org/html/2410.24164), [openpi](https://github.com/Physical-Intelligence/openpi) |
| pi0-FAST (Jan 2025) | pi0 backbone, autoregressive | as the pi0 VLM (2B LM backbone) | FAST tokens (DCT + BPE) | as pi0 | ~750 ms per 1 s chunk on RTX 4090 | Yes (openpi) | [FAST](https://arxiv.org/html/2501.09747) |
| Helix (Feb 2025) | S2 VLM passes one latent vector to S1 transformer | S2 7B, S1 80M | Continuous, 35-DoF upper body | ~500 h teleoperation | S2 7-9 Hz, S1 200 Hz | No release mentioned **[vendor]** | [Figure](https://www.figure.ai/news/helix) |
| GR00T N1 (Mar 2025) | Eagle-2 VLM + DiT, cross-attention | 2.2B (1.34B in the VLM) | Flow matching, H=16, K=4 steps | Data pyramid: human video, simulation and generated video, real robot | S2 10 Hz, S1 120 Hz; 63.9 ms per 16-action chunk on L40 | Weights public (GR00T-N1-2B) | [GR00T N1](https://arxiv.org/html/2503.14734) |
| Gemini Robotics (Mar 2025) | Cloud VLA backbone + on-robot action decoder | Undisclosed | Action chunks; head not detailed | Thousands of hours of ALOHA 2 teleoperation over 12 months, plus web data | Backbone <160 ms, end-to-end ~250 ms, 50 Hz effective | Closed | [Gemini Robotics](https://arxiv.org/html/2503.20020) |
| pi0.5 (Apr 2025) | PaliGemma 2B + 300M expert with adaRMSNorm | not stated as a total | FAST in pretraining, flow matching in post-training, H=50, 10 steps | ~400 h mobile manipulation in ~100 homes, plus cross-embodiment, subtask and web data | 50 Hz targets | Yes (openpi; flow head only) | [pi0.5](https://arxiv.org/html/2504.16054) |
| SmolVLA (Jun 2025) | SmolVLM-2 (first 16 layers) + ~100M expert | 0.45B (also 0.24B and 2.25B) | Flow matching, chunk 50, 10 steps | 481 community datasets, ~22.9k episodes, 10.6M frames | Designed for 30 fps with async inference | Yes (LeRobot) | [SmolVLA](https://arxiv.org/html/2506.01844) |
| Gemini Robotics 1.5 (Oct 2025) | VLA with "thinking" + ER 1.5 orchestrator | Undisclosed | Not detailed | ALOHA, bi-arm Franka, Apollo | not reported | Closed | [GR 1.5](https://arxiv.org/html/2510.03342) |
| pi*0.6 / RECAP (Nov 2025) | Gemma 3 4B + 860M expert; separate 670M value model | ~4.9B (sum) | Flow + FAST, advantage-conditioned | Demos, autonomous rollouts, corrections | 50 Hz | No weights found | [pi*0.6](https://arxiv.org/html/2511.14759) |
| pi0.7 (Apr 2026) | Gemma 3 4B + video-history encoder + 860M expert | ~5B | Flow, H=50, 5 steps, execute 15 or 25 | Adds failures, old-model rollouts and egocentric human video, all labelled by metadata | 50 Hz (UR5e 20 Hz) | No weights found | [pi0.7](https://arxiv.org/html/2604.15483v1) |
| GR00T N1.7 (2026) | Cosmos-Reason2-2B (Qwen3-VL architecture) + 16-layer DiT | 3B | Flow, 40-step horizon, 132-dim state and action, relative end-effector deltas, 4 steps | Human, robot and simulated mix | ~40 Hz on RTX PRO 6000, ~28 Hz on Jetson AGX Thor (TensorRT) **[vendor]** | Code Apache-2.0; weights under NVIDIA Open Model License | [Repo](https://github.com/NVIDIA/Isaac-GR00T), [model card](https://huggingface.co/nvidia/GR00T-N1.7-3B) |
| MolmoAct2 (May 2026) | Molmo2-ER (4B VLM) + 36-layer flow expert, per-layer KV conditioning | not found in the part read | FAST tokens and flow, horizon up to 30 | 34.5k bimanual demos (720+ h), 38,059 SO-100/101 episodes, 74,604 DROID episodes | Data at 30, 15 or 10 Hz | Weights, training code and full data | [MolmoAct2](https://arxiv.org/html/2605.02881) |
| Xiaomi-Robotics-1 (Jul 2026) | Qwen3-VL + DiT, mixture of transformers, several sizes | Table 1 of the paper, not extracted | Flow matching, relative delta end-effector poses, unified masked action vector | 100k+ h handheld-gripper (UMI) pretraining, ~10k h cross-embodiment post-training | not extracted | "Code and model checkpoints will be released" | [abstract](https://arxiv.org/abs/2607.15330), [HTML](https://arxiv.org/html/2607.15330) |
| Gemini Robotics 2 (30 Jul 2026) | VLA + ER 2 agent + On-Device 2 | Undisclosed | Not disclosed | Not disclosed | Not disclosed | VLA: early-access partners only; ER 2 via Google AI Studio | [DeepMind](https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/) |
| GR00T 2 / N2 (previewed Mar 2026, page dated Nov 2026) | World-action model: one diffusion transformer denoises video and actions together | Lightning variant 2B; full size not given | Joint video-action denoising; Lightning plans 1.6 s chunks | 402,730 h human video, 10,184 h UMI, 23,500 h teleoperation | Lightning: replans ~1/s, 38 ms on RTX 5090, 124 ms on Jetson Thor; 50 Hz tracker, 1 kHz joint PD **[vendor]** | Not released as of the 22 Dec 2026 check | [NVIDIA GEAR](https://research.nvidia.com/labs/gear/gr00t-2/), [status check, secondary](https://physicalailab.io/en/nvidia-groot-n2-vs-n17/) |
| pi1 (16 Dec 2026) | Qwen3 8B language-only model + vision encoder trained from scratch + generation expert (actions and future video) + value expert | 8B backbone; total not found | Continuous, from the flow-matching generation expert | Internet data, egocentric human video, robot data, trained jointly | Not found | Closed; partner API beta | **[secondary]** [Unite.AI](https://www.unite.ai/pi-1-puts-robot-actions-at-the-center-of-foundation-model-training/), [Physical Fleet](https://physicalfleet.io/physical-ai-models/pi1) |

**What each step added, with headline results (author-reported)**
- ACT: chunking plus a CVAE. Averaged over four simulated settings without temporal ensembling, success goes from ~1% at k=1 to 44% at k=100. Removing the CVAE objective drops success on human data from 35.3% to 2%. — [ACT](https://arxiv.org/html/2304.13705) [page reading]
- Diffusion Policy: 46.9% average improvement over prior methods across 15 tasks from 4 benchmarks. — [Diffusion Policy](https://arxiv.org/html/2303.04137) [verbatim]
- RT-1: 97% on 700+ training instructions; 25%, 36% and 18% better than the next best baseline on new tasks, distractors and backgrounds. — [RT-1](https://arxiv.org/html/2212.06817) [verbatim]
- RT-2: about 2x RT-1 on unseen objects, backgrounds and environments, and more than 3x on emergent-capability tasks, over ~6,000 trials. — [RT-2](https://arxiv.org/html/2307.15818) [page reading]
- OpenVLA: 16.5 points higher absolute success than RT-2-X (55B) over 29 tasks with a much smaller model. — [OpenVLA](https://arxiv.org/html/2406.09246) [page reading]
- pi0.5: 97.6% of examples in the first training phase do not come from mobile manipulators doing household tasks, yet the model works in new homes on tasks of 10 to 15 minutes. — [pi0.5](https://arxiv.org/html/2504.16054v1) [verbatim]
- SmolVLA: 87.3% on LIBERO against 86.0% for pi0 in its own evaluation, and 78.3% on real SO-100 tasks against 61.7% for pi0 and 48.3% for ACT. — [SmolVLA](https://arxiv.org/html/2506.01844) [page reading]

**Openness for teaching**
- openpi offers `pi0_base`, `pi0_fast_base` and `pi05_base` under Apache-2.0. Memory needed: >8 GB for inference, >22.5 GB for LoRA, >70 GB for full fine-tuning. — [openpi](https://github.com/Physical-Intelligence/openpi)
- LeRobot is the broadest open toolkit. v0.6.0 (6 Jul) replaced GR00T N1.5 with N1.7; v0.7.0 (5 Nov) added training-time RTC and optional memory for pi0.5; v0.7.1 (10 Dec) added Praxis-1 and `nat_vla`. — [LeRobot releases](https://github.com/huggingface/lerobot/releases). The page shows no years; they are inferred as 2026.
- LeRobot v0.6.1 lists Pi0, Pi0-FAST, Pi0.5, GR00T N1.7, SmolVLA, X-VLA, WALL-X, EO-1, EVO1 and MolmoAct2. — [AI Wiki, secondary](https://aiwiki.ai/wiki/lerobot), consistent with the [LeRobot repository](https://github.com/huggingface/lerobot)

### Inferences
- A useful teaching spine is one problem per model: compounding error (ACT), multimodality (Diffusion Policy), semantics from the web (RT-2), scale and openness (OXE, OpenVLA), smooth high-rate control (pi0), slow training (FAST, knowledge insulation), open-world generalisation (pi0.5), learning from experience (pi*0.6), steerability and memory (pi0.7).
- SmolVLA and openpi are the practical choices for hands-on work because weights, code and memory needs are all documented.
- The total for pi*0.6 (~4.9B) is a sum of the two stated parts, not a published figure.

### Gaps
- Physical Intelligence's own site returned HTTP 429 on every attempt, so all pi1 facts are secondary. Open https://www.pi.website/blog/pi1 and https://www.pi.website/download/pi1.pdf before teaching pi1 numbers. No chunk length, control rate or total parameter count was found.
- A log lists a "Gemini Robotics 2.5" dated November 2026. It could not be confirmed and should not be used.
- The openness of ACT, RT-1, RT-2 and RDT-1B weights was not verified against their repositories.
- GR00T N1.5 to N1.7 have no paper; a 2026 survey notes their data and evaluations cannot be checked to the same standard ([survey](https://arxiv.org/html/2611.18372v2)). The model card labels N1.7 "EA" while the repository says "GA".

## 2. How exactly do the action representations work?

### Takeaway
There are four families: per-dimension bins predicted as tokens, compressed frequency-domain tokens (FAST), iterative denoising (diffusion or flow matching), and direct L1 regression. The largest trap for a course is the sign and time convention of flow matching. Several papers print a target whose sign disagrees with their own integration rule, and the pi0 paper itself changed sign between arXiv v1 and v4.

### Cited Findings

**2.1 Per-dimension binning**
- RT-1: 11 action dimensions, each split into 256 uniform bins. — [RT-1](https://arxiv.org/html/2212.06817)
- RT-2 target string **[verbatim]**: "terminate Δpos_x Δpos_y Δpos_z Δrot_x Δrot_y Δrot_z gripper_extension", for example "1 128 91 241 5 101 127". — [RT-2](https://arxiv.org/html/2307.15818). Note: the template has 8 fields but the printed example has 7 numbers.
- RT-2 tokens: PaLI-X uses its existing integer tokens; PaLM-E overwrites its 256 least frequent tokens. Decoding is restricted to valid action tokens during robot tasks. — [RT-2](https://arxiv.org/html/2307.15818)
- OpenVLA: 256 bins per dimension, spread uniformly between the 1st and 99th quantile of the training actions so outliers do not stretch the bins. The 256 least-used Llama tokens are overwritten. Cross-entropy is computed on action tokens only. — [OpenVLA](https://arxiv.org/html/2406.09246)
- Why it fails at high rates: consecutive tokens become highly correlated, so the information each new token adds approaches zero, and the model can reach low loss by copying the last action. Naive tokenisation gives 140 tokens per 1 s chunk at 20 Hz (7-dim) and 700 at 50 Hz (14-dim). Policies trained this way made no progress on table bussing or T-shirt folding. — [FAST](https://arxiv.org/html/2501.09747)

**2.2 FAST (DCT + BPE)** — [FAST](https://arxiv.org/html/2501.09747v1), Algorithm 1 [verbatim for the formulas]
1. Normalise each dimension so the 1st and 99th training quantiles map to [-1, 1].
2. DCT per dimension: `C^i_j = DCT(a^i_{1:H})`.
3. Scale and round: `C̄^i_j = round(γ · C^i_j)`. This is the lossy step.
4. Flatten low frequencies first, across dimensions: `[C̄^1_1, C̄^2_1, …, C̄^1_2, …, C̄^n_H]`. Predicting low frequencies first fixes the overall shape and gave more stable rollouts.
5. Train and apply byte-pair encoding, which is lossless.
- Defaults: γ = 10, BPE vocabulary 1024. The authors say both are not very sensitive.
- FAST+ is a universal tokeniser trained on ~1M one-second chunks.

| Dataset | Dims | Hz | Naive tokens | FAST tokens |
|---|---|---|---|---|
| BridgeV2 | 7 | 5 | 35 | 20 |
| DROID | 7 | 15 | 105 | 29 |
| Bussing | 7 | 20 | 140 | 28 |
| Shirt fold | 14 | 50 | 700 | 53 |

- Trade-off: up to 5x less training compute than diffusion pi0, but ~750 ms against ~100 ms per 1 s chunk at inference on an RTX 4090. Causes: 30-60 autoregressive steps through a 2B model, against 10 steps through a 300M expert. — [FAST](https://arxiv.org/html/2501.09747)

**2.3 Diffusion heads (DDPM)**
- Diffusion Policy, reverse step: `A_t^{k-1} = α ( A_t^k − γ ε_θ(O_t, A_t^k, k) + N(0, σ²I) )`. Loss: `L = MSE( ε^k, ε_θ(O_t, A_t^0 + ε^k, k) )`. The network predicts the **noise**, and k counts **down** from K (noise) to 0 (clean). — [Diffusion Policy](https://arxiv.org/html/2303.04137)
- The paper reads `ε_θ` as a gradient field ∇E(x) and γ as a learning rate, so denoising is noisy gradient descent on an energy. — [Diffusion Policy](https://arxiv.org/html/2303.04137) [verbatim]
- Three horizons: observation T_o, prediction T_p, execution T_a. An execution horizon of 8 was best for most tasks. Training used 100 iterations and inference 10 (DDIM). Position control beat velocity control. — [Diffusion Policy](https://arxiv.org/html/2303.04137)
- Octo uses the same update, conditioned on a readout embedding e: `x^{k-1} = α(x^k − γ ε_θ(x^k, e, k) + N(0, σ²I))`, with a cosine schedule and 20 steps. The transformer runs once; only the small head is iterated. — [Octo](https://arxiv.org/html/2405.12213)

**2.4 Flow matching: conventions, checked paper by paper**

All the papers below use the same path, `A^τ = τ A + (1 − τ) ε` with `ε ~ N(0, I)`, so τ=0 is noise and τ=1 is the clean action. They differ in the printed target.

| Source | Printed target | Printed integration | Consistent? |
|---|---|---|---|
| [pi0 arXiv **v1**](https://arxiv.org/html/2410.24164v1) | `u = ε − A` | `A^{τ+δ} = A^τ + δ v_θ` | **No**, sign error |
| [pi0 arXiv **v4**](https://arxiv.org/html/2410.24164v4) | `u = A − ε` | `A^{τ+δ} = A^τ + δ v_θ`, δ = 0.1 | **Yes**, corrected |
| [pi0.5 v1](https://arxiv.org/html/2504.16054v1) | `ω − a` (ω is the noise) | described in words | Needs a minus sign when integrating |
| [Knowledge insulation](https://arxiv.org/pdf/2505.23705) | `ω − a_{1:H}` | "this flow field is integrated" | Same remark |
| [GR00T N1 v2](https://arxiv.org/html/2503.14734v2) | `ε − A_t` | `A^{τ+1/K} = A^τ + (1/K) V_θ` | **No** as printed |
| [GR00T N1.7 code](https://raw.githubusercontent.com/NVIDIA/Isaac-GR00T/main/gr00t/model/gr00t_n1d7/gr00t_n1d7.py) | `velocity = actions - noise` | `actions + dt * pred_velocity` | **Yes** |
| [SmolVLA v1](https://arxiv.org/html/2506.01844v1) | `u = ε − A` | not quoted | Same remark as pi0.5 |
| [Training-time RTC v2](https://arxiv.org/html/2512.05964v2) | `ε − A` | integrates τ from 0 to 1 | Same remark |
| [openpi code](https://raw.githubusercontent.com/Physical-Intelligence/openpi/main/src/openpi/models/pi0.py) | `u_t = noise - actions`, with **reversed time** `x_t = t·noise + (1−t)·actions` | starts at t=1, `dt = -1.0/num_steps` | **Yes** |

- The openpi source says: "we use the convention more common in diffusion literature, where t=1 is noise and t=0 is the target […] yes, this is the opposite of the pi0 paper, and I'm sorry." — [openpi pi0.py](https://raw.githubusercontent.com/Physical-Intelligence/openpi/main/src/openpi/models/pi0.py)
- LeRobot's SmolVLA names its choice explicitly: `FlowConvention.NOISE_AT_ONE`. — [modeling_smolvla.py](https://raw.githubusercontent.com/huggingface/lerobot/main/src/lerobot/policies/smolvla/modeling_smolvla.py)
- pi0 loss: `L^τ(θ) = E || v_θ(A_t^τ, o_t) − u(A_t^τ | A_t) ||²`. — [pi0 v4](https://arxiv.org/html/2410.24164v4)
- Timestep sampling in pi0, pi0.5 and GR00T N1: `p(τ) = Beta( (s−τ)/s ; 1.5, 1 )` with s = 0.999. It favours low τ (noisier actions) and never samples above s. — [pi0 v4](https://arxiv.org/html/2410.24164v4) [verbatim], [GR00T N1](https://arxiv.org/html/2503.14734v2) [verbatim]
- In openpi time this becomes `time = beta(1.5, 1) * 0.999 + 0.001`. — [openpi pi0.py](https://raw.githubusercontent.com/Physical-Intelligence/openpi/main/src/openpi/models/pi0.py)
- Injecting time: pi0 fuses τ with the noisy action before the transformer. pi0.5 projects τ with a separate MLP, `swish(W2 · swish(W1 · φ(τ)))`, and applies adaptive RMSNorm in every expert layer. — [pi0.5](https://arxiv.org/html/2504.16054v1) [verbatim]
- Number of steps: 10 in pi0, pi0.5 and SmolVLA; 5 in pi0.7; 4 in GR00T N1 and N1.7. — sources as in the section 1 table
- pi0 attention uses three blocks (images and text; state; noisy actions). The first two are cached, so only the action suffix is recomputed at each step. — [pi0](https://arxiv.org/html/2410.24164)

**2.5 L1 regression**
- OpenVLA-OFT replaces autoregressive tokens with parallel decoding, chunks (K=8 on LIBERO, K=25 on ALOHA) and an MLP head trained with L1. LIBERO average rises from 76.5% to 97.1%, and throughput from 4.2 to ~109 Hz. — [OpenVLA-OFT](https://arxiv.org/html/2502.19645)
- On LIBERO-Long: L1 90.7%, discrete 86.5%, 50-step diffusion 91.1% at 4.2 Hz. The authors warn L1 may fail on truly multimodal demonstrations. — [OpenVLA-OFT](https://arxiv.org/html/2502.19645)

**2.6 Action chunking and temporal ensembling**
- Chunking: model `π_θ(a_{t:t+k} | s_t)` instead of `π_θ(a_t | s_t)`, which cuts the number of decisions in an episode by a factor k and so limits compounding error. — [ACT](https://arxiv.org/html/2304.13705)
- Temporal ensembling **[verbatim]**: query every step and average all predictions for the same timestep with `w_i = exp(−m·i)`, "where w_0 is the weight for the oldest action […] a smaller m means faster incorporation". — [ACT](https://arxiv.org/html/2304.13705v1)
- ACT loss: `L = L_reconst + β L_reg`, with `L_reg = D_KL( q_φ(z | a_{t:t+k}, ō_t) || N(0, I) )` and β = 10. The text says L1 reconstruction but Algorithm 1 writes MSE. — [ACT](https://arxiv.org/html/2304.13705)
- Ensembling is not safe for every policy: in the RTC experiments both temporal-ensembling variants failed to run at high delay. — [RTC](https://arxiv.org/html/2506.07339)

### Inferences
- Derivation to teach: differentiate the path. `dA^τ/dτ = A − ε`. Integrating forward from noise (τ: 0→1, step +δ) needs `v = A − ε`. A network trained on `ε − A` must be integrated as `A^{τ+δ} = A^τ − δ v_θ`, or time must be reversed as in openpi. Either sign works if training and sampling agree.
- Recommended course convention: pi0 v4 (τ=1 clean, `v = A − ε`, add), with one exercise that converts to the openpi convention via `t = 1 − τ`.
- Suggested exercise: for a perfect predictor `v = A − ε`, one Euler step from τ=0 gives exactly A. Several steps are needed in practice because the learned field is the average over all actions compatible with the observation, so its paths curve.
- The ensembling rule is counter-intuitive because the highest weight goes to the oldest prediction. With m=0 all predictions are weighted equally.
- Why L1 can work: it targets the conditional median, so it is enough when demonstrations are close to unimodal.

### Gaps
- FAST's exact DCT variant and normalisation, and whether out-of-range values are clipped, were not stated in the text read.
- The Diffusion Policy parameter count and T_o, T_p defaults were not found in the text read; the appendix tables hold them.

## 3. What are the main training and adaptation methods?

### Takeaway
The converged 2025-2026 recipe is: pretrained VLM backbone, co-training on web and multi-robot data, FAST tokens as an auxiliary signal for the backbone, a flow expert behind a stop-gradient, then RL or advantage-conditioned post-training, and real-time chunking at deployment.

### Cited Findings

**Co-training**
- RT-2 mixes robot and web data in each batch: robot data is ~50% for PaLI-X and ~66% for PaLM-E. — [RT-2](https://arxiv.org/html/2307.15818) [verbatim]
- pi0.5: 280k pretraining steps on discrete tokens, then 80k post-training steps with loss = cross-entropy + α × flow MSE, α = 10. — [pi0.5](https://arxiv.org/html/2504.16054)
- Removing cross-embodiment data hurt pi0.5 most on Items in Drawer and Dishes in Sink; removing web data mainly hurt Items in Drawer. — [pi0.5](https://arxiv.org/html/2504.16054)
- pi0 weights each dataset by n^0.43. A 2026 survey calls mixture design still mostly heuristic. — [Survey 2611.18372](https://arxiv.org/html/2611.18372v2)

**LoRA fine-tuning**
- Definition: `h = W_0 x + B A x`, with A random Gaussian, B zero, and the update scaled by α/r. — [LoRA](https://arxiv.org/html/2106.09685) [verbatim]
- OpenVLA on Franka tasks:

| Strategy | Success | Trainable params | VRAM (batch 16) |
|---|---|---|---|
| Full fine-tuning | 69.7% | 7,188M | 163.3 GB (2 GPUs) |
| Last layer only | 30.3% | 465M | 51.4 GB |
| Frozen vision | 47.0% | 6,760M | 156.2 GB (2 GPUs) |
| Sandwich | 62.1% | 914M | 64.0 GB |
| LoRA r=32 | 68.2% | 97.6M (1.4%) | 59.7 GB |
| LoRA r=64 | 68.2% | 195.2M | 60.5 GB |

— [OpenVLA](https://arxiv.org/html/2406.09246)
- Quantisation: int4 keeps success (71.9% against 71.3% in bf16) at 7.0 GB. int8 drops to 58.1% because it runs slower, not because it is less precise. — [OpenVLA](https://arxiv.org/html/2406.09246)

**Knowledge insulation (KI)** — [KI paper](https://arxiv.org/html/2505.23705)
- Problem: gradients from a randomly initialised action expert damage the pretrained backbone and its language following.
- Fix: train the backbone on FAST tokens and VLM data; train the flow expert at the same time; stop its gradients at the backbone.
- Loss: `L = E[ −Σ_j M^ℓ_j log p_θ(ℓ̂_{j+1} | x_{1:j}) + α M^act || ω − a_{1:H} − f^a_θ(a^{τ,ω}_{1:H}) ||² ]`. Because the expert has its own weights, α = 1 is enough.
- Stop-gradient in attention: `Q_a(X_a) · sg( K_b(X_b)^T )` for the keys, and `E_a = P_ab sg(V_b(X_b)) + P_aa V_a(X_a)` for the values.
- Result: pi0 needs 7.5x as many training steps to reach similar performance on table bussing. KI costs ~20% more compute per step. FAST tokens are dropped at inference.
- Not uniformly better: on LIBERO-10 it scores 85.8 against 94.5 for OpenVLA-OFT.

**RL fine-tuning**
- RECAP (pi*0.6) — [paper](https://arxiv.org/html/2511.14759) [equations verbatim]:
  - Distributional value function over B = 201 bins, trained by cross-entropy on Monte Carlo returns: `min_φ E_{τ∈D}[ Σ H( R^B_t(τ), p_φ(V | o_t, ℓ) ) ]`.
  - Reward: −1 per step, 0 at success, −C_fail at failure, so the value is roughly minus the time to completion.
  - Indicator: `I_t = 1( A^{π_ref}(o_t, a_t, ℓ) > ε_ℓ )`.
  - Policy loss: `min_θ E[ −log π_θ(a_t | o_t, ℓ) − α log π_θ(a_t | I_t, o_t, ℓ) ]`.
  - In practice the indicator is dropped 30% of the time, which replaces α and allows classifier-free guidance. The threshold makes ~30% of demonstrations positive in pretraining and ~40% of rollouts positive in fine-tuning.
  - Results **[vendor]**: throughput more than doubled on diverse laundry and espresso, with failures roughly halved. AWR and PPO did clearly worse.
- RL Token (RLT): freeze the VLA, train a bottleneck token to reconstruct its embeddings, then run a small actor-critic on that token, anchored to the VLA's actions. Up to 3x faster in the critical phase, with ~15 minutes to 5 hours of robot data; full-task success improved by 40% (screwdriver) and 60% (zip tie). — [RLT](https://arxiv.org/html/2604.23073) [verbatim] **[vendor]**
- Scale caveat: disclosed open VLA and world-action model stages used zero graded RL rollouts, while open LLMs use 17M to 100M+. — [Reuss, NVIDIA, Dec 2026](https://research.nvidia.com/labs/srl/projects/vla-iclr-2027/)

**Cross-embodiment normalisation**
- Quantile normalisation (q01/q99 to [-1, 1]) in FAST and OpenVLA. — [FAST](https://arxiv.org/html/2501.09747), [OpenVLA](https://arxiv.org/html/2406.09246)
- Practical failure: rarely used dimensions can have tiny q01, q99 or std ranges, which inflates normalised values and makes training diverge. — [openpi](https://github.com/Physical-Intelligence/openpi)
- Padding: pi0 pads to 18 dims; FAST+ and MolmoAct2 pad to 32; GR00T N1.7 uses 132. — [pi0](https://arxiv.org/html/2410.24164), [FAST](https://arxiv.org/html/2501.09747), [MolmoAct2](https://arxiv.org/html/2605.02881), [GR00T](https://github.com/NVIDIA/Isaac-GR00T)
- Physically indexed slots: RDT-1B fills a 128-dim vector by meaning (0-9 right-arm joints, 10-14 right-gripper joints, and so on). — [RDT-1B](https://arxiv.org/html/2410.07864) [verbatim]
- Per-robot modules: MLP encoders and decoders per embodiment in [GR00T N1](https://arxiv.org/html/2503.14734); learnable soft prompts per data source in [X-VLA (0.9B)](https://arxiv.org/html/2510.10274).
- Relative end-effector actions: `a_{t+i} = (T_t)^{-1} · T̂_{t+i}`, the target pose in the current end-effector frame, with missing dimensions masked from the loss. — [Xiaomi-Robotics-1](https://arxiv.org/html/2607.15330) [verbatim]. NVIDIA calls relative actions a key factor for N1.7. — [GR00T](https://github.com/NVIDIA/Isaac-GR00T) **[vendor]**

**Dual-system designs** (three different meanings)
- Two networks at two rates: Helix passes one latent vector from S2 (7-9 Hz) to S1 (200 Hz) and trains with a time offset equal to the deployed latency. — [Figure](https://www.figure.ai/news/helix) **[vendor]**. GR00T N1 runs S2 at 10 Hz and S1 at 120 Hz. — [GR00T N1](https://arxiv.org/html/2503.14734)
- One network, two passes: pi0.5 first writes a text subtask, then generates actions conditioned on it, with the text pass at a lower rate. — [pi0.5](https://arxiv.org/html/2504.16054)
- Agent plus VLA: Gemini Robotics ER plans and calls the VLA as a tool. The full 1.5 agent often nears 80% progress on long tasks against at most 44% for the thinking VLA alone. — [Gemini Robotics 1.5](https://arxiv.org/html/2510.03342) **[vendor]**

**Real-time chunking (RTC)** — [RTC](https://arxiv.org/html/2506.07339v2)
- Problem: the robot moves while the next chunk is computed. With delay `d = ⌊δ/Δt⌋`, horizon H and execution horizon s, the constraint is `d ≤ s ≤ H − d`.
- Method: treat the overlap with the previous chunk Y as inpainting, with no retraining:
  - `v_ΠGDM = v + min( β, (1−τ)/(τ r_τ²) ) · (Y − Â¹)^T diag(W) · ∂Â¹/∂A^τ` [verbatim]
  - `Â¹ = A^τ + (1−τ) v(A^τ, o, τ)` and `r_τ² = (1−τ)² / (τ² + (1−τ)²)` [verbatim]
  - Soft mask: `W_i = 1` for i < d; `c_i (e^{c_i} − 1)/(e − 1)` for d ≤ i < H−s; `0` for i ≥ H−s; with `c_i = (H−s−i)/(H−s−d+1)`.
  - β = 5; without the cap, guidance diverged with few steps.
- Cost: 97 ms against 76 ms for plain pi0.5 (RTX 4090, 5 steps). The advantage was statistically significant at +100 and +200 ms of injected delay.
- Training-time RTC: sample a delay during training, feed the true prefix actions with τ = 1, and compute the loss only on the rest. ~108 ms against ~135 ms end to end. Better in simulation for delays ≥ 2, slightly worse at 0 and 1. — [Training-time RTC](https://arxiv.org/html/2512.05964v2)
- Simpler alternative: asynchronous inference with an action queue. SmolVLA cut task time from 13.75 s to 9.7 s, but success went from 78.3% to 73.3%. — [SmolVLA](https://arxiv.org/html/2506.01844)

**Latency, the numbers to teach**
- pi0 on an RTX 4090: 14 ms image encoders + 32 ms observation pass + 27 ms for ten action steps = 73 ms on board, or 86 ms with 13 ms of network. — [pi0](https://arxiv.org/html/2410.24164)
- It replans every 0.5 s on 50 Hz robots (25 actions) and every 0.8 s on 20 Hz robots (16 actions). — [pi0](https://arxiv.org/html/2410.24164)

### Inferences
- "50 Hz control" does not mean the network runs at 50 Hz. pi0 thinks about twice per second and plays back a chunk.
- With pi0.5 timing (76 ms, Δt = 20 ms), d = ⌊76/20⌋ = 3 steps. This makes a good RTC worked example.
- KI, future-video prediction and reasoning traces share one pattern: train with an auxiliary target, drop it at inference. Reuss names the same pattern ([source](https://research.nvidia.com/labs/srl/projects/vla-iclr-2027/)).

### Gaps
- No controlled, independent comparison of RL fine-tuning methods on the same robot was found.
- Exact action normalisation in Octo and Diffusion Policy was not found in the text read.

## 4. What is new in 2026, and what are the acknowledged limitations?

### Takeaway
2026 brought memory, steerable prompting, human video and UMI data at the 100k-hour scale, world-action models, RL from experience, and frontier LLMs used as robot agents. Independent stress tests still show large drops under small scene changes and weak use of language. LIBERO is saturated, and most headline numbers from closed labs remain unverified.

### Cited Findings

**New in 2026**
- **pi0.7 (Apr 2026)** — [paper](https://arxiv.org/html/2604.15483v1) **[vendor]**
  - Adds up to six history frames per camera, subgoal images from a 14B world model, and episode metadata (speed, quality 1-5, mistake flag), so poor data can be used without copying it.
  - Guidance on metadata uses β in {1.3, 1.7, 2.2}. Training-time RTC simulates delays of 0-12 steps (up to 240 ms).
  - Zero-shot shirt folding on a UR5e: 85.6% progress and 80% success, against 90.9% and 80.6% for expert teleoperators. Unseen tasks or robot-task pairs fall to 60-80%.
- **pi1 (16 Dec 2026)** — **[secondary, vendor numbers]** [Unite.AI](https://www.unite.ai/pi-1-puts-robot-actions-at-the-center-of-foundation-model-training/)
  - "Physical task horizon" (task length, timed by an expert teleoperator, at which progress falls to 50%): 6 min 53 s, against 39 s for pi0.7 and 8 s for pi0.5. Throughput 30.6 against 9.9 successful tasks per hour.
  - Runs task-level reasoning about every 1-2 s and motion-level reasoning about every 250 ms, asynchronously.
  - Caveats: headline household demos used task-family fine-tuning; 49% of the shortest-quartile tasks had semantically similar training prompts, against none of the 75 longest.
- **Gemini Robotics 2 (30 Jul 2026)** — [DeepMind](https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/) **[vendor]**
  - Whole-body humanoid control. Pick up from table 68.4%, floor 45.7%, shelf 76.3%. Multi-finger tasks: unscrew bulb 92%, screw bulb 36%, dustpan 32%. Precise insertion with grippers 89.6%.
  - On-Device 2 adapts to new bi-arm robots with typically fewer than 200 examples.
- **GR00T 2** — [NVIDIA](https://research.nvidia.com/labs/gear/gr00t-2/) **[vendor]**: 40% success zero-shot on 50 unseen tasks, 71% with 1 demo per task and 95% with 5.
- **Data scale**: Xiaomi-Robotics-1 pretrains on 100k+ h of UMI data and reports gains with both data and model size. It claims 57.4% on RoboCasa365 (previous best 46.6%), yet averages only 20.07 on RoboDojo. — [Xiaomi-Robotics-1](https://arxiv.org/abs/2607.15330)
- **Field statistics** — [Reuss, NVIDIA, Dec 2026](https://research.nvidia.com/labs/srl/projects/vla-iclr-2027/), a blog-style analysis by an NVIDIA researcher
  - 1,162 VLA or world-action submissions at ICLR 2027, against 164 the year before (193 on a re-screen).
  - 32 open-weight families trained on 1,000+ embodied hours, 21 of them Chinese and 6 from the US.
  - ~202k new open hours since October 2025, ~70% egocentric human video, of which ~88% lacks hand-pose or action labels.
  - Discrete-diffusion VLAs, a 2025 trend, largely faded.
- **LLM agents as robot controllers**: they lead RoboLab-120 (86.0% for Apple's AMP1 with slow thinking), but one took 280 s per successful real episode against 62 s for pi0.5, and real-time control and dexterity remain unsolved. — [Reuss](https://research.nvidia.com/labs/srl/projects/vla-iclr-2027/)
- **Small models**: SmolVLA 0.45B, VLA-Adapter and SimVLA 0.5B, X-VLA 0.9B, while most recent models have 3-7B. — [Survey 2611.18372](https://arxiv.org/html/2611.18372v2)

**Short note on world models inside VLAs** (the detail belongs to the other researcher)
- Uses seen: subgoal images from a separate world model (pi0.7), future-video prediction as a co-trained target (pi1), joint video-action denoising (GR00T 2, DreamZero), and latent prediction (VLA-JEPA). — [pi0.7](https://arxiv.org/html/2604.15483v1), [Unite.AI](https://www.unite.ai/pi-1-puts-robot-actions-at-the-center-of-foundation-model-training/), [GR00T 2](https://research.nvidia.com/labs/gear/gr00t-2/), [Survey](https://arxiv.org/html/2611.18372v2)
- Among the survey's 22 main models, only VLA-JEPA and pi0.7 predict future observations. — [Survey](https://arxiv.org/html/2611.18372v2)

**Limitation: generalisation (independent of the model makers)**
- LIBERO-Plus (Oct 2025, so older models), success % on original scenes and under single perturbations:

| Model | Original | Camera | Robot start | Language | Layout |
|---|---|---|---|---|---|
| OpenVLA | 76.5 | 1.1 | 4.1 | 26.8 | 31.6 |
| OpenVLA-OFT | 97.1 | 59.7 | 37.2 | 81.5 | 77.1 |
| pi0 | 94.2 | 15.8 | 6.6 | 61.0 | 70.4 |
| pi0-FAST | 85.5 | 66.4 | 24.8 | 63.3 | 70.3 |

— [LIBERO-Plus](https://arxiv.org/html/2510.13626v3)
- LIBERO-PRO: OpenVLA and pi0 fall to 0 once objects move by more than ~0.2 units; pi0.5 holds to ~0.4 and keeps 0.38 on the goal suite. — [LIBERO-PRO](https://arxiv.org/html/2510.03827v2)
- LIBERO is saturated (97-98.6% reported), including by models with no robot pretraining. — [Survey](https://arxiv.org/html/2611.18372v2). Only ~20% of claimed LIBERO and SIMPLER state-of-the-art gains are statistically significant, per an analysis cited by [Reuss](https://research.nvidia.com/labs/srl/projects/vla-iclr-2027/).

**Limitation: language grounding**
- With the instruction removed, OpenVLA-OFT's object-suite score barely changed. With the target object swapped in the instruction, success fell to near zero, and robots often still went for the original object. — [LIBERO-Plus](https://arxiv.org/html/2510.13626v3)
- With nonsense text ("xxxx") trajectories stay nearly identical. — [LIBERO-PRO](https://arxiv.org/html/2510.03827v2)
- Mitigations: FiLM conditioning (without it, OFT's language following on ALOHA fell to ~33%, near chance) — [OpenVLA-OFT](https://arxiv.org/html/2502.19645); KI plus VLM co-training — [KI](https://arxiv.org/html/2505.23705); targeted data augmentation raised success from 0% to 90% on single tasks but only to 28% in multi-task training — [LangGap](https://arxiv.org/html/2603.00592).

**Limitation: latency and deployment**
- Every model in the survey's Table 2 that names its hardware runs on a desktop or data-centre GPU; embedded computers appear only as the edge half of split systems. — [Survey](https://arxiv.org/html/2611.18372v2). NVIDIA's own Thor figures (section 1) are a vendor counter-example.

**Limitation: long-horizon tasks and memory**
- pi0.5: a modest context window limits memory across rooms, and the subtask predictor can get distracted, for example by repeatedly opening and closing a drawer. — [pi0.5](https://arxiv.org/html/2504.16054)
- pi*0.6: still needs human labels, interventions and resets; exploration is mostly greedy. — [pi*0.6](https://arxiv.org/html/2511.14759)
- pi0.7: the authors say it is hard to tell whether a task is truly unseen. — [pi0.7](https://arxiv.org/html/2604.15483v1)
- pi1: multi-hour autonomy still depends on continual learning, richer memory and robust recovery. — [Unite.AI](https://www.unite.ai/pi-1-puts-robot-actions-at-the-center-of-foundation-model-training/) **[secondary]**

**Vendor claims against more independent evidence**
- RoboArena runs blind pairwise comparisons on the same DROID robot across 7 institutions (600+ comparisons in the paper). — [Survey](https://arxiv.org/html/2611.18372v2)
- Its April 2026 snapshot had DreamZero at 1750 Elo and pi0.5 at 1622. — [NVIDIA blog](https://developer.nvidia.com/blog/pretrained-to-imagine-fine-tuned-to-act-the-rise-of-world-action-models/). DreamZero is NVIDIA's model and NVIDIA is reported to have helped build RoboArena ([AI Wiki, secondary](https://aiwiki.ai/wiki/roboarena)), so this is not fully independent. Elo is a relative preference score, not a success rate.
- Absolute performance is still low: in DreamZero's own DROID-Franka tests it reached 22.5% success and pi0.5 reached 7.5%. — [DreamZero paper](https://dreamzero0.github.io/DreamZero.pdf) **[vendor]**
- Reporting is weak: only 16 of 43 manipulation works in the survey give a single robot-episode count, and 11 give no parameter count. — [Survey](https://arxiv.org/html/2611.18372v2)

**Surveys to cite**
- Life-cycle survey, [arXiv 2611.18372](https://arxiv.org/abs/2611.18372): 89 works to October 2026, latest version v3 of 13 Dec 2026. The best single 2026 overview found. The authors call it "a structured, not a systematic, review".
- Efficient VLAs, [arXiv 2510.24795](https://arxiv.org/pdf/2510.24795). Anatomy of VLA models, [arXiv 2512.11362](https://arxiv.org/pdf/2512.11362). Neither was read in full.

### Inferences
- Teach results in three tiers: independent stress test, author-reported, and vendor-only. pi1, Gemini Robotics 2, GR00T 2 and Helix are in the last tier today.
- A robust lesson claim: high LIBERO scores do not show that a VLA understands instructions. Two separate benchmark papers support it, though both tested 2024-2025 models, so it should not be stated as proven for pi0.7 or pi1.
- pi1 changes the "VLA = VLM + action head" definition, since actions enter during multimodal pretraining. The course should present the pi0-style recipe as dominant, not final.

### Gaps
- No independent evaluation of pi0.7, pi1, Gemini Robotics 2 or GR00T 2 was found.
- LIBERO-PRO's full per-model tables were not readable, so only the values above are safe.
- The 2026 field statistics come from one NVIDIA author; the counts depend on his keyword screening.
- Qwen-VLA and LingBot-VLA are known here only through the survey and were not checked in their own papers.
