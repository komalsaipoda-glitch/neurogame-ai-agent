import React, { useState } from 'react';
import { Database, Clock, Network, Zap, Search, ShieldAlert, Cpu } from 'lucide-react';
import { MemoryData } from '../types';

interface MemoryProps {
  memoryData: MemoryData | null;
}

export const MemoryHierarchyView: React.FC<MemoryProps> = ({ memoryData }) => {
  const [activeLevel, setActiveLevel] = useState<number>(3);
  const [queryTerm, setQueryTerm] = useState<string>('BossEntity');

  const defaultKnowledgeGraph = memoryData?.level_3_semantic || {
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

  const filteredEdges = defaultKnowledgeGraph.edges.filter(
    e => e.source.toLowerCase().includes(queryTerm.toLowerCase()) || e.target.toLowerCase().includes(queryTerm.toLowerCase())
  );

  return (
    <div id="neurogame-memory-view" className="space-y-6">
      
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-3">
              <span className="p-2 bg-purple-950 text-purple-400 rounded-lg border border-purple-800">
                <Database className="w-6 h-6" />
              </span>
              <h2 className="text-xl font-bold text-slate-100">4-Level Memory Hierarchy (The Mind)</h2>
            </div>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Unified cognitive memory tiering across short-term Working Memory, vector-indexed Episodic Memory, Semantic Knowledge Graphs, and reflexive Procedural Memory.
            </p>
          </div>
        </div>

        {/* Level Navigation Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-800">
          
          {/* L1 */}
          <button
            onClick={() => setActiveLevel(1)}
            className={`p-4 rounded-xl border text-left transition-all duration-200 ${
              activeLevel === 1 ? 'bg-purple-950/80 border-purple-500 shadow-lg' : 'bg-slate-950/60 border-slate-800 hover:bg-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-900/60 text-purple-300 font-bold">
                LEVEL 1
              </span>
              <Clock className="w-4 h-4 text-purple-400" />
            </div>
            <h4 className="text-sm font-bold text-slate-100">Working Memory</h4>
            <p className="text-xs text-slate-400 mt-1">Rolling 5-min state buffer (3,000 frames)</p>
          </button>

          {/* L2 */}
          <button
            onClick={() => setActiveLevel(2)}
            className={`p-4 rounded-xl border text-left transition-all duration-200 ${
              activeLevel === 2 ? 'bg-cyan-950/80 border-cyan-500 shadow-lg' : 'bg-slate-950/60 border-slate-800 hover:bg-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-900/60 text-cyan-300 font-bold">
                LEVEL 2
              </span>
              <Cpu className="w-4 h-4 text-cyan-400" />
            </div>
            <h4 className="text-sm font-bold text-slate-100">Episodic Memory</h4>
            <p className="text-xs text-slate-400 mt-1">42.8K episodes (HNSW Index)</p>
          </button>

          {/* L3 */}
          <button
            onClick={() => setActiveLevel(3)}
            className={`p-4 rounded-xl border text-left transition-all duration-200 ${
              activeLevel === 3 ? 'bg-emerald-950/80 border-emerald-500 shadow-lg' : 'bg-slate-950/60 border-slate-800 hover:bg-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-900/60 text-emerald-300 font-bold">
                LEVEL 3
              </span>
              <Network className="w-4 h-4 text-emerald-400" />
            </div>
            <h4 className="text-sm font-bold text-slate-100">Semantic Memory</h4>
            <p className="text-xs text-slate-400 mt-1">Causal Knowledge Graph</p>
          </button>

          {/* L4 */}
          <button
            onClick={() => setActiveLevel(4)}
            className={`p-4 rounded-xl border text-left transition-all duration-200 ${
              activeLevel === 4 ? 'bg-amber-950/80 border-amber-500 shadow-lg' : 'bg-slate-950/60 border-slate-800 hover:bg-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-900/60 text-amber-300 font-bold">
                LEVEL 4
              </span>
              <Zap className="w-4 h-4 text-amber-400" />
            </div>
            <h4 className="text-sm font-bold text-slate-100">Procedural Memory</h4>
            <p className="text-xs text-slate-400 mt-1">Muscle Memory Reflexes (&lt;0.2ms)</p>
          </button>

        </div>
      </div>

      {/* Main Detail Panel depending on active level */}
      {activeLevel === 1 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex items-center space-x-3 text-purple-400 font-bold">
            <Clock className="w-5 h-5" />
            <h3>Level 1: Working Memory Buffer</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-slate-500 block">BUFFER WINDOW</span>
              <span className="text-slate-200 font-bold text-lg">300 Seconds (5 Min)</span>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-slate-500 block">BUFFERED FRAMES</span>
              <span className="text-purple-400 font-bold text-lg">3,000 States</span>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-slate-500 block">SAMPLING RATE</span>
              <span className="text-emerald-400 font-bold text-lg">10 Hz (100ms)</span>
            </div>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed bg-slate-950/60 p-4 rounded-xl border border-slate-800">
            Working Memory serves as the immediate temporal scratchpad. It maintains a FIFO queue of recent observations, actions, rewards, and 512-dimensional latent representations to feed the Memory LSTM-Transformer head for sequence prediction.
          </p>
        </div>
      )}

      {activeLevel === 2 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex items-center space-x-3 text-cyan-400 font-bold">
            <Cpu className="w-5 h-5" />
            <h3>Level 2: Episodic Memory (HNSW Indexing)</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 font-mono text-xs">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-slate-500 block">INDEXED EPISODES</span>
              <span className="text-cyan-400 font-bold text-lg">42,850</span>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-slate-500 block">INDEX CAPACITY</span>
              <span className="text-slate-300 font-bold text-lg">100,000</span>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-slate-500 block">HNSW M-NEIGHBORS</span>
              <span className="text-indigo-400 font-bold text-lg">16</span>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-slate-500 block">TOP-K RECALL LATENCY</span>
              <span className="text-emerald-400 font-bold text-lg">0.42 ms</span>
            </div>
          </div>
          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800">
            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">HNSW Vector Search Mechanics</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              When encountering an unfamiliar or critical game state, the agent generates a 512-d query vector and searches the HNSW graph index to recall similar historical situations, successful tactical plans, and high-reward trajectories in sub-millisecond time.
            </p>
          </div>
        </div>
      )}

      {activeLevel === 3 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3 text-emerald-400 font-bold">
              <Network className="w-5 h-5" />
              <h3>Level 3: Semantic Knowledge Graph</h3>
            </div>

            {/* Query Filter Input */}
            <div className="flex items-center space-x-2 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800 text-xs">
              <Search className="w-3.5 h-3.5 text-slate-500" />
              <input
                type="text"
                value={queryTerm}
                onChange={(e) => setQueryTerm(e.target.value)}
                placeholder="Query entity or rule..."
                className="bg-transparent text-slate-200 outline-none placeholder:text-slate-600 font-mono"
              />
            </div>
          </div>

          {/* Interactive Graph Node View */}
          <div className="bg-slate-950 rounded-xl p-6 border border-slate-800 space-y-4">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Discovered Causal Relations & Mechanics Nodes ({defaultKnowledgeGraph.nodes.length} entities)
            </h4>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {defaultKnowledgeGraph.nodes.map((node) => (
                <button
                  key={node.id}
                  onClick={() => setQueryTerm(node.id)}
                  className={`p-3 rounded-lg border text-left font-mono text-xs transition-all ${
                    queryTerm.toLowerCase() === node.id.toLowerCase()
                      ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="text-[10px] text-slate-500 uppercase block font-sans">{node.type}</span>
                  <span className="font-bold">{node.id}</span>
                </button>
              ))}
            </div>

            {/* Relations list */}
            <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-2">
              <span className="text-xs text-slate-500 font-mono block">Causal Edges Matching "{queryTerm}":</span>
              {filteredEdges.length > 0 ? (
                filteredEdges.map((edge, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs font-mono bg-slate-900 p-3 rounded-lg border border-slate-800/80">
                    <span className="text-cyan-400 font-bold">{edge.source}</span>
                    <span className="text-emerald-400 px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-800/50 text-[10px]">
                      -- {edge.relation} --&gt;
                    </span>
                    <span className="text-purple-400 font-bold">{edge.target}</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500 italic">No causal relations matching filter.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {activeLevel === 4 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex items-center space-x-3 text-amber-400 font-bold">
            <Zap className="w-5 h-5" />
            <h3>Level 4: Procedural Memory (Muscle Memory Reflexes)</h3>
          </div>
          
          <p className="text-xs text-slate-400 leading-relaxed bg-slate-950/60 p-4 rounded-xl border border-slate-800">
            Procedural Memory bypasses deep neural evaluation when frame-perfect reflexes are required. It evaluates compiled trigger rules directly in under 0.2ms.
          </p>

          <div className="space-y-3">
            {(memoryData?.level_4_procedural || []).map((reflex) => (
              <div key={reflex.id} className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-slate-100 font-bold text-sm">{reflex.name}</span>
                    <span className="text-[10px] bg-slate-900 px-2 py-0.5 rounded text-slate-400">{reflex.id}</span>
                  </div>
                  <p className="text-slate-400 font-sans text-xs">Trigger: <code className="text-amber-300">{reflex.trigger}</code></p>
                </div>
                <div className="flex items-center space-x-4 bg-slate-900 p-2.5 rounded-lg border border-slate-800/80 shrink-0">
                  <div>
                    <span className="text-slate-500 text-[10px] block font-sans">ACTION</span>
                    <span className="text-cyan-400 font-bold">{reflex.action}</span>
                  </div>
                  <span className="text-slate-700">|</span>
                  <div>
                    <span className="text-slate-500 text-[10px] block font-sans">LATENCY</span>
                    <span className="text-emerald-400 font-bold">{reflex.latency}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
