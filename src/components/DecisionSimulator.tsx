import React, { useState } from 'react';
import { GitMerge, Play, RefreshCw, Zap, ShieldCheck, Cpu, ArrowRight } from 'lucide-react';
import { StepResult } from '../types';

interface PipelineProps {
  lastStep: StepResult | null;
  onTriggerStep: (mode: string) => void;
  isLoading: boolean;
}

export const DecisionSimulator: React.FC<PipelineProps> = ({ lastStep, onTriggerStep, isLoading }) => {
  const [activeMode, setActiveMode] = useState<string>('normal');

  const stepsList = [
    { num: 1, title: 'Perceive', desc: 'Parse RGB Frames (224x224), 3D Point Cloud (1024), & Telemetry', latency: lastStep?.latency_breakdown.perception_ms || 1.2 },
    { num: 2, title: 'Analyze', desc: 'Query 4-Level Memory Hierarchy & estimate state values', latency: lastStep?.latency_breakdown.memory_analysis_ms || 1.1 },
    { num: 3, title: 'Plan', desc: 'Simulate option candidates via Neural MCTS Tree Search', latency: lastStep?.latency_breakdown.mcts_planning_ms || 3.4 },
    { num: 4, title: 'Decide', desc: 'Route decision: Fast Path DQN vs Slow Path Deliberative MCTS', latency: lastStep?.latency_breakdown.decision_routing_ms || 0.4 },
    { num: 5, title: 'Learn', desc: 'Log episode to working/episodic memory & update value estimates', latency: 0.1 }
  ];

  return (
    <div id="neurogame-pipeline-view" className="space-y-6">
      
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-3">
              <span className="p-2 bg-indigo-950 text-indigo-400 rounded-lg border border-indigo-800">
                <GitMerge className="w-6 h-6" />
              </span>
              <h2 className="text-xl font-bold text-slate-100">5-Step Cognition Decision Loop Simulator</h2>
            </div>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Perceive -&gt; Analyze -&gt; Plan -&gt; Decide -&gt; Learn pipeline with real-time confidence gating and &lt;10ms latency budget.
            </p>
          </div>

          {/* Action Trigger Buttons */}
          <div className="flex items-center space-x-3">
            <button
              id="trigger-normal-step-btn"
              onClick={() => onTriggerStep('normal')}
              disabled={isLoading}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-xs shadow-lg shadow-cyan-950/50 transition-all disabled:opacity-50"
            >
              {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              <span>Run Step (Fast Path)</span>
            </button>

            <button
              id="trigger-deliberative-step-btn"
              onClick={() => onTriggerStep('deliberative')}
              disabled={isLoading}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs shadow-md transition-all disabled:opacity-50"
            >
              <Cpu className="w-4 h-4 text-purple-400" />
              <span>Run Step (Deliberative MCTS)</span>
            </button>
          </div>
        </div>

        {/* Pipeline 5-Step Timeline Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-6 pt-6 border-t border-slate-800">
          {stepsList.map((st) => (
            <div key={st.num} className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 space-y-2 relative">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-cyan-400 font-bold">
                  STEP 0{st.num}
                </span>
                <span className="text-[10px] font-mono text-emerald-400 font-bold">
                  {st.latency} ms
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-100">{st.title}</h4>
              <p className="text-[11px] text-slate-400 leading-snug">{st.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Decision Output & MCTS Tree Panel */}
      {lastStep && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left 2 Cols: Step Output & Explanations */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <span className="text-xs font-mono text-slate-500 block">SIMULATED STEP #{lastStep.step}</span>
                <h3 className="text-lg font-bold text-slate-100 mt-0.5">Decision Output &amp; Hierarchical Intent</h3>
              </div>
              <div className="text-right">
                <span className="text-xs font-mono text-slate-500 block">TOTAL LATENCY</span>
                <span className={`text-base font-mono font-bold ${lastStep.latency_breakdown.meets_budget ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {lastStep.latency_breakdown.total_latency_ms} ms (&lt;10ms Budget)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-sans">CHOSEN ACTION</span>
                <span className="text-cyan-400 font-bold text-base mt-1 block">{lastStep.chosen_action}</span>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-sans">DECISION ROUTE</span>
                <span className="text-purple-400 font-bold text-sm mt-1 block">{lastStep.decision_path}</span>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-sans">CONFIDENCE SCORE</span>
                <span className="text-emerald-400 font-bold text-base mt-1 block">{(lastStep.confidence * 100).toFixed(1)}%</span>
              </div>
            </div>

            {/* Hierarchical Policy Breakdown */}
            <div className="bg-slate-950/80 p-5 rounded-xl border border-slate-800 space-y-3">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">3-Layer Hierarchical Policy State</h4>
              <div className="space-y-2 text-xs font-mono">
                <div className="flex items-center space-x-2 text-slate-300 bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                  <span className="text-rose-400 font-bold shrink-0">1. Strategic Layer:</span>
                  <span>{lastStep.hierarchical_state.strategic_subgoal}</span>
                </div>
                <div className="flex items-center space-x-2 text-slate-300 bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                  <span className="text-amber-400 font-bold shrink-0">2. Tactical Layer:</span>
                  <span>{lastStep.hierarchical_state.tactical_option}</span>
                </div>
                <div className="flex items-center space-x-2 text-slate-300 bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                  <span className="text-emerald-400 font-bold shrink-0">3. Execution Primitive:</span>
                  <span>{lastStep.hierarchical_state.execution_primitive}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Col: MCTS Simulation Tree Inspector */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center space-x-2">
              <Cpu className="w-4 h-4 text-purple-400" />
              <span>MCTS Simulation Candidates</span>
            </h3>

            <p className="text-xs text-slate-400 font-mono">
              PUCT Search Visits &amp; Evaluated State Q-Values
            </p>

            <div className="space-y-2.5">
              {lastStep.mcts_summary.map((node, idx) => (
                <div key={idx} className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono text-xs space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-cyan-400 font-bold">Action ID {node.action}</span>
                    <span className="text-slate-400 text-[10px]">{node.visits} PUCT Visits</span>
                  </div>
                  <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-blue-600 to-cyan-400 h-full rounded-full"
                      style={{ width: `${Math.min(100, (node.visits / 20) * 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>Q-Value: <span className="text-slate-300 font-bold">{node.q_value}</span></span>
                    <span>Policy Prior: <span className="text-slate-300 font-bold">{node.prior}</span></span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
