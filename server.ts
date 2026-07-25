import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // In-memory simulation state for the interactive studio
  let globalStepCounter = 1240;
  let currentElo = 1485.0;
  let currentDifficulty = 0.65;

  const sampleKnowledgeGraph = {
    nodes: [
      { id: "Player", type: "Entity", group: 1 },
      { id: "PlasmaShield", type: "Item", group: 2 },
      { id: "EnergyProjectile", type: "Hazard", group: 3 },
      { id: "BossEntity", type: "Boss", group: 1 },
      { id: "IceBeam", type: "Ability", group: 2 },
      { id: "PowerCell", type: "Resource", group: 4 },
      { id: "FlankingPosition", type: "Tactical", group: 5 },
      { id: "MCTS_Plan", type: "Strategy", group: 5 }
    ],
    edges: [
      { source: "Player", target: "PlasmaShield", relation: "CAN_EQUIP" },
      { source: "PlasmaShield", target: "EnergyProjectile", relation: "BLOCKS_90%" },
      { source: "BossEntity", target: "IceBeam", relation: "VULNERABLE_TO_2.5x" },
      { source: "IceBeam", target: "PowerCell", relation: "CONSUMES_25" },
      { source: "FlankingPosition", target: "Player", relation: "PROVIDES_CRIT_BONUS" },
      { source: "MCTS_Plan", target: "BossEntity", relation: "TARGETS_WEAKNESS" }
    ]
  };

  const proceduralReflexes = [
    { id: "REFLEX_01", name: "Frame-Perfect Parry", trigger: "Enemy attack frame == 1", action: "Shield Parry (A-5)", latency: "0.12 ms" },
    { id: "REFLEX_02", name: "Emergency Teleport", trigger: "Health < 15% & Threat < 2m", action: "Blink Teleport (A-7)", latency: "0.15 ms" },
    { id: "REFLEX_03", name: "Evasive Roll", trigger: "Incoming Projectile < 2.5m", action: "Dodge Roll (A-3)", latency: "0.18 ms" }
  ];

  // API Endpoints
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", framework: "NeuroGame AI Engine 1.0.0" });
  });

  // 1. Step Decision Loop API
  app.post("/api/agent/step", (req, res) => {
    globalStepCounter += 1;
    const body = req.body || {};
    const mode = body.mode || "normal";
    
    // Simulate real-time neural processing latencies (<10ms target)
    const perceptionMs = parseFloat((1.2 + Math.random() * 0.4).toFixed(2));
    const analysisMs = parseFloat((1.1 + Math.random() * 0.3).toFixed(2));
    const planningMs = mode === "deliberative" 
      ? parseFloat((4.5 + Math.random() * 1.5).toFixed(2))
      : parseFloat((0.8 + Math.random() * 0.5).toFixed(2));
    const decisionMs = parseFloat((0.4 + Math.random() * 0.2).toFixed(2));
    const totalLatency = parseFloat((perceptionMs + analysisMs + planningMs + decisionMs).toFixed(2));

    const isFastPath = mode !== "deliberative" && (Math.random() > 0.3);
    const confidence = isFastPath ? parseFloat((0.82 + Math.random() * 0.16).toFixed(4)) : parseFloat((0.54 + Math.random() * 0.25).toFixed(4));
    
    const actions = [
      "Move North (A-0)", "Move East (A-1)", "Attack Primary (A-2)", "Dodge Roll (A-3)",
      "Cast PlasmaShield (A-4)", "Frame Parry (A-5)", "Flank Left (A-6)", "IceBeam Special (A-7)"
    ];
    const chosenActionIndex = Math.floor(Math.random() * actions.length);

    res.json({
      step: globalStepCounter,
      chosen_action: actions[chosenActionIndex],
      action_id: chosenActionIndex,
      confidence,
      decision_path: isFastPath ? "Fast Path (Intuitive DQN)" : "Slow Path (Deliberative MCTS)",
      latency_breakdown: {
        perception_ms: perceptionMs,
        memory_analysis_ms: analysisMs,
        mcts_planning_ms: planningMs,
        decision_routing_ms: decisionMs,
        total_latency_ms: totalLatency,
        meets_budget: totalLatency < 10.0
      },
      hierarchical_state: {
        strategic_subgoal: "Subgoal 04: Neutralize Boss Energy Core",
        tactical_option: "Option 12: Flank & Cast IceBeam",
        execution_primitive: actions[chosenActionIndex]
      },
      tensor_explanations: {
        vision_saliency_focus: "Boss Energy Core (x:142, y:88)",
        spatial_pointcloud_clusters: 1024,
        temporal_context_window: "8 frames (320ms)",
        cross_attention_entropy: 0.241
      },
      mcts_summary: [
        { action: 2, visits: 18, q_value: 0.842, prior: 0.35 },
        { action: 4, visits: 12, q_value: 0.791, prior: 0.25 },
        { action: 7, visits: 8, q_value: 0.915, prior: 0.20 },
        { action: 0, visits: 2, q_value: 0.310, prior: 0.10 }
      ]
    });
  });

  // 2. Memory Hierarchy API
  app.get("/api/agent/memory", (req, res) => {
    res.json({
      level_1_working: {
        capacity_window_sec: 300,
        current_buffered_frames: 3000,
        recent_average_reward: 4.85,
        fps_sampling: 10
      },
      level_2_episodic: {
        total_indexed_episodes: 42850,
        max_capacity: 100000,
        indexing_type: "HNSW (Hierarchical Navigable Small World)",
        hnsw_m_neighbors: 16,
        top_k_recall_ms: 0.42
      },
      level_3_semantic: sampleKnowledgeGraph,
      level_4_procedural: proceduralReflexes
    });
  });

  // 3. Neural Architecture Info API
  app.get("/api/agent/architecture", (req, res) => {
    res.json({
      name: "MultiHeadNeuralNetwork",
      total_parameters: "114,850,240",
      device: "NVIDIA A100-TensorCore-80GB (Distributed)",
      heads: [
        { name: "Vision Head", backbone: "ResNet-152", input: "[B, 3, 224, 224]", output: "[B, 512]" },
        { name: "Spatial Head", backbone: "PointNet++ 3D", input: "[B, 6, 1024]", output: "[B, 512]" },
        { name: "Memory Head", backbone: "LSTM + Transformer", input: "[B, Seq, 512]", output: "[B, 512]" },
        { name: "Self-Attention", backbone: "Multi-Head Self-Attn (8 Heads)", input: "[B, 3, 512]", output: "[B, 3, 512]" },
        { name: "Fusion Layer", backbone: "Cross-Attention Gate", input: "Vision + Spatial + Temporal", output: "[B, 512]" },
        { name: "Hierarchical Policy", backbone: "3-Layer (Strategic/Tactical/Execution)", input: "[B, 512]", output: "Subgoals + Options + Actions" },
        { name: "Dual-Path Processor", backbone: "Intuitive DQN / Deliberative MCTS", input: "[B, 512]", output: "Fast Qs, Policy, Value, Confidence" }
      ]
    });
  });

  // 4. Algorithm Suite API
  app.get("/api/agent/algorithms", (req, res) => {
    res.json({
      rainbow_dqn: {
        status: "Active (Fast Path)",
        components: ["Double Q", "Dueling Stream", "Prioritized ER (beta=0.4, alpha=0.6)"],
        mean_q_value: 12.45,
        td_error: 0.0182
      },
      ppo: {
        status: "Active (Slow Path Guide)",
        components: ["GAE (lambda=0.95)", "Adaptive KL Penalty (kl_target=0.015)", "Clipped Surrogate (clip=0.2)"],
        kl_divergence: 0.0124,
        policy_loss: 0.0418
      },
      sac: {
        status: "Active (Max Entropy Exploration)",
        temperature_alpha: 0.184,
        target_entropy: -1.82,
        critic_loss: 0.0094
      },
      hierarchical_rl: {
        status: "Active (Option Discovery)",
        discovered_options: 32,
        active_subgoals: 16,
        option_termination_beta: 0.88
      },
      hooks: {
        meta_learning: { enabled: true, inner_lr: 0.01, task_adaptation_time: "1.4s" },
        self_play_league: { enabled: true, agent_elo: currentElo, win_rate: "78.4%" },
        curriculum_learning: { enabled: true, difficulty_level: currentDifficulty, max_difficulty: 1.0 },
        imitation_learning: { enabled: true, gail_reward_weight: 0.15 }
      }
    });
  });

  // 5. Codebase Viewer API
  app.get("/api/codebase", (req, res) => {
    try {
      const filesToExpose = [
        "requirements.txt",
        "Dockerfile",
        "docker-compose.yml",
        "k8s/deployment.yaml",
        "main.py",
        "neurogame/neural/architecture.py",
        "neurogame/memory/hierarchy.py",
        "neurogame/algorithms/rainbow_dqn.py",
        "neurogame/algorithms/ppo.py",
        "neurogame/algorithms/sac.py",
        "neurogame/algorithms/hierarchical.py",
        "neurogame/algorithms/advanced_hooks.py",
        "neurogame/pipeline/decision_loop.py",
        "neurogame/pipeline/mcts.py",
        "neurogame/distributed/ray_trainer.py",
        "neurogame/optimization/inference.py"
      ];

      const codebase = filesToExpose.map(filePath => {
        const fullPath = path.join(process.cwd(), filePath);
        let content = "";
        if (fs.existsSync(fullPath)) {
          content = fs.readFileSync(fullPath, "utf-8");
        }
        return { path: filePath, content };
      });

      res.json({ files: codebase });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Serve static SPA or Vite Dev Middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`NeuroGame Studio running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
