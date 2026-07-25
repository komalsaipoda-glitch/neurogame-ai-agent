import React, { useState } from 'react';
import { Eye, Box, Clock, Sparkles, Layers, Zap, Compass, CheckCircle2, Brain } from 'lucide-react';
import { ArchitectureHead } from '../types';

interface BrainProps {
  architectureData: {
    name: string;
    total_parameters: string;
    device: string;
    heads: ArchitectureHead[];
  } | null;
}

export const BrainArchitectureView: React.FC<BrainProps> = ({ architectureData }) => {
  const [selectedHead, setSelectedHead] = useState<string>("Fusion Layer");

  const headsList = [
    {
      id: "Vision Head",
      title: "ResNet-152 Vision Head",
      icon: Eye,
      color: "from-blue-600 to-indigo-600",
      description: "Extracts high-level spatial feature maps from 2D RGB screen frames. Uses 152 layers with bottleneck blocks & skip connections.",
      input: "[B, 3, 224, 224] RGB",
      output: "[B, 512] Feature Vector",
      details: ["4 ResNet Bottleneck Stages (64, 128, 256, 512 base channels)", "Adaptive Average Pooling layer to 1x1", "Conv2d 7x7 stride-2 stem with MaxPool"]
    },
    {
      id: "Spatial Head",
      title: "PointNet++ 3D Spatial Head",
      icon: Box,
      color: "from-cyan-600 to-teal-600",
      description: "Processes 3D point cloud game geometry (x, y, z, normals) for spatial entity awareness, obstacle bounding, and collision prediction.",
      input: "[B, 6, 1024] Point Cloud",
      output: "[B, 512] Spatial Latent",
      details: ["Set Abstraction (SA) modules for multi-scale grouping", "Conv1d MLPs with BatchNorm & ReLU", "Global Max Pooling across 1024 point cloud elements"]
    },
    {
      id: "Memory Head",
      title: "LSTM + Transformer Memory",
      icon: Clock,
      color: "from-purple-600 to-pink-600",
      description: "Captures both immediate frame-to-frame velocity and long-range game episode context through recurrent sequence memory.",
      input: "[B, Seq_Len, 512] Sequence",
      output: "[B, 512] Temporal Embedding",
      details: ["Single-layer Bidirectional LSTM for short-term frame alignment", "2-Layer Multi-Head Transformer Encoder", "LayerNorm + Residual projection"]
    },
    {
      id: "Self-Attention",
      title: "Multi-Head Self-Attention",
      icon: Sparkles,
      color: "from-amber-600 to-orange-600",
      description: "Dictates perceptual focus across Vision, Spatial, and Temporal feature streams, dynamic query weighting based on game urgency.",
      input: "[B, 3, 512] Modality Stack",
      output: "[B, 3, 512] Aligned Streams",
      details: ["8-head MultiheadAttention layer", "Softmax query-key product scaling", "Modality importance weighting"]
    },
    {
      id: "Fusion Layer",
      title: "Cross-Attention Fusion Layer",
      icon: Layers,
      color: "from-emerald-600 to-teal-600",
      description: "Combines Visual, Spatial, and Temporal modalities into a unified 512-dimensional state embedding using cross-attention gating.",
      input: "Vision + Spatial + Temporal",
      output: "[B, 512] Fused Latent",
      details: ["Temporal state acts as Query key", "Visual & Spatial vectors act as Value keys", "2-layer FeedForward network with GELU activation"]
    },
    {
      id: "Hierarchical Policy",
      title: "Hierarchical Policy Network",
      icon: Compass,
      color: "from-rose-600 to-red-600",
      description: "3-tier macro-micro control hierarchy splitting long-term Strategic subgoals, short-term Tactical options, and Execution motor primitives.",
      input: "[B, 512] Fused State",
      output: "Subgoals (16) + Options (32) + Actions (18)",
      details: ["Strategic Layer: Macro objective prediction", "Tactical Layer: Option selection conditioned on subgoal", "Execution Layer: Immediate frame-accurate control"]
    },
    {
      id: "Dual-Path Processor",
      title: "Dual-Path Decision Processor",
      icon: Zap,
      color: "from-yellow-500 to-amber-600",
      description: "Routes decision making dynamically: Fast Path (sub-2ms intuitive DQN reflex) vs Slow Path (deliberative MCTS planning).",
      input: "[B, 512] Latent Vector",
      output: "Fast Qs + Policy Prior + Value + Confidence",
      details: ["Intuitive Dueling Q-Network for instant reflex", "Slow Path Policy-Value guidance heads for MCTS", "Gating network predicting confidence score [0, 1]"]
    }
  ];

  const activeHeadObj = headsList.find(h => h.id === selectedHead) || headsList[4];

  return (
    <div id="neurogame-brain-view" className="space-y-6">
      
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-3">
              <span className="p-2 bg-blue-950 text-blue-400 rounded-lg border border-blue-800">
                <Brain className="w-6 h-6" />
              </span>
              <h2 className="text-xl font-bold text-slate-100">Neural Architecture (The Brain)</h2>
            </div>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Multi-Head Neural Network combining ResNet-152, PointNet++ 3D, LSTM-Transformer Memory, and Dual-Path Intuitive/Deliberative processing.
            </p>
          </div>
          <div className="flex items-center space-x-3 bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs font-mono">
            <div>
              <span className="text-slate-500 block">TOTAL PARAMS</span>
              <span className="text-cyan-400 font-bold text-sm">{architectureData?.total_parameters || '114.8M'}</span>
            </div>
            <span className="text-slate-700">|</span>
            <div>
              <span className="text-slate-500 block">DEVICE</span>
              <span className="text-emerald-400 font-bold text-sm">NVIDIA A100</span>
            </div>
          </div>
        </div>

        {/* Visual Architecture Flow Diagram */}
        <div className="mt-8 pt-6 border-t border-slate-800/80">
          <p className="text-xs font-semibold text-slate-400 tracking-wider uppercase mb-4">
            Click module to inspect neural pathways & tensor flow
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
            {headsList.map((head) => {
              const Icon = head.icon;
              const isSelected = selectedHead === head.id;
              return (
                <button
                  key={head.id}
                  onClick={() => setSelectedHead(head.id)}
                  className={`p-3 rounded-xl border text-left transition-all duration-200 relative group ${
                    isSelected
                      ? 'bg-slate-800 border-cyan-500 ring-2 ring-cyan-500/20 shadow-lg'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className={`p-2 rounded-lg w-fit bg-gradient-to-br ${head.color} text-white mb-2`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <h4 className="text-xs font-bold text-slate-200 line-clamp-1">{head.id}</h4>
                  <p className="text-[10px] text-slate-400 font-mono mt-1">{head.output}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Module Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Deep Dive */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex items-start justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center space-x-3">
              <div className={`p-3 rounded-xl bg-gradient-to-br ${activeHeadObj.color} text-white shadow-md`}>
                <activeHeadObj.icon className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">{activeHeadObj.title}</h3>
                <span className="text-xs font-mono text-cyan-400">Target Output: {activeHeadObj.output}</span>
              </div>
            </div>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed bg-slate-950/50 p-4 rounded-xl border border-slate-800/80">
            {activeHeadObj.description}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-xs">
              <span className="text-slate-500 block text-[10px] uppercase font-sans font-semibold mb-1">Input Tensor Spec</span>
              <span className="text-slate-200 font-bold">{activeHeadObj.input}</span>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-xs">
              <span className="text-slate-500 block text-[10px] uppercase font-sans font-semibold mb-1">Output Tensor Spec</span>
              <span className="text-cyan-400 font-bold">{activeHeadObj.output}</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Architectural Highlights</h4>
            <div className="space-y-2">
              {activeHeadObj.details.map((item, idx) => (
                <div key={idx} className="flex items-center space-x-2.5 text-xs text-slate-300 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/60">
                  <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col: Live Activation Heatmap Simulation */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-slate-200 flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span>Tensor Activation Map</span>
          </h3>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-center space-y-3">
            <p className="text-xs text-slate-400 font-mono">Live Saliency & Spatial Attention Grid</p>
            <div className="grid grid-cols-8 gap-1.5 p-2 bg-slate-900 rounded-lg border border-slate-800">
              {Array.from({ length: 32 }).map((_, i) => {
                const intensity = Math.sin(i * 0.7 + (activeHeadObj.title.length)) * 0.5 + 0.5;
                const bgStyle = intensity > 0.7 ? 'bg-cyan-500 shadow-sm shadow-cyan-500/50' : intensity > 0.4 ? 'bg-blue-600' : 'bg-slate-800';
                return (
                  <div
                    key={i}
                    className={`h-6 rounded ${bgStyle} transition-all duration-300 hover:scale-110 cursor-pointer`}
                    title={`Activation [${i}]: ${(intensity * 100).toFixed(1)}%`}
                  />
                );
              })}
            </div>
            <div className="flex justify-between text-[10px] text-slate-500 font-mono px-1">
              <span>Low Activation (0.0)</span>
              <span>Peak Activation (1.0)</span>
            </div>
          </div>

          <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Attention Entropy:</span>
              <span className="text-cyan-400 font-mono font-bold">0.241 nats</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Feature Sparsity:</span>
              <span className="text-emerald-400 font-mono font-bold">18.4%</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>LayerNorm Variance:</span>
              <span className="text-indigo-400 font-mono font-bold">1.002</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
