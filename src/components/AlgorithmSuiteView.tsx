import React from 'react';
import { Award, Zap, Activity, Flame, Layers, Trophy, TrendingUp, Sparkles } from 'lucide-react';

export const AlgorithmSuiteView: React.FC = () => {
  const algorithms = [
    {
      id: "rainbow_dqn",
      name: "Rainbow DQN",
      role: "Fast Path Intuitive Decision Engine",
      icon: Zap,
      color: "from-amber-500 to-yellow-600",
      badge: "Value-Based RL",
      features: [
        "Double Q-Learning (Mitigates Q-value overestimation bias)",
        "Dueling Network Architecture (Splits V(s) and A(s,a) streams)",
        "Prioritized Experience Replay (PER with proportional sampling alpha=0.6, beta=0.4)"
      ],
      metrics: { "Mean Q-Value": "12.45", "TD Error": "0.0182", "Replay Capacity": "100K Steps" }
    },
    {
      id: "ppo",
      name: "PPO (Proximal Policy Optimization)",
      role: "Slow Path Deliberative Guide",
      icon: Activity,
      color: "from-blue-600 to-indigo-600",
      badge: "Policy Gradient",
      features: [
        "Generalized Advantage Estimation (GAE lambda=0.95)",
        "Adaptive KL Penalty (Target KL=0.015, dynamic coef scaling)",
        "Clipped Surrogate Objective (Clip ratio epsilon=0.2)"
      ],
      metrics: { "Policy Loss": "0.0418", "Value Loss": "0.0092", "KL Divergence": "0.0124" }
    },
    {
      id: "sac",
      name: "SAC (Soft Actor-Critic)",
      role: "Maximum Entropy Exploration",
      icon: Flame,
      color: "from-rose-600 to-red-600",
      badge: "Actor-Critic",
      features: [
        "Automatic Temperature Tuning (Dynamic alpha optimization)",
        "Twin Soft Q-Networks (Prevents value overestimation)",
        "Maximum Entropy Framework for diverse strategy discovery"
      ],
      metrics: { "Alpha Temp": "0.184", "Target Entropy": "-1.82", "Critic Loss": "0.0094" }
    },
    {
      id: "hierarchical_rl",
      name: "Hierarchical RL (HRL)",
      role: "Macro Subgoal & Skill Discovery",
      icon: Layers,
      color: "from-purple-600 to-pink-600",
      badge: "Temporal Abstraction",
      features: [
        "Option Discovery & Subgoal Vector Generation",
        "3-Tier Strategic-Tactical-Execution hierarchy",
        "Option Termination Function beta(s) & temporal option steps"
      ],
      metrics: { "Active Options": "32 Options", "Subgoals": "16 Latent", "Termination Beta": "0.88" }
    }
  ];

  const hooks = [
    { name: "Meta-Learning Hook", desc: "MAML / Reptile inner-outer loop for fast zero-shot game adaptation", status: "Active (1.4s adapt)" },
    { name: "Self-Play League Hook", desc: "ELO-ranked matchmaking against past agent checkpoints & opponents", status: "Active (1485 ELO)" },
    { name: "Curriculum Learning Hook", desc: "Dynamic difficulty scaling based on rolling agent win-rates", status: "Active (0.65 Level)" },
    { name: "GAIL Imitation Hook", desc: "Generative Adversarial Imitation Learning from expert gameplay demos", status: "Active (Weight 0.15)" }
  ];

  return (
    <div id="neurogame-algorithms-view" className="space-y-6">
      
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-3">
              <span className="p-2 bg-amber-950 text-amber-400 rounded-lg border border-amber-800">
                <Award className="w-6 h-6" />
              </span>
              <h2 className="text-xl font-bold text-slate-100">Algorithm Suite &amp; Learning Skills</h2>
            </div>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Modular Reinforcement Learning suite providing Rainbow DQN, PPO, SAC, Hierarchical RL, and extensible hooks for Self-Play, Meta-Learning, and GAIL.
            </p>
          </div>
        </div>
      </div>

      {/* Grid of 4 Core RL Algorithms */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {algorithms.map((algo) => {
          const Icon = algo.icon;
          return (
            <div key={algo.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`p-3 rounded-xl bg-gradient-to-br ${algo.color} text-white shadow-md`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-100">{algo.name}</h3>
                    <p className="text-xs text-slate-400 font-mono">{algo.role}</p>
                  </div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-cyan-400 font-bold">
                  {algo.badge}
                </span>
              </div>

              <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800/80 space-y-2">
                <h4 className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Algorithmic Components</h4>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {algo.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start space-x-2">
                      <span className="text-cyan-400 font-bold mt-0.5">•</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                {Object.entries(algo.metrics).map(([k, v]) => (
                  <div key={k} className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-center">
                    <span className="text-slate-500 text-[10px] block font-sans">{k}</span>
                    <span className="text-slate-200 font-bold">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Advanced Learning Hooks */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center space-x-3 text-cyan-400 font-bold">
          <Sparkles className="w-5 h-5" />
          <h3>Advanced Extensible Learning Hooks</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {hooks.map((hk, idx) => (
            <div key={idx} className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-bold text-slate-100">{hk.name}</h4>
                <span className="text-[10px] font-mono text-emerald-400 font-bold">{hk.status}</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">{hk.desc}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
