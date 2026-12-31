# Existing courses and learning paths for robot learning, VLA, JEPA and world models (state: 27 December 2026)

Confidence labels used below:
- **[official]**: read directly on the university's, project's or employer's own page.
- **[snippet]**: only a search-result extract of the official page was seen; the page itself refused the fetch (HTTP 403/404). Re-check before quoting.
- **[secondary]**: aggregator or third party only.

## Which university courses cover this?

### Takeaway
ETH 263-5911-00L "Robot Learning: From Fundamentals to Foundation Models" (Spring 2026, listed again for Spring 2027) is the closest match to the planned subject and is confirmed in the official catalogue. MIT has no single confirmed VLA or JEPA course; the cross-check has to combine 6.4210/6.4212 Robotic Manipulation (Fall 2026) with 6.S184 Flow Matching and Diffusion Models (January 2026). JEPA is only a named course topic at Imperial [snippet] and a single lecture at Stanford CS25.

### Cited Findings

**ETH Zurich (main reference)**
- Code 263-5911-00L, "Robot Learning: From Fundamentals to Foundation Models", Spring 2026, lecturer O. Mees, 5 ECTS, 3G + 2A hours per week [official] — [ETH catalogue, course unit](https://www.vvz.ethz.ch/Vorlesungsverzeichnis/lerneinheit.view?lerneinheitId=201901&semkez=2026S&ansicht=ALLE&lang=en)
- The Spring 2027 catalogue lists the same code, title and lecturer, now with 6 ECTS [official; the credit change was read on the search-results page only] — [ETH catalogue 2027S](https://www.vvz.ethz.ch/Vorlesungsverzeichnis/sucheLehrangebot.view?lang=en&search=on&semkez=2027S&lerneinheitstitel=robot&seite=0)
- Weekly lecture order, Spring 2026 [official] — [ETH CVG course page](https://cvg.ethz.ch/lectures/Robot-Learning/):
  1. Introduction to Robot Learning (16 Feb)
  2. Robot Control & MDPs (23 Feb)
  3. Imitation Learning (2 Mar)
  4. Reinforcement Learning I (9 Mar)
  5. Reinforcement Learning II (16 Mar)
  6. Generative Models (23 Mar)
  7. Sequence Modeling and Transformers (30 Mar)
  8. World Models (13 Apr)
  9. Generalist Robot Policies (27 Apr)
  10. Embodied Reasoning and Test-time Scaling (4 May)
  11. Frontier & Open Problem (11 May)
  12. Guest lectures (18 May)
- Prerequisites: solid linear algebra, calculus and probability; coursework in Python; prior machine learning and robotics "highly recommended" [official] — [ETH catalogue](https://www.vvz.ethz.ch/Vorlesungsverzeichnis/lerneinheit.view?lerneinheitId=201901&semkez=2026S&ansicht=ALLE&lang=en)
- 12 lecture videos are on the ETH video portal [snippet] — [ETH video portal](https://video.ethz.ch/lectures/d-infk/2026/spring/263-5911-00L). Homework code is public [official] — [course repository](https://github.com/mees-robot-learning-course/ethz-course-2026)
- Related ETH course on the learner's existing knowledge: 151-0851-00L Robot Dynamics, Autumn 2026, 4 ECTS, 2V + 2U, M. Hutter and S. Leutenegger [official] — [ETH catalogue 2026W](https://www.vvz.ethz.ch/Vorlesungsverzeichnis/sucheLehrangebot.view?lang=en&search=on&semkez=2026W&lerneinheitstitel=robot&seite=0)

**MIT**
- 6.4210 (undergraduate, 15 units) and 6.4212 (graduate, 12 units), "Robotic Manipulation", Fall 2026. Prerequisites: basic linear algebra, probability, algorithms and a basic understanding of neural networks (examples: 6.100A, 6.3900) [official] — [MIT course page](https://manipulation.csail.mit.edu/Fall2026/index.html)
- Fall 2026 lecture order [official, marked tentative by MIT; read from the page source] — [MIT schedule](https://manipulation.csail.mit.edu/Fall2026/schedule.html): Anatomy of a manipulation system; Overview of Robot Learning for Manipulation; Frames and transforms; Basic kinematics; Kinematics via optimization; Motion planning; Statics and grasping; Behavior cloning I-II; Reinforcement learning I-II; Model-based learning I-II; Control I-II; Perception I-II; TAMP + Agentic; project sessions.
- No lecture title names VLA or JEPA, but the lecture 2 slides mention VLAs, "WAMs", large behavior models and starting from a large pretrained model such as a VLM or world model [official slides, text extract only] — [MIT lecture 2 slides](https://slides.com/russtedrake/fall26-lec2)
- 6.S184 "Introduction to Flow Matching and Diffusion Models 2026"; slides dated 20-30 January 2026. Order: Flow and Diffusion Models; Flow Matching; Score Functions and Score Matching; Classifier-free Guidance; Latent Spaces and Neural Network Architectures; Discrete Diffusion. Labs: ODEs and SDEs; flow and score matching; diffusion transformer and VAEs. Prerequisites: linear algebra, multivariate calculus, basic probability, Python, some PyTorch [official] — [6.S184 2026](https://diffusion.csail.mit.edu/2026/index.html)
- The 2025 edition had a guest lecture "Generative Robotics" (Toyota Research); the 2026 list does not [official] — [6.S184 2025](https://diffusion.csail.mit.edu/2025/index.html)
- 6.8200 "Computational Sensorimotor Learning" covers RL, self-supervised, imitation and model-based learning. Latest page found is Spring 2024 [official] — [6.8200 page](https://pulkitag.github.io/6.8200). The registrar lists it as not offered in 2025-2026, prerequisite 6.3900 or 6.7900, 3-0-9 units [snippet] — [MIT registrar](https://student.mit.edu/catalog/m6d.html)
- Underactuated Robotics: latest linked offering Spring 2024 [official; no course code on the page] — [Underactuated Robotics](https://underactuated.csail.mit.edu/)

**Stanford**
- CS 224R Deep Reinforcement Learning, Spring 2026. Order: MDPs and imitation; policy gradients; actor-critic; off-policy actor-critic; Q-learning; offline RL; reward learning; RL for LLMs (preferences, reasoning); model-based RL; multi-task and goal-conditioned RL; meta-RL; hierarchical RL and IL; sim-to-real; RL for VLAs; frontiers. Prerequisites: CS229-level machine learning, deep learning (backpropagation, CNNs, transformers), PyTorch, basic MDPs [official] — [CS 224R](https://cs224r.stanford.edu/)
- CS25 Transformers United V6, Spring 2026, held "From Representation Learning to World Modeling through Joint Embedding Predictive Architectures" on 9 April (Hazel Nam, Lucas Maes), one week after "Overview of Transformers" [official] — [CS25](https://web.stanford.edu/class/cs25/index.html)

**UC Berkeley**
- CS 185/285 Deep RL. The live site is already the Spring 2027 edition: introduction; behavioral cloning (2 lectures); RL basics; policy gradients; actor-critic; value-based RL; Q-learning in practice; advanced policy gradients (2); variational inference; VI in RL; control as inference; LLM RL; model-based RL (2); offline RL (2); exploration; theory; multi-task RL; open problems [official] — [CS 185/285](https://rail.eecs.berkeley.edu/deeprlcourse/)
- Prerequisite CS189 or equivalent [official] — [syllabus](https://rail.eecs.berkeley.edu/deeprlcourse/syllabus/)

**CMU, UT Austin, NYU (nothing from 2026 found)**
- CMU 16-831 Introduction to Robot Learning: latest offering found is Fall 2025, with topic groups Introduction, ML/DL Refresher, Model-Free RL, Model-Based RL, Specialized Topics [snippet; the site returned 404 on 27 Dec 2026] — [16-831 Fall 2025](https://16-831.github.io/fall25/lectures)
- UT Austin CS391R Robot Learning: latest syllabus found is Fall 2023. Order: perception (2D, 3D, representation learning, multimodal, state estimation); decision making (model-free RL, model-based RL, imitation, offline RL, human-in-the-loop, meta-learning, TAMP); frontiers (attention architectures, language, sim-to-real) [official, old] — [CS391R Fall 2023](https://cs.utexas.edu/~yukez/cs391r_fall2023/syllabus.html)
- NYU "Deep Decision Making and Reinforcement Learning", 2024: supervised learning for decision making, then no-expert-data decisions, Q-learning, policy optimization, visual and temporal policy learning, world models, tree search, expert data revisited [official, old; no course code on the page] — [NYU lectures](https://nyu-robot-learning.github.io/deep-decision-making-2024/docs/lectures)

**Other 2026 courses with useful syllabi**
- Waterloo ECE 780T Topic 13 "Robot Learning", Fall 2026: intro; generative modeling I-II; imitation learning I-II (behavioral cloning, flow matching, diffusion policy); robot transformers and VLA I-II; MDPs and value-based methods; policy gradients; actor-critic; advanced policy optimization; MPC; adaptation and fine-tuning; world models and spatial representations; multi-agent; uncertainty and safety [official] — [Waterloo syllabus](https://uwaterloo.ca/electrical-computer-engineering/sites/default/files/uploads/documents/topics-in-control-robot-learning.pdf)
- Cornell CS 4756/5756 Robot Learning, Spring 2026: control; MDPs; deep learning tutorial; imitation; value functions to deep RL; MPC and dynamics learning; perception; visuomotor policies; then generative models and transformers near the end [official] — [Cornell](https://www.cs.cornell.edu/courses/cs4756/2026sp/)
- Georgia Tech CS 8803-VLM, Fall 2026: transformers; ViT/DINOv3; CLIP/SigLIP 2; Flamingo; LLaVA; ...; RT-2/MolmoAct2; GR00T N1; Diffusion Policy/VLASH; World Models/DreamZero [official] — [CS 8803-VLM](https://faculty.cc.gatech.edu/~zk15/teaching/AY2026_cs8803vlm_fall/index.html)
- KTH DD2600 Robot Learning and Embodied AI, Autumn 2026, 7.5 credits: fundamentals; learning to see; to map; to act (IL and RL); embodied AI with image-language-action models [official] — [KTH](https://www.kth.se/kurs-pm/DD2600/20262/11289?l=en)
- Imperial 70116 "World Models": names contrastive learning and "JEPA family methods" in a learning outcome; also covers planning and MPC, deep world models for embodied settings, model-based RL, VLA and latent actions. Assumes deep learning but introduces RL and generative modelling from first principles [snippet; academic year not confirmed] — [Imperial 70116](https://www.imperial.ac.uk/computing/current-students/courses/70116/)
- TUM Master-Seminar on World Models (IN2107, IN45153), summer 2026; requires machine and deep learning [official] — [TUM](https://www.cs.cit.tum.de/en/camp/teaching/seminars/master-seminar-on-world-models-ss-2026/)
- Penn CIS 6280 World Models, Fall 2026: reported hands-on work is building an environment, training a world model and learning a policy [secondary] — [Digg post](https://digg.com/ai/or6bjm47)

### Inferences
- Use ETH 263-5911-00L as the spine. Use MIT 6.4210/6.4212 to check the behavior cloning, RL, model-based learning and perception parts, and MIT 6.S184 to check the generative-model part.
- Do not claim that ETH or MIT teach JEPA by name: neither syllabus read here lists it.

### Gaps
- ETH's lecture 8 (World Models) and lecture 9 content was not opened, so whether JEPA appears inside them is unknown.
- MIT's registrar page returned 403 and the MIT bulletin 503, so 6.4210/6.4212 are confirmed on the course site, not the catalogue. MIT's Fall 2026 special-subject list was not reachable, so an unlisted 6.S course on VLA cannot be ruled out.
- 2026 offerings at CMU, UT Austin and NYU were not found; this does not prove that none ran.
- Imperial, Princeton (Data-Driven Robotics, Spring 2026) and Penn pages could not be read.

## Which open courses and tutorials cover it?

### Takeaway
The best open spine is the ETH homework and videos plus the "Robot Learning: A Tutorial" paper. The Hugging Face robotics course is unfinished: its reinforcement learning, imitation and foundation-model units are still "coming soon". For JEPA the only hands-on teaching resource found with small-compute examples is EB-JEPA.

### Cited Findings
- Hugging Face Robotics Course: units 0-2 (welcome, course introduction, classical robotics) are released; units 5-7 (RL, imitation learning, foundation models) are "Coming soon"; units 3-4 are absent from the table. Only basic Python is required; 30-45 minutes per unit; no certificate [official] — [HF course unit 0](https://huggingface.co/learn/robotics-course/en/unit0/1)
- "Robot Learning: A Tutorial" (Capuano, Pascal, Zouitine, Wolf, Aractingi; 14 October 2025, only v1) — [arXiv 2510.12403](https://arxiv.org/abs/2510.12403). Order: LeRobotDataset; classical robotics and its limits; RL (including real-world RL); imitation learning, opened by VAEs, diffusion and flow matching, then ACT, Diffusion Policy and async inference; generalist policies (VLMs for VLAs, π0, SmolVLA), with code examples — [arXiv HTML](https://arxiv.org/html/2510.12403)
- LeRobot ships VLA-JEPA: a Qwen3-VL backbone, a flow-matching DiT action head and a V-JEPA2 world model whose prediction loss is used in training only [official] — [LeRobot docs](https://huggingface.co/docs/lerobot/vla_jepa)
- EB-JEPA: three examples in rising difficulty: image JEPA (CIFAR-10), video JEPA (Moving MNIST), action-conditioned video JEPA with planning (Two Rooms). Each trains in up to a few hours on one GPU; defaults are tuned for H100; Apache-2.0 [official] — [eb_jepa repository](https://github.com/facebookresearch/eb_jepa)
- The EB-JEPA paper reports 91% CIFAR-10 probing accuracy and 97% planning success on Two Rooms [snippet] — [arXiv 2602.03604](https://arxiv.org/abs/2602.03604)
- "A Tutorial on World Models and Physical AI" (Il-Seok Oh, 11 June 2026) separates explicit world models (planning by rollout) from implicit ones [abstract read] — [arXiv 2606.12783](https://arxiv.org/abs/2606.12783)
- Datawhale "Learn World Models" (open, English available): definition; state estimation and dynamics (RSSM, Dreamer); planning (CEM-MPC, TD-MPC), with JEPA as an optional survey; diagnosis; debates; world action models for robot control — [Datawhale course](https://datawhalechina.github.io/learn-world-model/en/lectures/lecture-03-architecture-patterns/02-architectures-jepa-rwm-wam)
- Hugging Face Deep RL Course: about one chapter a week at 3-4 hours; free certificate at 80% of assignments; now in "low-maintenance state", with Unit 7 and the leaderboard broken [official] — [Deep RL course](https://huggingface.co/learn/deep-rl-course/en/unit0/introduction)
- Hugging Face Diffusion Course: four units of 6-8 hours each; needs good Python, deep learning and PyTorch [official] — [Diffusion course](https://huggingface.co/learn/diffusion-course/en/unit0/1)
- Underactuated Robotics textbook: places model-free policy search (ch. 20) and imitation learning (ch. 21) last, after dynamic programming, LQR, trajectory optimization and state estimation [official] — [Underactuated](https://underactuated.csail.mit.edu/)
- The main Robotic Manipulation notes have an RL chapter but no imitation chapter in the contents read — [Manipulation notes](https://manipulation.mit.edu/); the Fall 2026 lectures use separate behavior cloning and RL notes instead — [MIT schedule](https://manipulation.csail.mit.edu/Fall2026/schedule.html)

### Inferences
- No finished open course was found that goes from no deep learning to VLA and JEPA. This is the gap the planned subject could fill.

### Gaps
- LeCun's own NYU course material was not found for 2026.
- The body of the tutorial's VLA section was not read, only its headings.

## Which prerequisites must come first, and which can be left out?

### Takeaway
The learner's missing block is deep learning: neural networks and PyTorch, then transformers. Most robot learning courses assume it or give it one tutorial, so the new subject must teach it. Imitation learning, generative models and basic RL are taught inside the robot learning courses themselves.

### Cited Findings
- Assumed before entry: neural networks at MIT 6.4210 — [MIT](https://manipulation.csail.mit.edu/Fall2026/index.html); backpropagation, CNNs, transformers and PyTorch at Stanford CS 224R — [CS 224R](https://cs224r.stanford.edu/); neural network library skills at Cornell — [Cornell](https://www.cs.cornell.edu/courses/cs4756/2026sp/); transformers at Georgia Tech — [CS 8803-VLM](https://faculty.cc.gatech.edu/~zk15/teaching/AY2026_cs8803vlm_fall/index.html)
- ETH only "highly recommends" prior machine learning — [ETH catalogue](https://www.vvz.ethz.ch/Vorlesungsverzeichnis/lerneinheit.view?lerneinheitId=201901&semkez=2026S&ansicht=ALLE&lang=en) — and starts homework with a PyTorch and NumPy tutorial — [ETH course page](https://cvg.ethz.ch/lectures/Robot-Learning/)
- Taught inside the course: generative models and transformers at ETH (weeks 6-7) — [ETH course page](https://cvg.ethz.ch/lectures/Robot-Learning/); generative models at Waterloo (week 2) — [Waterloo](https://uwaterloo.ca/electrical-computer-engineering/sites/default/files/uploads/documents/topics-in-control-robot-learning.pdf)
- Order of the vision-language chain at Georgia Tech: transformers, vision encoders (ViT, DINOv3), alignment (CLIP, SigLIP 2), large VLMs, VLAs — [CS 8803-VLM](https://faculty.cc.gatech.edu/~zk15/teaching/AY2026_cs8803vlm_fall/index.html)
- A current model needs all of these at once: VLA-JEPA uses a VLM, a flow-matching transformer head, a ViT-style predictor and self-supervised video embeddings — [LeRobot docs](https://huggingface.co/docs/lerobot/vla_jepa)
- The LeRobot tutorial leaves out spatial algebra, an introduction to deep learning and deep treatments of RL, diffusion and flow matching, and points to other texts — [arXiv HTML](https://arxiv.org/html/2510.12403)

### Inferences
Suggested dependency table (my synthesis, not taken from one source):

| Block | Status | Needed for |
|---|---|---|
| Probability refresher (Gaussians, expectation, likelihood, KL) | Must; the learner profile does not list it, and ETH, MIT and Stanford all require it | Generative models, RL |
| MLPs, backpropagation, optimisation, PyTorch | Must, first | Everything |
| Behavior cloning, distribution shift, DAgger | Must, early | ACT, Diffusion Policy, VLA |
| CNN basics | Short | Visual encoders |
| Attention, transformers, ViT | Must | ACT, VLM, VLA, JEPA |
| VAE, then flow matching (diffusion alongside) | Must | Action heads, latent spaces |
| CLIP/SigLIP and the VLM recipe | Must, short | VLA |
| Self-supervised learning (contrastive, masked, collapse, EMA) | Must | JEPA |
| MDPs, policy gradient, actor-critic at concept level | Must, light | World models, RL post-training of VLAs |
| Latent dynamics and MPC/CEM planning | Must | Action-conditioned JEPA |

Can be left out or made optional: RL theory, exploration theory, meta-RL, multi-agent RL, control as inference, discrete diffusion, SDE theory beyond intuition, full LLM pretraining, web and GUI agents, classical SLAM and TAMP. Kinematics, dynamics and basic control are already known; only a bridge to action spaces is needed.

### Gaps
- No source measured which prerequisites learners actually need; this rests on course designs.

## Which topic orders are shared, where do they differ, and how many hours?

### Takeaway
All the robot learning courses read teach imitation learning before VLA, and those that reach generalist policies put them after generative models and transformers. The main disagreement is whether RL comes before generative models (ETH, Cornell, LeRobot tutorial) or after VLA (Waterloo).

### Cited Findings

| Course | Imitation vs RL | Generative models and transformers | VLA | World models |
|---|---|---|---|---|
| [ETH, Spring 2026](https://cvg.ethz.ch/lectures/Robot-Learning/) | IL wk 3, RL wk 4-5 | wk 6-7 | wk 9 | wk 8, before VLA |
| [Waterloo, Fall 2026](https://uwaterloo.ca/electrical-computer-engineering/sites/default/files/uploads/documents/topics-in-control-robot-learning.pdf) | IL wk 3, RL wk 5-6 | generative wk 2 | wk 4 | wk 9 |
| [MIT 6.4210, Fall 2026](https://manipulation.csail.mit.edu/Fall2026/schedule.html) | BC then RL | not a lecture title | overview in lecture 2 | "Model-based learning", after RL |
| [Cornell, Spring 2026](https://www.cs.cornell.edu/courses/cs4756/2026sp/) | IL then RL | last weeks | not named | "Dynamics learning", mid-course |
| [LeRobot tutorial, Oct 2025](https://arxiv.org/html/2510.12403) | RL then IL | inside IL chapter | last chapter | none |
| [Georgia Tech VLM, Fall 2026](https://faculty.cc.gatech.edu/~zk15/teaching/AY2026_cs8803vlm_fall/index.html) | none | transformers first | wk 12-13 | after VLA |
| [Stanford CS 224R, Spring 2026](https://cs224r.stanford.edu/) | IL then RL | assumed | RL for VLAs, near the end | model-based RL wk 6 |

Time allotted:
- ETH: 5 ECTS, 3 + 2 contact hours a week, 12 lecture weeks — [ETH catalogue](https://www.vvz.ethz.ch/Vorlesungsverzeichnis/lerneinheit.view?lerneinheitId=201901&semkez=2026S&ansicht=ALLE&lang=en), [course page](https://cvg.ethz.ch/lectures/Robot-Learning/)
- MIT: 12 units (6.4212) or 15 units (6.4210), two 90-minute lectures a week — [MIT](https://manipulation.csail.mit.edu/Fall2026/index.html)
- KTH: 7.5 credits, 12 lectures of 2 x 45 minutes, 3 labs, 1 project — [KTH](https://www.kth.se/kurs-pm/DD2600/20262/11289?l=en)
- Imperial: 7 weeks at 4 hours a week [snippet] — [Imperial](https://www.imperial.ac.uk/computing/current-students/courses/70116/)

### Inferences
- Total workload, by the usual conventions (about 30 hours per ECTS at ETH; one MIT unit is about one hour a week over a term of about 14 weeks; neither convention was checked here): ETH about 150 hours, MIT about 170-210 hours. A learner without deep learning needs extra time on top.
- A safe order: neural networks, behavior cloning, transformers and ViT, generative models and flow matching, modern imitation policies (ACT, Diffusion Policy), VLM to VLA, light RL, latent world models, self-supervised learning to JEPA, action-conditioned JEPA with planning, combined models and evaluation. It keeps the shared order, and gives JEPA its own block after self-supervised learning.
- Teaching behavior cloning right after the first neural network gives an early robot result. ETH's third homework does this with a small MSE policy.

### Gaps
- No course read here publishes hours per topic.

## What assignments and projects do they use, and what do job adverts ask for?

### Takeaway
Courses pair a few coding assignments with an open-ended project; ETH grades policies automatically by success rate. Job adverts ask for Python and PyTorch, imitation learning, one modern policy family and proof on a real robot or simulator.

### Cited Findings

**Assessment**
- ETH: homework 40%, final group project 40%, paper presentation 20% — [ETH catalogue](https://www.vvz.ethz.ch/Vorlesungsverzeichnis/lerneinheit.view?lerneinheitId=201901&semkez=2026S&ansicht=ALLE&lang=en). Homeworks: PyTorch and NumPy; robot control and MDPs; imitation learning; RL — [ETH course page](https://cvg.ethz.ch/lectures/Robot-Learning/)
- ETH homework 3 (simulated SO-101 arm, MuJoCo): record teleoperated demos, train an MSE policy, repair it with DAgger under a shifted obstacle distribution, then design a goal-conditioned multi-cube policy. Success of 85% or more earns full points on exercises 1-2; the target size is under 1M parameters — [homework 3](https://github.com/mees-robot-learning-course/ethz-course-2026/tree/main/hw3_imitation_learning)
- ETH homework 4: policy and value iteration on a gridworld, DQN on CartPole, PPO and SAC on an SO100 arm — [homework 4](https://github.com/mees-robot-learning-course/ethz-course-2026/tree/main/hw4_reinforcement_learning)
- MIT 6.4212: midterms 45%, project items 50%, assignments 5% — [MIT](https://manipulation.csail.mit.edu/Fall2026/index.html). Problem sets include behavior cloning, RL and control — [MIT schedule](https://manipulation.csail.mit.edu/Fall2026/schedule.html)
- Stanford CS 224R: homework 40%, project 35%, exam 25% — [CS 224R](https://cs224r.stanford.edu/)
- Berkeley CS 185/285 (Spring 2027): five homeworks 50%, project 20%, exam 20%, retakeable mini-quiz after each lecture 10% — [Berkeley](https://rail.eecs.berkeley.edu/deeprlcourse/syllabus/)
- Waterloo: homework 30%, midterm 20%, project 35%, paper presentation 10%, participation 5% — [Waterloo](https://uwaterloo.ca/electrical-computer-engineering/sites/default/files/uploads/documents/topics-in-control-robot-learning.pdf)
- Cornell opens with a NumPy and PyTorch assignment used as a prerequisite check — [Cornell](https://www.cs.cornell.edu/courses/cs4756/2026sp/)

**Job adverts (small sample, not a survey)**
- Applied Intuition, Robot Learning Engineer, Manipulation (Sunnyvale, posted 22 Sept 2026). Required: training or fine-tuning a manipulation policy and deploying it on a physical robot; Python and PyTorch; imitation learning plus one of VLA, diffusion policy or action-chunking transformer; kinematics, coordinate frames, camera calibration; diagnosing failures by controlled experiments. Preferred: ROS 2, LeRobot, Isaac or MuJoCo, Jetson inference, RL post-training [official job board] — [advert](https://jobs.generalcatalyst.com/companies/applied-intuition/jobs/94283530-robot-learning-engineer-manipulation)
- Laplacian Robotics, VLA/Robot Learning Engineer (South Korea, posted 21 Aug 2026). Required: 3-5 years in robot learning, manipulation policy or VLA; large-scale training in PyTorch; training and evaluating policies on real robots or simulators. Preferred: π0 or GR00T research, demonstration datasets, sim-to-real [official] — [advert](https://apply.workable.com/laplacian/jobs/view/4CDE5565C2.md)
- 1X, Research Engineer, World Models: turning world models into a policy by visual MPC, and fast sampling [snippet, date unknown] — [advert](https://ats.rippling.com/1x/jobs/7f271c6c-51c1-4e33-a914-817ef2b6e7bd)
- Meta FAIR, Research Engineer, Robotics World Modelling: the only advert found that names JEPA, next to model-based RL and MPC [snippet; reported as August 2025, so old] — [advert](https://www.themuse.com/jobs/meta/research-engineer-robotics-world-modelling-fair)

### Inferences
- VLA and imitation skills have clearer job demand than JEPA in this sample; JEPA is a research-facing topic.
- Exercises that fit a browser course without a GPU: small MLP behavior cloning with a success-rate check, DAgger, one-dimensional flow matching, attention by hand in numpy, collapse in a toy JEPA, CEM planning in a 2D world. VLA fine-tuning and full JEPA training need an outside GPU.

### Gaps
- No advert confirmed as posted in December 2026 was found, and two of the four could only be read as search extracts.
- Deadlines, team sizes and rubrics of the ETH final project were not found.
