import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { LiveGameArena } from './components/MinecraftNpcArena';
import { BrainArchitectureView } from './components/BrainArchitectureView';
import { MemoryHierarchyView } from './components/MemoryHierarchyView';
import { DecisionSimulator } from './components/DecisionSimulator';
import { AlgorithmSuiteView } from './components/AlgorithmSuiteView';
import { BenchmarkView } from './components/BenchmarkView';
import { CodebaseExplorer } from './components/CodebaseExplorer';
import { StepResult, MemoryData, ArchitectureHead, CodeFile } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('arena');
  const [fps, setFps] = useState<number>(120);
  const [lastLatency, setLastLatency] = useState<number>(4.82);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // API Data State
  const [lastStep, setLastStep] = useState<StepResult | null>(null);
  const [memoryData, setMemoryData] = useState<MemoryData | null>(null);
  const [architectureData, setArchitectureData] = useState<{
    name: string;
    total_parameters: string;
    device: string;
    heads: ArchitectureHead[];
  } | null>(null);
  const [codebaseFiles, setCodebaseFiles] = useState<CodeFile[]>([]);

  // Fetch initial memory and architecture state from Express backend
  useEffect(() => {
    fetch('/api/agent/memory')
      .then(res => res.json())
      .then(data => setMemoryData(data))
      .catch(() => {});

    fetch('/api/agent/architecture')
      .then(res => res.json())
      .then(data => setArchitectureData(data))
      .catch(() => {});

    fetch('/api/codebase')
      .then(res => res.json())
      .then(data => setCodebaseFiles(data.files || []))
      .catch(() => {});

    // Initial step execution
    handleTriggerStep('normal');
  }, []);

  const handleTriggerStep = (mode: string = 'normal') => {
    setIsLoading(true);
    fetch('/api/agent/step', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode })
    })
      .then(res => res.json())
      .then((data: StepResult) => {
        setLastStep(data);
        setLastLatency(data.latency_breakdown.total_latency_ms);
        setFps(Math.round(1000 / data.latency_breakdown.total_latency_ms));
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased selection:bg-cyan-500 selection:text-slate-950">
      
      {/* Sleek Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        fps={fps}
        lastLatency={lastLatency}
      />

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'arena' && (
          <LiveGameArena />
        )}

        {activeTab === 'brain' && (
          <BrainArchitectureView architectureData={architectureData} />
        )}

        {activeTab === 'memory' && (
          <MemoryHierarchyView memoryData={memoryData} />
        )}

        {activeTab === 'pipeline' && (
          <DecisionSimulator
            lastStep={lastStep}
            onTriggerStep={handleTriggerStep}
            isLoading={isLoading}
          />
        )}

        {activeTab === 'algorithms' && (
          <AlgorithmSuiteView />
        )}

        {activeTab === 'benchmark' && (
          <BenchmarkView />
        )}

        {activeTab === 'codebase' && (
          <CodebaseExplorer files={codebaseFiles} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-500 font-mono">
        <p>NeuroGame AI Game Agent Engine • PyTorch 2.0+ • Ray 2.0+ • Gymnasium 0.28+</p>
      </footer>

    </div>
  );
}
