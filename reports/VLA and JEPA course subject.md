# Teach policies first, then world models

The new subject should be a robot learning course of **nine modules and 36 topics** that starts with probability and neural networks, reaches Vision-Language-Action models (VLA) in module 5, and reaches Joint-Embedding Predictive Architectures (JEPA) in module 7. The two topics meet only in the last module, because in 2026 they are still mostly separate ideas: a VLA maps images and an instruction to actions, while a JEPA predicts the future in an abstract feature space and can be used to search for actions. No finished open course was found that takes a learner from no deep learning to both, so this is a real gap. The closest reference is ETH 263-5911-00L, "Robot Learning: From Fundamentals to Foundation Models" ([ETH course page](https://cvg.ethz.ch/lectures/Robot-Learning/)). Browser exercises are practical: the notes contain 13 numpy exercises already run in Pyodide, and they directly cover 17 of the 36 topics. The main weakness is **module 5, the VLA module, which has no tested exercise at all**. The second is evidence: most headline results come from the model makers, and a list of facts at the end must be rechecked before anyone teaches them.

## How to read the evidence

Results in this report belong to one of four groups, and lessons should show the same labels.

| Label | Meaning |
|---|---|
| **Author-reported** | Measured by the people who built the model. This is the default for model papers |
| **Vendor-only** | Author-reported by a company, with no independent replication found |
| **Independent** | Measured by a group that did not build the tested model |
| **Own measurement** | Computed for this project with `research_notes/VLA and JEPA course subject/exercise_benchmarks.py`. Not a published result |

Success rates from different papers use different robots, tasks and scoring. They must not be ranked against each other.

## By December 2026, architectures converged but proof did not

**Most VLAs now share one recipe.** A pretrained vision-language model reads the images and the instruction, and a small "action expert" produces a chunk of future actions by flow matching. pi0 set the pattern with a 3B backbone and an expert of about 300M parameters ([pi0](https://arxiv.org/html/2410.24164)). Later work added discrete action tokens to train the backbone, a stop-gradient to protect it ([knowledge insulation](https://arxiv.org/html/2505.23705)), learning from the robot's own experience ([pi*0.6](https://arxiv.org/html/2511.14759)), and history and metadata as inputs ([pi0.7](https://arxiv.org/html/2604.15483v1)).

In 2026 the frontier moved towards more data and models that also predict video. Xiaomi-Robotics-1 pretrains on over 100,000 hours of handheld-gripper data ([abstract](https://arxiv.org/abs/2607.15330)), and GR00T 2 denoises video and actions together ([NVIDIA](https://research.nvidia.com/labs/gear/gr00t-2/), vendor-only). pi1, dated 16 December 2026, reportedly brings actions into multimodal pretraining itself ([Unite.AI](https://www.unite.ai/pi-1-puts-robot-actions-at-the-center-of-foundation-model-training/), secondary source). The course should therefore present the pi0 recipe as dominant, not final.

**JEPA split into two uses.** The first is a world model plus search: encode the current image and a goal image, then look for actions whose predicted outcome lands near the goal. V-JEPA 2-AC did this on real Franka arms after training on under 62 hours of robot video ([V-JEPA 2](https://arxiv.org/abs/2506.09985), author-reported). The second is an extra training signal inside a policy. VLA-JEPA predicts frozen V-JEPA 2 features during training ([VLA-JEPA](https://arxiv.org/abs/2602.10098)) and uses that loss in training only ([LeRobot docs](https://huggingface.co/docs/lerobot/vla_jepa)). Most 2026 benchmark gains belong to the second use.

**Independent tests are much less flattering than headline scores.** LIBERO, the most common simulated benchmark, is saturated: many models report 97-99% ([Xiaomi-Robotics-0](https://arxiv.org/html/2602.12684v1)). LIBERO-Plus changes one factor at a time and shows what that score hides ([LIBERO-Plus](https://arxiv.org/html/2510.13626v3), independent):

| Model | Original | Camera moved | Robot start moved | Instruction changed |
|---|---|---|---|---|
| OpenVLA-OFT | 97.1% | 59.7% | 37.2% | 81.5% |
| pi0 | 94.2% | 15.8% | 6.6% | 61.0% |

The language column flatters the models. With the instruction removed, OpenVLA-OFT's score on the object suite barely changed ([same source](https://arxiv.org/html/2510.13626v3)). On another test, pi0.5 did the task it was told to do 13.2% of the time and the task it had been trained on in that scene 60.9% of the time ([LIBERO-CF](https://arxiv.org/html/2602.17659)). These tests cover 2024-2025 models, so they do not prove the same weakness in pi0.7 or pi1.

On real hardware, pi0.5 reached 13.8% of human throughput and could not be separated statistically from GR00T N1.6 at 13.3% ([PhAIL](https://arxiv.org/html/2605.29710), independent, one robot and four objects). **No independent evaluation was found for pi0.7, pi1, Gemini Robotics 2 or GR00T 2.** No independent, same-protocol comparison of a JEPA planner with a VLA was found either. RoboJEPA's authors did run both on a real Franka: their 8B model led on grasping (67% against 5% for pi0.5), and pi0.5 led on pick-and-place (53% against 27%). They call these figures contextual, not directly comparable ([RoboJEPA](https://arxiv.org/abs/2610.10515)).

## Fifteen papers are enough, if each solves one problem

A list of models goes out of date within months, so each paper should enter the course as the answer to a problem the learner has just met.

| Problem | Paper or model | What to take from it |
|---|---|---|
| Small errors compound | [ACT](https://arxiv.org/html/2304.13705) | Predict a chunk of actions. Success rose from about 1% to 44% with chunks of 100 (author-reported) |
| Two valid actions average to a bad one | [Diffusion Policy](https://arxiv.org/html/2303.04137) | Generate actions by denoising |
| Robot data lacks general knowledge | [RT-2](https://arxiv.org/html/2307.15818) | Write actions as tokens and co-train with web data |
| Closed models, narrow data | [Open X-Embodiment](https://arxiv.org/html/2310.08864), [OpenVLA](https://arxiv.org/html/2406.09246) | Over 1M shared trajectories; an open 7B model |
| Tokens fail at high control rates | [FAST](https://arxiv.org/html/2501.09747) | Compress a 700-token chunk to 53 |
| Smooth, fast control | [pi0](https://arxiv.org/html/2410.24164v4) | Flow matching; 73 ms per chunk on an RTX 4090 |
| New homes and objects | [pi0.5](https://arxiv.org/html/2504.16054) | Co-training on varied data |
| Slow inference on a moving robot | [Real-time chunking](https://arxiv.org/html/2506.07339) | Join each new chunk to the old one |
| Prediction in feature space can cheat | [VICReg](https://arxiv.org/abs/2105.04906) | Variance and covariance terms prevent collapse |
| Learning features without labels | [I-JEPA](https://arxiv.org/abs/2301.08243), [V-JEPA 2](https://arxiv.org/abs/2506.09985) | Predict masked regions as features, not pixels |
| Planning with learned features | [DINO-WM](https://arxiv.org/abs/2411.04983), [LeWorldModel](https://arxiv.org/abs/2603.19312) | Frozen encoder against end-to-end training |
| Joining both lines | [VLA-JEPA](https://arxiv.org/abs/2602.10098) | Future prediction as a training-only target |

For context, add LeCun's 2022 proposal through the lecture notes he co-wrote ([Dawid & LeCun](https://arxiv.org/abs/2306.02572)), and DreamerV3 ([paper](https://arxiv.org/abs/2301.04104)) and TD-MPC2 ([paper](https://arxiv.org/abs/2310.16828)) as the main non-JEPA world models. The best single VLA overview found is the 2026 life-cycle survey, which its authors call "a structured, not a systematic, review" ([survey](https://arxiv.org/abs/2611.18372)).

**Three details are easy to teach wrongly.**

1. **The sign of flow matching.** The pi0 paper printed `ε − A` as its target in [version 1](https://arxiv.org/html/2410.24164v1) and corrected it to `A − ε` in [version 4](https://arxiv.org/html/2410.24164v4). The released code runs time backwards ([openpi](https://raw.githubusercontent.com/Physical-Intelligence/openpi/main/src/openpi/models/pi0.py)). Use one convention throughout: `x_τ = τA + (1 − τ)ε`, target `A − ε`, integrate from 0 to 1. The tested exercises already use it.
2. **"EMA prevents collapse."** An EMA target is a slowly updated copy of the network. Theory for linear networks says the stop-gradient and the predictor are essential, and the slow copy is not strictly necessary ([Tian et al.](https://arxiv.org/abs/2102.06810)). Exercise E9 agrees (own measurement).
3. **"50 Hz control."** pi0 replans every 0.5 s on 50 Hz robots and plays back a chunk in between ([pi0](https://arxiv.org/html/2410.24164)). The network does not run at 50 Hz.

## Deep learning is the missing prerequisite, and courses agree on most of the order

The learner's linear algebra, calculus, numpy and dynamics carry over directly. Two blocks are missing. The first is **neural networks**, which MIT assumes ([MIT 6.4210](https://manipulation.csail.mit.edu/Fall2026/index.html)) and Stanford extends to transformers and PyTorch ([CS 224R](https://cs224r.stanford.edu/)). The second is **probability**. The learner profile does not mention it, and ETH requires it ([ETH catalogue](https://www.vvz.ethz.ch/Vorlesungsverzeichnis/lerneinheit.view?lerneinheitId=201901&semkez=2026S&ansicht=ALLE&lang=en)).

Imitation learning, transformers, generative models, self-supervised learning and basic reinforcement learning (RL) are then taught inside the subject. RL theory, meta-RL, SDE theory, language model pretraining, SLAM and task-and-motion planning can be left out. This split is a synthesis of course designs; no source measured which prerequisites learners actually need.

| Course | Use it to check | Limits |
|---|---|---|
| [ETH 263-5911-00L](https://cvg.ethz.ch/lectures/Robot-Learning/) (Spring 2026) | The whole spine, plus [public homework](https://github.com/mees-robot-learning-course/ethz-course-2026) | Its syllabus does not name JEPA |
| [MIT 6.4210/6.4212](https://manipulation.csail.mit.edu/Fall2026/schedule.html) (Fall 2026) | Behaviour cloning, RL, model-based learning | No lecture title names VLA or JEPA |
| [MIT 6.S184](https://diffusion.csail.mit.edu/2026/index.html) (January 2026) | Flow matching and diffusion | No robotics lecture in 2026 |
| [Waterloo ECE 780T](https://uwaterloo.ca/electrical-computer-engineering/sites/default/files/uploads/documents/topics-in-control-robot-learning.pdf) (Fall 2026) | An alternative order: VLA before RL | Graduate level |
| [Georgia Tech CS 8803-VLM](https://faculty.cc.gatech.edu/~zk15/teaching/AY2026_cs8803vlm_fall/index.html) (Fall 2026) | Transformers, vision encoders, VLM, VLA | No imitation learning or RL |
| [LeRobot tutorial](https://arxiv.org/abs/2510.12403) | Open text with code, from classical robotics to pi0 | No world models; assumes deep learning |
| [EB-JEPA](https://github.com/facebookresearch/eb_jepa) | JEPA labs, from images to planning | Up to a few hours per example on one GPU |

Every robot learning course read teaches imitation before VLAs, and those that reach generalist policies place them after generative models and transformers. They disagree on RL and world models: ETH teaches both before VLAs, Waterloo after. I recommend **Waterloo's position for this learner**. A VLA depends on transformers and flow matching, not on RL, so this order reaches the first large goal sooner. It also places world models directly before JEPA, which needs them. The cost is that RL fine-tuning of VLAs must wait until module 6.

Demand points the same way, on thin evidence. Two readable 2026 adverts ask for VLA or imitation skills and PyTorch ([Applied Intuition](https://jobs.generalcatalyst.com/companies/applied-intuition/jobs/94283530-robot-learning-engineer-manipulation), [Laplacian](https://apply.workable.com/laplacian/jobs/view/4CDE5565C2.md)). The only advert found that names JEPA is a Meta research role reported as August 2025 and seen only as a search extract ([The Muse](https://www.themuse.com/jobs/meta/research-engineer-robotics-world-modelling-fair)).

## Thirteen tested exercises fit the browser

All results below are **own measurements**. The notes number eleven exercises and list the statistics separately; here the statistics are E12 and E13. The timings come from Pyodide 314.0.8 in Chromium on one desktop PC, which is the version the project's grader pins. I also re-ran the script in native Python for this report, and the results matched the notes. "Exact" means that the answer can be checked against a formula or a mathematical property. "Threshold" means a fixed seed and a wide pass margin.

| ID | Exercise | What the learner sees | Pyodide time | Grading |
|---|---|---|---|---|
| E1 | Error growth on a cliff | With 1% error per step, expected cost grows from 3.0 at 25 steps to 37.2 at 100 | 0.01 s | Exact |
| E2 | Behaviour cloning against DAgger | Training error is about 0.001, yet 69-85% of rollouts fail; one DAgger round cuts that to 0-7% | 10.4 s for 3 seeds; use 1 | Threshold |
| E3 | Action chunking | Chunks of 20 rescue a stable system and hurt an unstable one | under 0.01 s | Exact |
| E4 | 1D flow matching, closed form | One step sends every sample to the useless average; 64 steps recover both modes | 8.9 s; cut to 2,000 samples | Exact |
| E5 | 2D flow matching with a small network | A hand-written network learns two moons | 4.4 s at width 48, 1,500 steps | Threshold |
| E6 | Binning and DCT compression | A smooth curve of 200 samples needs about 16 coefficients; white noise keeps 93% | 0.2 s | Exact |
| E7 | Attention from scratch | Rows sum to 1, the causal mask holds, and scaling keeps the weights spread out | 0.2 s | Exact |
| E8 | Collapse and VICReg | Without variance, all outputs become constant; without covariance, they copy one feature | about 2.4 s per case | Threshold |
| E9 | Stop-gradient, predictor and EMA | Removing EMA changes almost nothing; removing the stop-gradient collapses the encoder | 2.6 s | Threshold |
| E10 | CEM against the exact optimum | The search reaches 0.146 against an exact 0.1453 | 0.1 s | Exact |
| E11 | Planning from pixels | Success in 18 of 20 runs (Wilson interval 0.70-0.97); random actions 0 of 20 | 2.0 s | Threshold |
| E12 | Success-rate intervals | 8 of 10 successes means 49-94%; 10 of 10 means 72-100% | not listed | Exact |
| E13 | Peeking and a sequential test | Checking after every trial raises false alarms from 5.6% to 28.8%; a betting test stays at 3.0% or below | not listed | Threshold |

**Timing needs care.** In the project's grader, one 10-second timer covers the learner's code and all test files of a run. A test that trains a model a second time uses the budget twice, so aim for about 3 s on a desktop. The reduced settings for E2 (one seed) and E4 (2,000 samples) are estimates and still have to be timed in Pyodide. Phones and older laptops were not tested.

PyTorch is not in Pyodide's package list ([Pyodide packages](https://pyodide.org/en/stable/usage/packages-in-pyodide.html)). VLA fine-tuning and real JEPA training must therefore be optional work outside the browser. Suitable starting points are SmolVLA, with 450M parameters ([launch post](https://huggingface.co/blog/smolvla)), and LeWorldModel, with about 15M parameters under an MIT licence ([repository](https://github.com/lucas-maes/le-wm)).

## Recommended order: nine modules, about 105 hours

The hours are my own estimate; no course read publishes hours per topic. For comparison, Robot Dynamics is planned at 70-90 hours. "None" means that no tested exercise exists. Ideas marked "idea" are **untested** and need a prototype.

### M0. Learning foundations (12 h)

It comes first because every later module trains or reads a network.

| Topic | Tested exercise |
|---|---|
| T0.1 Gaussians, expectation, likelihood, KL divergence | None. Idea: check the KL formula for two Gaussians by sampling |
| T0.2 Neural networks and backpropagation by hand | Partial: the network inside E5. Idea: add a numerical gradient check |
| T0.3 Optimisers, overfitting, normalisation | Partial: the Adam optimiser inside E5 |
| T0.4 Reading PyTorch code | None; PyTorch does not run in Pyodide. Use a reading quiz |

### M1. Imitation and why it breaks (10 h)

It comes second because it gives a robot result right after the first network, as ETH's [homework 3](https://github.com/mees-robot-learning-course/ethz-course-2026/tree/main/hw3_imitation_learning) does. Confidence intervals belong here, not at the end, so that every later success rate is reported properly.

| Topic | Tested exercise |
|---|---|
| T1.1 Behaviour cloning; joint and end-effector action spaces | E2, cloning part only |
| T1.2 Distribution shift and compounding error | E1 |
| T1.3 DAgger | E2 |
| T1.4 Success rates with Wilson and Clopper-Pearson intervals | E12 |

### M2. Attention and vision (10 h)

It comes before generative policies because ACT, VLMs, VLAs and JEPA encoders are all built from transformers.

| Topic | Tested exercise |
|---|---|
| T2.1 Attention from scratch | E7 |
| T2.2 Transformer blocks, positions and causal masks | E7, mask part |
| T2.3 CNN basics and vision transformers | None. Idea: cut an image into patches and check the token shapes |

### M3. Generative models for actions (12 h)

It follows the imitation module because it answers a question left open there: what to do when two different actions are both right.

| Topic | Tested exercise |
|---|---|
| T3.1 Why regression averages; latent variables and the VAE | E4, one-step case. The VAE has none |
| T3.2 Flow matching in one dimension | E4 |
| T3.3 Training a flow field | E5 |
| T3.4 Diffusion, and converting sign and time conventions | None. Idea: convert the pi0 v4 convention to the openpi one with `t = 1 − τ` |

### M4. Modern imitation policies (9 h)

It joins M1 to M3 and introduces the last parts of a VLA: chunks and action tokens.

| Topic | Tested exercise |
|---|---|
| T4.1 Action chunking and temporal ensembling | E3. Ensembling has none |
| T4.2 ACT and Diffusion Policy | None. Use guided reading |
| T4.3 Action tokens: binning and FAST | E6. It covers compression only, not byte-pair encoding or learning |

### M5. From VLMs to VLAs (14 h)

It comes here because a VLA is a pretrained VLM plus the action heads from M3 and M4. **This module needs the most new exercise work.**

| Topic | Tested exercise |
|---|---|
| T5.1 CLIP, SigLIP and the VLM recipe | None. Idea: contrastive loss on toy embeddings |
| T5.2 The line from RT-1 to pi0.7 | None. Use a design-comparison quiz |
| T5.3 Co-training, LoRA, normalisation, knowledge insulation | None. Idea: a low-rank update of one linear layer |
| T5.4 Latency, two-speed systems, real-time chunking | None. Idea: a 76 ms delay with 20 ms steps gives a delay of 3 steps |
| T5.5 Does the robot follow the instruction? | None graded. Optional demo: [nano-vla-stack](https://huggingface.co/physicalai-bmi/nano-vla-stack) reports 94.0% success, and 22.8% with the instruction flipped (author-reported, not run here) |

nano-vla-stack reduces the instruction to a two-way choice. It shows the language question well, but it is not a VLA built on a language model.

### M6. World models and planning (13 h)

It comes before JEPA because the learner must first see why anyone wants a predictor. MPC also reuses knowledge from Robot Dynamics: the learned predictor replaces `f(x, u)`.

| Topic | Tested exercise |
|---|---|
| T6.1 Light RL: MDPs, values, policy gradient, actor-critic, and RL for VLAs | None. Idea: value iteration on a small grid |
| T6.2 Latent dynamics: Dreamer and TD-MPC2 | E11, dynamics-fitting part |
| T6.3 Model predictive control with CEM | E10 |
| T6.4 Planning from pixels to a goal image | E11 |

### M7. Self-supervised learning and JEPA (14 h)

It follows world models because JEPA answers one question about them: what should the latent space contain, and how do we stop it from becoming trivial?

| Topic | Tested exercise |
|---|---|
| T7.1 Energy-based models; joint-embedding, generative and JEPA designs | None |
| T7.2 Collapse, variance and covariance | E8 |
| T7.3 Stop-gradient, predictor and EMA targets | E9 |
| T7.4 Masked prediction: I-JEPA to V-JEPA 2.1 | None. Idea: build the context and target masks |
| T7.5 SIGReg, LeJEPA and LeWorldModel | None. Idea: test random 1D projections for normality |

### M8. JEPA for robots, hybrids and honest comparison (12 h)

It comes last because it needs all the other modules.

| Topic | Tested exercise |
|---|---|
| T8.1 Action-conditioned JEPA: V-JEPA 2-AC, DINO-WM, LeWorldModel | Partial: E11 uses a fixed PCA code, so it shows planning, not JEPA learning. Joining it with E8 is untested |
| T8.2 "Not collapsed" does not mean "useful for control" | None. Idea: a moving dot over a random background fixed for each episode, then add inverse dynamics |
| T8.3 Hybrids: VLA-JEPA and world-action models | None. Use guided reading |
| T8.4 Comparing policies, sequential tests, open problems | E13 |

**Capstone.** Extend E11: replace the PCA code with an encoder trained with E8's loss, plan with CEM, and report successes, trials and an interval. This must be prototyped first, because it has to train and plan inside the time limit.

## Open problems belong in the course, not in a footnote

The strongest closing lesson is that **good prediction is not good control**. One 2026 result proves that any regulariser looking only at the overall distribution of the features can be satisfied by an encoder that copies the background and ignores the robot, when the background differs between episodes ([H-JEPA](https://arxiv.org/abs/2610.06805)). In a related benchmark, a setup that solves its usual task at 98% succeeded in 3 of 1,200 trials when only small objects moved. Adding an inverse-dynamics loss raised success from 0.003 to 0.35 ([SLIM](https://arxiv.org/abs/2610.03137)).

Planning range is the second limit. One study found that latent planners rank actions reliably only 5-10 control steps ahead, while goals lie 16-53 steps away ([Planning Limits](https://arxiv.org/abs/2609.39235), read as an abstract).

For VLAs, the open problems are following language, surviving small scene changes, memory over long tasks, and cheap evaluation that predicts reality. The last one has partial answers. Matched simulation tracked real rankings with a correlation of 0.924 in [SIMPLER](https://arxiv.org/html/2405.05941) and about 0.9 in [PolaRiS](https://arxiv.org/pdf/2512.16881). In PolaRiS, almost all policies scored 90-95% on LIBERO while ranging from poor to good on real robots.

V-JEPA 2-AC deserves a lesson of its own on evidence. Its real-robot table used 10 trials per cell, sub-goal images supplied by people for pick-and-place, and a planning horizon of one step ([V-JEPA 2](https://arxiv.org/abs/2506.09985)). A later study, whose code Meta FAIR hosts, found that the public code computed the rollout loss incorrectly ([JEPA-WMs](https://arxiv.org/abs/2512.24497)). The successor's "+20% grasping" is 60% to 70% at equal planner settings and reaches 80% only with a longer horizon ([V-JEPA 2.1](https://arxiv.org/abs/2603.14482)).

## Recheck these before teaching them

| Item | Problem | Action |
|---|---|---|
| All pi1 facts | Only secondary sources; the maker's site refused access | Open the [blog](https://www.pi.website/blog/pi1) and [paper](https://www.pi.website/download/pi1.pdf) |
| "Gemini Robotics 2.5" | Could not be confirmed | Do not use |
| 13 December post claiming to have "solved JEPA" | No paper or code as of 24 December ([Turing Post](https://www.turingpost.com/p/jepa-world-models-2026)) | Do not teach as a result |
| CALVIN score above 5 on a community site | Impossible under the standard metric | Do not use |
| LeCun's 2022 paper | The [PDF](https://openreview.net/pdf?id=BZ5a1r-kVsf) was not opened | Check equations and the Mode-1/Mode-2 wording |
| Preprints 2609.39235, 2610.37219, 2612.22322, 2612.32755, 2612.33834, 2612.39254, 2612.39328 | Read as abstracts only; no independent confirmation | Read in full first |
| LeWorldModel success rates | Taken from a [later paper's table](https://arxiv.org/abs/2611.27173) | Check against the original figure |
| RoboArena, RoboCasa365 and RoboLab rankings | Live boards not checked, or sources disagree | Read each board on the day of writing |
| LIBERO-PRO per-model tables | Not readable | Use only the values in the notes |
| GR00T N1.7 and GR00T 2 | Conflicting release labels for N1.7; GR00T 2 unreleased at the last check | Check the [repository](https://github.com/NVIDIA/Isaac-GR00T) |
| Openness of ACT, RT-1, RT-2 and RDT-1B weights; BYOL licence | Not verified | Check the repositories |
| Formula details | Missing: FAST's DCT variant, the MPPI weights, Diffusion Policy horizons. ACT's text says L1 but its algorithm says MSE | Take them from the papers or code |
| Course facts | ETH lists 5 credits for 2026 and 6 for 2027; MIT's catalogue was unreachable; Imperial's JEPA course was seen only as a search extract | Confirm on official pages |
| Browser demos and WebGPU support | No demo was run; the support table is 13 months old | Test on target devices |
| Any benchmark number | Most papers were read through a summarising tool | Open the source before printing a number |

**Licences also limit reuse.** I-JEPA, V-JEPA 1, LeJEPA and JEPA-WMs are CC BY-NC 4.0, and RoboJEPA is CC BY-NC-SA 4.0 ([I-JEPA](https://github.com/facebookresearch/ijepa), [V-JEPA](https://github.com/facebookresearch/jepa), [LeJEPA](https://github.com/galilai-group/lejepa), [JEPA-WMs](https://github.com/facebookresearch/jepa-wms), [RoboJEPA](https://github.com/facebookresearch/robo_jepa)). EB-JEPA (Apache 2.0), LeWorldModel (MIT) and [DINO-WM](https://github.com/gaoyuezhou/dino_wm) (MIT) are safer bases for course labs.

## Conclusion

The durable content of this subject is a set of failure modes, not a set of models: errors compound, averages mislead, representations collapse, planners exploit their models, and small samples deceive. Each of these five has a small exercise or a published result behind it, and each will outlast the model names of 2026. Build the lessons around the failures and keep the model names in tables that are easy to update.

Module 5 decides the schedule. Prototype its exercises and the capstone before writing lessons, because the other gaps can be filled with reading and quizzes, while a VLA course without VLA practice would miss its purpose.
