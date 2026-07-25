import React, { useState } from 'react';
import { Code2, Copy, Check, FileCode, Folder, ChevronRight, Terminal } from 'lucide-react';
import { CodeFile } from '../types';

interface CodeProps {
  files: CodeFile[];
}

export const CodebaseExplorer: React.FC<CodeProps> = ({ files }) => {
  const [selectedFile, setSelectedFile] = useState<string>(
    files[5]?.path || "neurogame/neural/architecture.py"
  );
  const [copied, setCopied] = useState<boolean>(false);

  const activeObj = files.find(f => f.path === selectedFile) || files[0];

  const copyToClipboard = () => {
    if (activeObj?.content) {
      navigator.clipboard.writeText(activeObj.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div id="neurogame-codebase-view" className="space-y-6">
      
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-3">
              <span className="p-2 bg-blue-950 text-blue-400 rounded-lg border border-blue-800">
                <Code2 className="w-6 h-6" />
              </span>
              <h2 className="text-xl font-bold text-slate-100">Modular Python Codebase Explorer</h2>
            </div>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Inspect production-grade Python 3.10+ files implementing PyTorch 2.0+ MultiHeadNeuralNetwork, Memory Hierarchy, Rainbow DQN, PPO, SAC, and Ray Distributed Trainer.
            </p>
          </div>
        </div>
      </div>

      {/* Main File Explorer Container */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl min-h-[600px]">
        
        {/* Left Col: File Tree */}
        <div className="lg:col-span-1 bg-slate-950 rounded-xl p-3 border border-slate-800/80 space-y-2 font-mono text-xs overflow-y-auto max-h-[650px]">
          <div className="flex items-center space-x-2 text-slate-400 px-2 py-1 font-semibold text-[11px] uppercase tracking-wider">
            <Folder className="w-3.5 h-3.5 text-cyan-400" />
            <span>Project Workspace</span>
          </div>

          <div className="space-y-1">
            {files.map((file) => {
              const isSelected = selectedFile === file.path;
              return (
                <button
                  key={file.path}
                  onClick={() => setSelectedFile(file.path)}
                  className={`w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-left transition-all ${
                    isSelected
                      ? 'bg-cyan-950 text-cyan-300 font-bold border border-cyan-800/60'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                  }`}
                >
                  <FileCode className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-cyan-400' : 'text-slate-500'}`} />
                  <span className="truncate">{file.path}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 3 Cols: Code Viewer */}
        <div className="lg:col-span-3 bg-slate-950 rounded-xl border border-slate-800/80 flex flex-col overflow-hidden">
          
          {/* File Action Bar */}
          <div className="flex items-center justify-between px-4 py-3 bg-slate-900/90 border-b border-slate-800 text-xs font-mono">
            <div className="flex items-center space-x-2 text-slate-300">
              <Terminal className="w-4 h-4 text-cyan-400" />
              <span className="font-bold">{activeObj?.path || selectedFile}</span>
            </div>

            <button
              onClick={copyToClipboard}
              className="flex items-center space-x-1.5 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs transition-all border border-slate-700"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Code' : 'Copy Code'}</span>
            </button>
          </div>

          {/* Code Textarea / Display */}
          <div className="p-4 overflow-x-auto font-mono text-xs leading-relaxed text-slate-300 bg-slate-950 max-h-[600px] overflow-y-auto">
            <pre className="whitespace-pre">{activeObj?.content || "# File content loading..."}</pre>
          </div>

        </div>

      </div>

    </div>
  );
};
