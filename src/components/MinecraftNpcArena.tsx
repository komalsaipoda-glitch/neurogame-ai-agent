import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Gamepad2, Play, Pause, RotateCcw, Zap, Brain, Activity,
  Sparkles, ShieldAlert, Cpu, Trophy, UserCheck, Bot, Sun, Moon,
  Box, Terminal, Heart, Flame, Compass, Send, CheckCircle2, Circle, Clock, Volume2, VolumeX
} from 'lucide-react';
import {
  VoxelCell, BlockType, Entity, GoalStep, BLOCK_METADATA,
  generateDefaultWorld, generateDefaultEntities, findAStarPath, generateGoalPlan
} from './MinecraftEngine';

// Sound Synthesizer using Web Audio API for Minecraft-style retro sounds
const playMinecraftSound = (type: 'mine' | 'craft' | 'eat' | 'creeper' | 'pickup' | 'walk') => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'mine') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } else if (type === 'craft') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(660, ctx.currentTime + 0.08);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.16);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.24);
      osc.start();
      osc.stop(ctx.currentTime + 0.24);
    } else if (type === 'pickup') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } else if (type === 'creeper') {
      // Noise buffer for Creeper hiss
      const bufferSize = ctx.sampleRate * 0.2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.3, ctx.currentTime);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      noise.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start();
    } else if (type === 'walk') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(100, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(50, ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.05);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    }
  } catch (e) {
    // Audio context fallback
  }
};

export const LiveGameArena: React.FC = () => {
  // World State
  const [grid, setGrid] = useState<VoxelCell[][]>(generateDefaultWorld(10));
  const [entities, setEntities] = useState<Entity[]>(generateDefaultEntities());
  const [isNight, setIsNight] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // NPC Steve AI State
  const [npcPos, setNpcPos] = useState<{ x: number; y: number }>({ x: 4, y: 5 });
  const [health, setHealth] = useState<number>(10);
  const [hunger, setHunger] = useState<number>(8);
  const [equippedItem, setEquippedItem] = useState<string>('Iron Pickaxe ⛏️');

  // Inventory State
  const [inventory, setInventory] = useState<Record<string, number>>({
    'Wood Log': 4,
    'Cobblestone': 8,
    'Iron Ore': 2,
    'Diamond': 1,
    'Cooked Porkchop': 3,
    'Crafting Table': 1
  });

  // Goal & AI Planning State
  const [userPrompt, setUserPrompt] = useState<string>('');
  const [activeGoalTitle, setActiveGoalTitle] = useState<string>('Mine Diamonds & Craft Gear');
  const [planSteps, setPlanSteps] = useState<GoalStep[]>(generateGoalPlan('diamond'));
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [thoughtLog, setThoughtLog] = useState<string>(
    '🤖 [Steve AI]: Voxel World loaded. Scanning 360° surroundings for Diamond Ores and wood resources...'
  );
  const [actionHistory, setActionHistory] = useState<string[]>([
    'Steve AI initialized at position (x:4, y:5).',
    'A* Pathfinding engine active. Grid resolution: 10x10 voxels.'
  ]);

  // Autonomous Simulation Loop
  const [isSimulating, setIsSimulating] = useState<boolean>(true);
  const [simSpeedMs, setSimSpeedMs] = useState<number>(1200);
  const [targetPath, setTargetPath] = useState<{ x: number; y: number }[]>([]);
  const [hoveredCell, setHoveredCell] = useState<VoxelCell | null>(null);

  // Trigger sound effect helper
  const triggerSound = (type: 'mine' | 'craft' | 'eat' | 'creeper' | 'pickup' | 'walk') => {
    if (soundEnabled) playMinecraftSound(type);
  };

  // Step the AI NPC simulation one tick forward
  const stepSimulation = useCallback(() => {
    // 1. Check current plan status
    let currentStep = planSteps[activeStepIdx];
    if (!currentStep) {
      // Loop or restart goals
      setActiveStepIdx(0);
      currentStep = planSteps[0];
    }

    // Find nearest target based on step
    let targetX = npcPos.x;
    let targetY = npcPos.y;

    if (currentStep.task.toLowerCase().includes('wood')) {
      targetX = 2; targetY = 1;
    } else if (currentStep.task.toLowerCase().includes('diamond')) {
      targetX = 3; targetY = 8;
    } else if (currentStep.task.toLowerCase().includes('crafting') || currentStep.task.toLowerCase().includes('table')) {
      targetX = 3; targetY = 3;
    } else if (currentStep.task.toLowerCase().includes('creeper') || currentStep.task.toLowerCase().includes('mob')) {
      targetX = 2; targetY = 8;
    } else if (currentStep.task.toLowerCase().includes('iron')) {
      targetX = 8; targetY = 5;
    } else {
      // Wandering randomly nearby
      const dx = Math.floor(Math.random() * 3) - 1;
      const dy = Math.floor(Math.random() * 3) - 1;
      targetX = Math.max(0, Math.min(9, npcPos.x + dx));
      targetY = Math.max(0, Math.min(9, npcPos.y + dy));
    }

    // Calculate A* path to target
    const path = findAStarPath(npcPos.x, npcPos.y, targetX, targetY, grid);
    setTargetPath(path);

    if (path.length > 1) {
      // Move to next step in path
      const nextStep = path[1];
      setNpcPos({ x: nextStep.x, y: nextStep.y });
      triggerSound('walk');

      setThoughtLog(
        `🤖 [Steve AI]: Executing A* step to (x:${nextStep.x}, y:${nextStep.y}) for goal: "${currentStep.task}".`
      );
    } else {
      // Arrived at target block! Execute action (Harvest/Craft/Attack)
      const currentCell = grid[targetY][targetX];

      if (currentCell.block !== 'GRASS' && currentCell.block !== 'AIR') {
        const drop = BLOCK_METADATA[currentCell.block]?.drops || 'Resource';
        triggerSound('mine');

        // Update inventory
        setInventory(prev => ({
          ...prev,
          [drop]: (prev[drop] || 0) + 1
        }));

        // Mine block -> replace with Grass or Dirt
        const newGrid = [...grid];
        newGrid[targetY] = [...newGrid[targetY]];
        newGrid[targetY][targetX] = {
          ...currentCell,
          block: 'GRASS'
        };
        setGrid(newGrid);

        triggerSound('pickup');

        const logMsg = `⛏️ [Steve AI]: Mined ${BLOCK_METADATA[currentCell.block]?.name} at (x:${targetX}, y:${targetY})! +1 ${drop}`;
        setThoughtLog(logMsg);
        setActionHistory(prev => [logMsg, ...prev.slice(0, 15)]);
      } else {
        const logMsg = `✨ [Steve AI]: Completed sub-task "${currentStep.task}" at target coordinates.`;
        setThoughtLog(logMsg);
      }

      // Mark current step completed and move to next
      setPlanSteps(prev =>
        prev.map((s, idx) => (idx === activeStepIdx ? { ...s, status: 'completed' } : s))
      );
      setActiveStepIdx(prev => (prev + 1) % planSteps.length);
    }

    // Move mobs randomly
    setEntities(prevEntities =>
      prevEntities.map(ent => {
        if (ent.type === 'NPC') return { ...ent, x: npcPos.x, y: npcPos.y };

        const mDx = Math.floor(Math.random() * 3) - 1;
        const mDy = Math.floor(Math.random() * 3) - 1;
        return {
          ...ent,
          x: Math.max(0, Math.min(9, ent.x + mDx)),
          y: Math.max(0, Math.min(9, ent.y + mDy))
        };
      })
    );
  }, [grid, npcPos, planSteps, activeStepIdx]);

  // Simulation timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isSimulating) {
      interval = setInterval(() => {
        stepSimulation();
      }, simSpeedMs);
    }
    return () => clearInterval(interval);
  }, [isSimulating, simSpeedMs, stepSimulation]);

  // Handle Natural Language Goal Prompt submission
  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userPrompt.trim()) return;

    const newPlan = generateGoalPlan(userPrompt);
    setPlanSteps(newPlan);
    setActiveStepIdx(0);
    setActiveGoalTitle(userPrompt);
    setThoughtLog(`🧠 [LLM Planner]: Decomposed prompt "${userPrompt}" into ${newPlan.length} autonomous Minecraft tasks.`);
    setActionHistory(prev => [`New directive assigned: "${userPrompt}"`, ...prev]);
    setUserPrompt('');
    triggerSound('craft');
  };

  // Click on tile to order NPC or mine manually
  const handleTileClick = (cell: VoxelCell) => {
    setNpcPos({ x: cell.x, y: cell.y });
    const path = findAStarPath(npcPos.x, npcPos.y, cell.x, cell.y, grid);
    setTargetPath(path);
    triggerSound('walk');
    setThoughtLog(`👤 [User Command]: Directed Steve AI to tile (x:${cell.x}, y:${cell.y}). Block: ${BLOCK_METADATA[cell.block]?.name}`);
  };

  // Reset World
  const handleResetWorld = () => {
    setGrid(generateDefaultWorld(10));
    setEntities(generateDefaultEntities());
    setNpcPos({ x: 4, y: 5 });
    setHealth(10);
    setHunger(8);
    setPlanSteps(generateGoalPlan('diamond'));
    setActiveStepIdx(0);
    setThoughtLog('🤖 [Steve AI]: World reset to default Minecraft seed.');
    triggerSound('craft');
  };

  return (
    <div id="minecraft-npc-arena-view" className="space-y-6">
      
      {/* Top Banner Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          <div className="flex items-center space-x-3">
            <span className="p-2.5 bg-emerald-950 text-emerald-400 rounded-xl border border-emerald-800 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
              <Box className="w-6 h-6" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                Minecraft Autonomous AI NPC Agent
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-400 border border-amber-800 uppercase font-bold">
                  VOXEL WORLD SIMULATOR
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                Watch Steve AI navigate 3D Voxel environments using A* pathfinding, mine resources, avoid hostile mobs, craft equipment, and speak via live LLM goal decomposition!
              </p>
            </div>
          </div>

          {/* Interactive Control Toolbar */}
          <div className="flex flex-wrap items-center gap-3">
            
            {/* Auto Play / Pause Toggle */}
            <button
              id="mc-play-pause-btn"
              onClick={() => setIsSimulating(!isSimulating)}
              className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl font-semibold text-xs shadow-lg transition-all ${
                isSimulating
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {isSimulating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isSimulating ? 'Pause NPC' : 'Run NPC'}</span>
            </button>

            {/* Step 1 Tick */}
            <button
              id="mc-step-btn"
              onClick={stepSimulation}
              className="flex items-center space-x-1.5 px-3 py-2.5 rounded-xl bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-800 text-xs font-semibold transition-all"
            >
              <Zap className="w-4 h-4 text-cyan-400" />
              <span>Step Tick</span>
            </button>

            {/* Day / Night Toggle */}
            <button
              id="mc-daynight-btn"
              onClick={() => setIsNight(!isNight)}
              className={`flex items-center space-x-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                isNight
                  ? 'bg-indigo-950 text-indigo-300 border-indigo-700'
                  : 'bg-amber-950 text-amber-300 border-amber-700'
              }`}
            >
              {isNight ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-400" />}
              <span>{isNight ? 'Night Time' : 'Day Time'}</span>
            </button>

            {/* Reset World */}
            <button
              id="mc-reset-btn"
              onClick={handleResetWorld}
              className="flex items-center space-x-2 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Seed</span>
            </button>

            {/* Sound Toggle */}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
              title="Toggle Web Audio"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>

          </div>

        </div>
      </div>

      {/* Main Grid Layout: Left 8 Cols (Voxel Grid Canvas & HUD), Right 4 Cols (NPC Thought & Inventory) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Minecraft Voxel World Canvas */}
        <div className="lg:col-span-8 space-y-4">
          
          <div className={`border rounded-2xl p-5 shadow-2xl transition-all ${
            isNight ? 'bg-slate-950 border-indigo-900/60' : 'bg-slate-900 border-slate-800'
          }`}>
            
            {/* Minecraft HUD Bar (Health Hearts, Hunger, Tool Equipped) */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/90 p-3 rounded-xl border border-slate-800 font-mono text-xs mb-4">
              
              {/* Health Hearts */}
              <div className="flex items-center space-x-1">
                <span className="text-slate-400 font-bold text-[10px] mr-1">HEALTH:</span>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`w-4 h-4 ${
                      i < health / 2 ? 'text-rose-500 fill-rose-500' : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>

              {/* Hunger Meat */}
              <div className="flex items-center space-x-1">
                <span className="text-slate-400 font-bold text-[10px] mr-1">HUNGER:</span>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Flame
                    key={i}
                    className={`w-4 h-4 ${
                      i < hunger / 2 ? 'text-amber-500 fill-amber-500' : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>

              {/* Tool Equipped */}
              <div className="flex items-center space-x-2">
                <span className="text-slate-400 font-bold text-[10px]">HANDS:</span>
                <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-amber-300 font-bold">
                  {equippedItem}
                </span>
              </div>

              {/* Position */}
              <div className="flex items-center space-x-1 text-cyan-400 font-bold">
                <Compass className="w-3.5 h-3.5" />
                <span>({npcPos.x}, {npcPos.y})</span>
              </div>

            </div>

            {/* Interactive 10x10 Voxel World Grid Canvas */}
            <div className="relative flex justify-center py-2">
              <div className={`grid grid-cols-10 grid-rows-10 gap-1 p-3 rounded-xl border-4 shadow-inner ${
                isNight ? 'bg-slate-950 border-indigo-900' : 'bg-slate-950 border-slate-800'
              }`}>
                {grid.map((row, rIdx) =>
                  row.map((cell, cIdx) => {
                    const isNpcHere = npcPos.x === cIdx && npcPos.y === rIdx;
                    const entityOnCell = entities.find(e => e.x === cIdx && e.y === rIdx && e.type !== 'NPC');
                    const isInAStarPath = targetPath.some(p => p.x === cIdx && p.y === rIdx);
                    const blockMeta = BLOCK_METADATA[cell.block];

                    return (
                      <div
                        key={`${cIdx}-${rIdx}`}
                        onClick={() => handleTileClick(cell)}
                        onMouseEnter={() => setHoveredCell(cell)}
                        onMouseLeave={() => setHoveredCell(null)}
                        className={`relative w-9 h-9 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center cursor-pointer transition-all border ${
                          isInAStarPath
                            ? 'ring-2 ring-cyan-400 border-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.5)]'
                            : 'border-slate-800/60 hover:border-slate-400'
                        }`}
                        style={{
                          backgroundColor: isNight ? '#0f172a' : blockMeta.color + '22',
                          borderColor: blockMeta.color + '66'
                        }}
                      >
                        {/* Block Voxel Icon */}
                        <span className="text-lg sm:text-2xl select-none drop-shadow">
                          {blockMeta.icon}
                        </span>

                        {/* Hostile or Passive Mobs */}
                        {entityOnCell && (
                          <div className="absolute inset-0 flex items-center justify-center z-10 bg-rose-950/60 rounded-lg animate-pulse">
                            <span className="text-lg">
                              {entityOnCell.type === 'CREEPER' ? '🧨' : entityOnCell.type === 'ZOMBIE' ? '🧟' : '🐄'}
                            </span>
                          </div>
                        )}

                        {/* Steve AI Avatar & Floating Speech Bubble */}
                        {isNpcHere && (
                          <div className="absolute inset-0 flex items-center justify-center z-20 bg-blue-600/90 rounded-lg ring-4 ring-cyan-400 shadow-[0_0_15px_#06b6d4]">
                            <span className="text-xl animate-bounce">🤖</span>

                            {/* Floating Speech Bubble */}
                            <div className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap bg-slate-900 text-slate-100 text-[10px] font-mono px-2 py-1 rounded-md border border-cyan-500 shadow-xl z-30 pointer-events-none">
                              Steve AI (Active)
                            </div>
                          </div>
                        )}

                        {/* Coordinates overlay on cell corner */}
                        <span className="absolute bottom-0.5 right-1 text-[8px] font-mono text-slate-500 select-none">
                          {cIdx},{rIdx}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Voxel Tile Hover Inspector */}
            <div className="mt-3 bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">
                INSPECTED VOXEL: {hoveredCell ? `${BLOCK_METADATA[hoveredCell.block]?.name} (${hoveredCell.x}, ${hoveredCell.y})` : 'Hover over any tile'}
              </span>
              <span className="text-cyan-400 font-bold">
                {hoveredCell ? `Hardness: ${BLOCK_METADATA[hoveredCell.block]?.hardness} | Drops: ${BLOCK_METADATA[hoveredCell.block]?.drops}` : 'Grid 10x10'}
              </span>
            </div>

          </div>

          {/* Prompt Directives Form (Natural Language LLM Task Input) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <div className="flex items-center space-x-2 text-slate-200 font-bold text-sm">
              <Terminal className="w-4 h-4 text-cyan-400" />
              <span>Direct Minecraft NPC (Natural Language Goal)</span>
            </div>

            <form onSubmit={handlePromptSubmit} className="flex gap-2">
              <input
                type="text"
                value={userPrompt}
                onChange={e => setUserPrompt(e.target.value)}
                placeholder="e.g. Mine diamonds, craft stone pickaxe, fight creeper..."
                className="flex-1 bg-slate-950 text-slate-100 placeholder-slate-500 text-xs font-mono px-3.5 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                className="px-4 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Assign Task</span>
              </button>
            </form>

            {/* Quick Prompt Chips */}
            <div className="flex flex-wrap gap-2 text-[11px] font-mono">
              <button
                onClick={() => setUserPrompt('Mine 3 diamonds & craft diamond sword')}
                className="px-2.5 py-1 bg-slate-950 hover:bg-slate-800 text-cyan-300 border border-slate-800 rounded-lg transition-all"
              >
                💎 Mine Diamonds
              </button>
              <button
                onClick={() => setUserPrompt('Defend base against hostile Creeper')}
                className="px-2.5 py-1 bg-slate-950 hover:bg-slate-800 text-emerald-300 border border-slate-800 rounded-lg transition-all"
              >
                🧨 Kill Creeper
              </button>
              <button
                onClick={() => setUserPrompt('Harvest wood logs and craft workbench')}
                className="px-2.5 py-1 bg-slate-950 hover:bg-slate-800 text-amber-300 border border-slate-800 rounded-lg transition-all"
              >
                🪵 Craft Workbench
              </button>
              <button
                onClick={() => setUserPrompt('Hunt cow entity for raw food source')}
                className="px-2.5 py-1 bg-slate-950 hover:bg-slate-800 text-rose-300 border border-slate-800 rounded-lg transition-all"
              >
                🐄 Hunt Food
              </button>
            </div>
          </div>

        </div>

        {/* Right Column: AI Monologue Speech, Inventory Grid & Action Plan */}
        <div className="lg:col-span-4 space-y-4">
          
          {/* Live NPC Thought Monologue Stream */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between text-slate-200 font-bold text-sm">
              <div className="flex items-center space-x-2">
                <Brain className="w-4 h-4 text-cyan-400" />
                <span>NPC Agent Speech Stream</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                A* PATHFINDING
              </span>
            </div>

            <div className="bg-slate-950 p-3.5 rounded-xl border border-cyan-900/60 font-mono text-xs space-y-2">
              <p className="text-slate-200 leading-relaxed italic">
                "{thoughtLog}"
              </p>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
                <span>GOAL ASSIGNED:</span>
                <span className="text-amber-300 font-bold truncate max-w-[180px]">{activeGoalTitle}</span>
              </div>
            </div>
          </div>

          {/* Goal Planning Hierarchy Tree */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between text-slate-200 font-bold text-sm">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Autonomous Task Breakdown</span>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 font-bold">{planSteps.length} Steps</span>
            </div>

            <div className="space-y-2 font-mono text-xs max-h-48 overflow-y-auto">
              {planSteps.map((step, idx) => (
                <div
                  key={step.id}
                  className={`p-2.5 rounded-xl border transition-all flex items-center space-x-2.5 ${
                    idx === activeStepIdx
                      ? 'bg-cyan-950/80 border-cyan-500 text-cyan-200 shadow-sm'
                      : step.status === 'completed'
                      ? 'bg-slate-950/50 border-slate-800 text-slate-500'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {step.status === 'completed' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : idx === activeStepIdx ? (
                    <Clock className="w-4 h-4 text-cyan-400 animate-spin shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                  <span className={`text-[11px] ${step.status === 'completed' ? 'line-through' : ''}`}>
                    {step.task}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Minecraft NPC Inventory Grid */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between text-slate-200 font-bold text-sm">
              <div className="flex items-center space-x-2">
                <Box className="w-4 h-4 text-emerald-400" />
                <span>NPC Inventory Hotbar</span>
              </div>
              <span className="text-[10px] font-mono text-slate-500">Steve's Pouch</span>
            </div>

            <div className="grid grid-cols-3 gap-2 font-mono text-xs">
              {Object.entries(inventory).map(([item, count]) => (
                <div
                  key={item}
                  className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex flex-col justify-between"
                >
                  <span className="text-[10px] text-slate-400 truncate">{item}</span>
                  <span className="text-emerald-400 font-bold text-sm text-right">x{count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Action Log History */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between text-slate-200 font-bold text-sm">
              <div className="flex items-center space-x-2">
                <Activity className="w-4 h-4 text-purple-400" />
                <span>Action Log History</span>
              </div>
            </div>

            <div className="h-28 bg-slate-950 rounded-xl border border-slate-800 p-2.5 overflow-y-auto space-y-1 text-[10px] text-slate-400">
              {actionHistory.map((log, idx) => (
                <div key={idx} className="border-b border-slate-900/60 pb-1">
                  {log}
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
