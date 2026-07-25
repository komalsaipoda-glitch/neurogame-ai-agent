import React from 'react';
import { Cpu, Brain, Database, GitMerge, Award, Gauge, Code2, Activity, Gamepad2 } from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  fps: number;
  lastLatency: number;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, fps, lastLatency }) => {
  const navItems = [
    { id: 'arena', label: '0. Minecraft AI NPC', icon: Gamepad2 },
    { id: 'brain', label: '1. Neural Brain', icon: Brain },
    { id: 'memory', label: '2. Memory System', icon: Database },
    { id: 'pipeline', label: '3. Decision Pipeline', icon: GitMerge },
    { id: 'algorithms', label: '4. Algorithm Suite', icon: Award },
    { id: 'benchmark', label: '5. <10ms Latency', icon: Gauge },
    { id: 'codebase', label: '6. Python Codebase', icon: Code2 },
  ];

  return (
    <header id="neurogame-header" className="bg-slate-900 border-b border-slate-800 text-slate-100 sticky top-0 z-50 backdrop-blur-md bg-opacity-95">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Identity */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-600 rounded flex items-center justify-center border border-blue-400 shadow-[0_0_15px_rgba(37,99,235,0.4)] shrink-0">
              <span className="text-white font-bold text-lg uppercase tracking-tighter">NG</span>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-base tracking-tight text-white uppercase">
                  NeuroGame <span className="text-blue-400">Core</span>
                </span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-blue-950/80 border border-blue-800 text-blue-300 uppercase">
                  v2.0.84
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-mono tracking-wider uppercase">Elite AI Agent Engine</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav id="neurogame-nav-tabs" className="hidden lg:flex items-center space-x-1 bg-slate-950/60 p-1 rounded-xl border border-slate-800">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-btn-${item.id}`}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-950'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Live Engine Telemetry Pill */}
          <div className="flex items-center space-x-4">
            <div className="hidden sm:flex items-center space-x-3 text-xs bg-slate-950/80 px-3 py-1.5 rounded-lg border border-slate-800/80 font-mono">
              <div className="flex items-center space-x-1.5 text-emerald-400">
                <Activity className="w-3.5 h-3.5 animate-pulse" />
                <span>RAY 2.0+ CLUSTER</span>
              </div>
              <span className="text-slate-600">|</span>
              <div className="flex items-center space-x-1 text-slate-300">
                <span className="text-slate-400">FPS:</span>
                <span className="font-bold text-cyan-400">{fps}</span>
              </div>
              <span className="text-slate-600">|</span>
              <div className="flex items-center space-x-1 text-slate-300">
                <span className="text-slate-400">LATENCY:</span>
                <span className={`font-bold ${lastLatency < 10 ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {lastLatency} ms
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* Mobile Navigation Tabs */}
        <div className="lg:hidden flex space-x-1 overflow-x-auto pb-2 border-t border-slate-800/60 pt-2 text-xs">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md whitespace-nowrap ${
                  isActive ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
