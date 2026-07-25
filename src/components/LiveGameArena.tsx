import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Chess, Square, PieceSymbol, Color } from 'chess.js';
import {
  Gamepad2, Play, Pause, RotateCcw, Zap, Brain, Activity,
  Sparkles, Award, MessageSquare, Flame, RefreshCw, ChevronLeft,
  ChevronRight, Volume2, VolumeX, ShieldAlert, Cpu, Trophy, UserCheck, Bot
} from 'lucide-react';
import { analyzeAndFindBestMove, SearchResult, CandidateMove } from './ChessEngine';

// Render Chess Piece Icon
const ChessPieceIcon: React.FC<{ type: PieceSymbol; color: Color; className?: string }> = ({ type, color, className = "w-9 h-9" }) => {
  const piecesMap: Record<string, string> = {
    'w-p': '♙', 'w-r': '♖', 'w-n': '♘', 'w-b': '♗', 'w-q': '♕', 'w-k': '♔',
    'b-p': '♟', 'b-r': '♜', 'b-n': '♞', 'b-b': '♝', 'b-q': '♛', 'b-k': '♚'
  };
  const key = `${color}-${type}`;
  const unicodeChar = piecesMap[key] || '';

  return (
    <span
      className={`inline-block select-none font-serif text-center leading-none transition-transform duration-150 transform hover:scale-110 drop-shadow-md ${
        color === 'w'
          ? 'text-slate-100 drop-shadow-[0_2px_4px_rgba(255,255,255,0.4)]'
          : 'text-slate-900 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]'
      } ${className}`}
    >
      {unicodeChar}
    </span>
  );
};

// Web Audio API Synthesizer for move sound
const playSound = (type: 'move' | 'capture' | 'check') => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'move') {
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } else if (type === 'capture') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(480, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.12);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } else if (type === 'check') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    }
  } catch (e) {
    // ignore audio block
  }
};

export const LiveGameArena: React.FC = () => {
  // Game state initialized with chess.js
  const [game, setGame] = useState<Chess>(new Chess());
  const [board, setBoard] = useState(game.board());
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [possibleMoves, setPossibleMoves] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);

  // Match control settings
  const [matchMode, setMatchMode] = useState<'self_play' | 'human_vs_ai'>('self_play');
  const [humanColor, setHumanColor] = useState<'w' | 'b'>('w');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [autoSpeedMs, setAutoSpeedMs] = useState<number>(1000);
  const [engineDepth, setEngineDepth] = useState<number>(3);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // AI Telemetry
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [capturedPieces, setCapturedPieces] = useState<{ w: string[]; b: string[] }>({ w: [], b: [] });
  const [moveHistory, setMoveHistory] = useState<{ white: string; black?: string }[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>('Autonomous AI match initialized.');

  const isAiTurn = matchMode === 'self_play' || (matchMode === 'human_vs_ai' && game.turn() !== humanColor);

  // Sync board and captured pieces
  const updateGameState = useCallback((g: Chess) => {
    setBoard(g.board());
    setGame(new Chess(g.fen()));

    // Calculate captured pieces
    const allPieces = { w: [] as string[], b: [] as string[] };
    const history = g.history({ verbose: true });
    history.forEach(m => {
      if (m.captured) {
        // captured piece color is opposite of turn
        const capColor = m.color === 'w' ? 'b' : 'w';
        allPieces[capColor].push(m.captured);
      }
    });
    setCapturedPieces(allPieces);

    // Format Move Pairs
    const sans = g.history();
    const pairs: { white: string; black?: string }[] = [];
    for (let i = 0; i < sans.length; i += 2) {
      pairs.push({ white: sans[i], black: sans[i + 1] });
    }
    setMoveHistory(pairs);
  }, []);

  // Execute an AI Move
  const makeAiMove = useCallback(() => {
    if (game.isGameOver()) return;

    const analysis = analyzeAndFindBestMove(game, engineDepth);
    setSearchResult(analysis);

    if (analysis.bestMove) {
      const fromSq = analysis.bestMove.from as Square;
      const toSq = analysis.bestMove.to as Square;

      const isCap = analysis.bestMove.captured;
      const isChk = analysis.bestMove.san.includes('+');

      game.move(analysis.bestMove);
      setLastMove({ from: fromSq, to: toSq });

      if (soundEnabled) {
        if (isChk) playSound('check');
        else if (isCap) playSound('capture');
        else playSound('move');
      }

      updateGameState(game);

      if (game.isCheckmate()) {
        setStatusMessage(`CHECKMATE! ${game.turn() === 'w' ? 'Black' : 'White'} Agent Wins!`);
        setIsPlaying(false);
      } else if (game.isDraw()) {
        setStatusMessage('Game ended in Draw / Stalemate!');
        setIsPlaying(false);
      } else {
        setStatusMessage(`Agent moved ${analysis.bestMove.san}. ${analysis.aiThought}`);
      }
    }
  }, [game, engineDepth, soundEnabled, updateGameState]);

  // Self-play timer loop
  useEffect(() => {
    let timer: NodeJS.Timeout;

    if (isPlaying && isAiTurn && !game.isGameOver()) {
      timer = setTimeout(() => {
        makeAiMove();
      }, autoSpeedMs);
    }

    return () => clearTimeout(timer);
  }, [isPlaying, isAiTurn, game, autoSpeedMs, makeAiMove]);

  // Initial analysis on load
  useEffect(() => {
    const analysis = analyzeAndFindBestMove(game, engineDepth);
    setSearchResult(analysis);
  }, []);

  // Square Click Handler for Human Player
  const handleSquareClick = (square: Square) => {
    if (isAiTurn || game.isGameOver()) return;

    const piece = game.get(square);

    // If clicking a square with user's own piece, select it and show legal moves
    if (piece && piece.color === game.turn()) {
      setSelectedSquare(square);
      const moves = game.moves({ square, verbose: true });
      setPossibleMoves(moves.map(m => m.to));
      return;
    }

    // If square selected, try to move
    if (selectedSquare) {
      const moves = game.moves({ square: selectedSquare, verbose: true });
      const targetMove = moves.find(m => m.to === square);

      if (targetMove) {
        const isCap = targetMove.captured;
        const isChk = targetMove.san.includes('+');

        game.move(targetMove);
        setLastMove({ from: selectedSquare, to: square });
        setSelectedSquare(null);
        setPossibleMoves([]);

        if (soundEnabled) {
          if (isChk) playSound('check');
          else if (isCap) playSound('capture');
          else playSound('move');
        }

        updateGameState(game);

        if (game.isCheckmate()) {
          setStatusMessage(`CHECKMATE! You won!`);
        } else if (game.isDraw()) {
          setStatusMessage('Game ended in Draw!');
        } else {
          setStatusMessage(`Your move ${targetMove.san}. Autonomous AI is analyzing counter-move...`);
        }
      } else {
        setSelectedSquare(null);
        setPossibleMoves([]);
      }
    }
  };

  // Reset Game
  const handleReset = (presetFen?: string) => {
    const newG = new Chess(presetFen || undefined);
    setGame(newG);
    setLastMove(null);
    setSelectedSquare(null);
    setPossibleMoves([]);
    updateGameState(newG);

    const analysis = analyzeAndFindBestMove(newG, engineDepth);
    setSearchResult(analysis);
    setStatusMessage('Chess Board reset. Autonomous AI initialized.');
  };

  // Evaluation centipawns to percentage (-1000 to +1000 CP scale)
  const evalCp = searchResult ? searchResult.evalCentipawns : 0;
  const whitePercent = Math.min(95, Math.max(5, 50 + (evalCp / 20)));
  const evalText = (evalCp / 100).toFixed(2);

  return (
    <div id="neurogame-live-arena-view" className="space-y-6">
      
      {/* Top Banner Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-3">
              <span className="p-2 bg-blue-950 text-blue-400 rounded-lg border border-blue-800 shadow-[0_0_15px_rgba(37,99,235,0.3)]">
                <Trophy className="w-6 h-6" />
              </span>
              <div>
                <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                  Autonomous AI Chess Agent League
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 uppercase font-bold">
                    MCTS + VALUE NET • LIVE
                  </span>
                </h2>
                <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                  Watch autonomous AI Agents (Agent Alpha vs Agent Omega) evaluate deep positional lines, formulate live thoughts, and execute grandmaster tactical combinations in real time.
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Controls & Mode Selector */}
          <div className="flex flex-wrap items-center gap-3">
            
            {/* Auto Play / Pause Toggle */}
            <button
              id="arena-play-pause-btn"
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl font-semibold text-xs shadow-lg transition-all ${
                isPlaying
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'Pause Match' : 'Auto Play'}</span>
            </button>

            {/* Step AI Move */}
            <button
              id="arena-step-btn"
              onClick={makeAiMove}
              disabled={game.isGameOver()}
              className="flex items-center space-x-1.5 px-3 py-2.5 rounded-xl bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-800 text-xs font-semibold disabled:opacity-50 transition-all"
            >
              <Zap className="w-4 h-4 text-cyan-400" />
              <span>Force AI Step</span>
            </button>

            {/* Reset Board */}
            <button
              id="arena-reset-btn"
              onClick={() => handleReset()}
              className="flex items-center space-x-2 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Board</span>
            </button>

            {/* Sound Mute */}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
              title="Toggle Audio FX"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>

          </div>
        </div>
      </div>

      {/* Main Grid: Left Chessboard (8 Cols), Right AI Telemetry & Policy Net (4 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Interactive 8x8 Chessboard & Controls */}
        <div className="lg:col-span-8 space-y-4">
          
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            
            {/* Match Mode & Preset Selection Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs bg-slate-950/80 p-3 rounded-xl border border-slate-800 font-mono">
              
              {/* Game Mode Selector */}
              <div className="flex items-center space-x-2">
                <span className="text-slate-400 text-[11px]">MODE:</span>
                <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800">
                  <button
                    onClick={() => { setMatchMode('self_play'); setIsPlaying(true); }}
                    className={`flex items-center space-x-1 px-3 py-1 rounded-md transition-all ${
                      matchMode === 'self_play' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Bot className="w-3.5 h-3.5" />
                    <span>AI vs AI (Self-Play)</span>
                  </button>

                  <button
                    onClick={() => { setMatchMode('human_vs_ai'); setIsPlaying(false); }}
                    className={`flex items-center space-x-1 px-3 py-1 rounded-md transition-all ${
                      matchMode === 'human_vs_ai' ? 'bg-blue-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Human vs AI</span>
                  </button>
                </div>
              </div>

              {/* FEN Preset Openings */}
              <div className="flex items-center space-x-2">
                <span className="text-slate-400 text-[11px]">OPENING:</span>
                <select
                  onChange={(e) => handleReset(e.target.value)}
                  className="bg-slate-900 text-slate-200 border border-slate-800 rounded-lg px-2.5 py-1 text-xs font-mono outline-none focus:border-cyan-500"
                >
                  <option value="">Standard Start</option>
                  <option value="r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3">Italian Game</option>
                  <option value="rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2">Sicilian Defense</option>
                  <option value="r1bqk2r/pppp1ppp/2n2n2/4p3/1b2P3/2NP1N2/PPP2PPP/R1BQKB1R w KQkq - 1 5">Four Knights Game</option>
                  <option value="8/8/4k3/8/8/4K3/4R3/8 w - - 0 1">Rook Endgame</option>
                </select>
              </div>

              {/* Engine Depth */}
              <div className="flex items-center space-x-2">
                <span className="text-slate-400 text-[11px]">DEPTH:</span>
                <div className="flex space-x-1 font-mono">
                  {[2, 3, 4].map((d) => (
                    <button
                      key={d}
                      onClick={() => setEngineDepth(d)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        engineDepth === d
                          ? 'bg-purple-950 border-purple-700 text-purple-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {d}-Ply
                    </button>
                  ))}
                </div>
              </div>

            </div>

            {/* Chessboard & Evaluation Gauge Container */}
            <div className="flex items-stretch gap-4 justify-center">
              
              {/* Vertical Evaluation Bar */}
              <div className="w-5 bg-slate-950 border border-slate-800 rounded-lg overflow-hidden flex flex-col justify-end relative shadow-inner">
                <div
                  className="w-full bg-gradient-to-t from-slate-100 to-slate-300 transition-all duration-500"
                  style={{ height: `${whitePercent}%` }}
                />
                <div className="absolute inset-0 flex flex-col justify-between items-center py-2 pointer-events-none text-[8px] font-mono font-bold text-slate-500">
                  <span className="text-slate-900 bg-slate-100/90 px-0.5 rounded">W</span>
                  <span className="text-slate-100 bg-slate-900/90 px-0.5 rounded">B</span>
                </div>
              </div>

              {/* The 8x8 Chessboard */}
              <div className="relative border-4 border-slate-800 rounded-xl overflow-hidden shadow-2xl bg-slate-950">
                <div className="grid grid-cols-8 grid-rows-8 w-[340px] h-[340px] sm:w-[480px] sm:h-[480px]">
                  {board.map((row, rIdx) =>
                    row.map((cell, cIdx) => {
                      const file = String.fromCharCode(97 + cIdx);
                      const rank = 8 - rIdx;
                      const squareName = `${file}${rank}` as Square;
                      const isLightSquare = (rIdx + cIdx) % 2 === 0;

                      const isSelected = selectedSquare === squareName;
                      const isPossibleTarget = possibleMoves.includes(squareName);
                      const isLastMoveFrom = lastMove?.from === squareName;
                      const isLastMoveTo = lastMove?.to === squareName;
                      const isKingInCheck = cell?.type === 'k' && cell?.color === game.turn() && game.inCheck();

                      return (
                        <div
                          key={squareName}
                          onClick={() => handleSquareClick(squareName)}
                          className={`relative flex items-center justify-center cursor-pointer transition-colors ${
                            isLightSquare ? 'bg-[#cbd5e1]' : 'bg-[#334155]'
                          } ${
                            isSelected
                              ? '!bg-cyan-500/80 ring-2 ring-cyan-300'
                              : isLastMoveFrom || isLastMoveTo
                              ? '!bg-amber-400/60'
                              : isKingInCheck
                              ? '!bg-rose-600/90 animate-pulse'
                              : ''
                          }`}
                        >
                          {/* Rank / File Coordinate Labels */}
                          {cIdx === 0 && (
                            <span className={`absolute top-0.5 left-1 text-[9px] font-mono font-bold ${
                              isLightSquare ? 'text-slate-600' : 'text-slate-400'
                            }`}>
                              {rank}
                            </span>
                          )}
                          {rIdx === 7 && (
                            <span className={`absolute bottom-0.5 right-1 text-[9px] font-mono font-bold ${
                              isLightSquare ? 'text-slate-600' : 'text-slate-400'
                            }`}>
                              {file}
                            </span>
                          )}

                          {/* Possible Target Move Dot */}
                          {isPossibleTarget && (
                            <span className={`absolute z-10 rounded-full ${
                              cell ? 'w-full h-full border-4 border-emerald-400/80 bg-emerald-500/30' : 'w-3.5 h-3.5 bg-emerald-500/80 shadow-[0_0_8px_#10b981]'
                            }`} />
                          )}

                          {/* Chess Piece Render */}
                          {cell && (
                            <ChessPieceIcon type={cell.type} color={cell.color} />
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Status Overlay Banner if Checkmate / Draw */}
                {game.isGameOver() && (
                  <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center space-y-3 z-30 p-6 text-center">
                    <Trophy className="w-12 h-12 text-amber-400 animate-bounce" />
                    <h3 className="text-xl font-bold text-slate-100 uppercase tracking-tight">
                      {game.isCheckmate() ? 'Checkmate Declared' : 'Match Ended'}
                    </h3>
                    <p className="text-sm font-mono text-cyan-300">{statusMessage}</p>
                    <button
                      onClick={() => handleReset()}
                      className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl shadow-lg transition-all text-xs uppercase tracking-wider"
                    >
                      Start New Match
                    </button>
                  </div>
                )}

              </div>

            </div>

            {/* Captured Pieces & Score Telemetry Bar */}
            <div className="grid grid-cols-2 gap-3 text-xs font-mono bg-slate-950/90 p-3 rounded-xl border border-slate-800">
              {/* White Captured */}
              <div className="flex items-center space-x-2">
                <span className="text-slate-400 font-bold">WHITE CAPTURES:</span>
                <div className="flex flex-wrap gap-1">
                  {capturedPieces.b.length === 0 ? (
                    <span className="text-slate-600 text-[10px]">- None -</span>
                  ) : (
                    capturedPieces.b.map((p, idx) => (
                      <ChessPieceIcon key={idx} type={p as PieceSymbol} color="b" className="w-5 h-5 text-slate-200" />
                    ))
                  )}
                </div>
              </div>

              {/* Black Captured */}
              <div className="flex items-center space-x-2">
                <span className="text-slate-400 font-bold">BLACK CAPTURES:</span>
                <div className="flex flex-wrap gap-1">
                  {capturedPieces.w.length === 0 ? (
                    <span className="text-slate-600 text-[10px]">- None -</span>
                  ) : (
                    capturedPieces.w.map((p, idx) => (
                      <ChessPieceIcon key={idx} type={p as PieceSymbol} color="w" className="w-5 h-5 text-slate-200" />
                    ))
                  )}
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* Right Column: AI Live Speech, Policy Q-Values & Search Telemetry (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          
          {/* Autonomous Monologue / AI Thought Stream */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between text-slate-200 font-bold text-sm">
              <div className="flex items-center space-x-2">
                <MessageSquare className="w-4 h-4 text-cyan-400" />
                <span>Live AI Agent Monologue</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                {game.turn() === 'w' ? 'WHITE AI' : 'BLACK AI'}
              </span>
            </div>

            <div className="bg-slate-950 p-3.5 rounded-xl border border-cyan-900/60 space-y-2 font-mono text-xs">
              <p className="text-slate-200 italic leading-relaxed">
                "{searchResult ? searchResult.aiThought : 'Initializing position analysis...'}"
              </p>

              <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-slate-800">
                <span>EVALUATION SCORE:</span>
                <span className={`font-bold ${evalCp >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {evalCp >= 0 ? `+${evalText}` : evalText} CP
                </span>
              </div>
            </div>
          </div>

          {/* Policy Net Candidate Moves / Action Q-Values */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-slate-200 font-bold text-sm">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>Evaluated Candidate Moves</span>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 font-bold">120 Hz</span>
            </div>

            <div className="space-y-2 font-mono text-xs">
              {searchResult?.candidates.slice(0, 4).map((cand, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl border transition-all ${
                    idx === 0
                      ? 'bg-cyan-950/80 border-cyan-500 text-cyan-200 shadow-sm'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold flex items-center gap-1.5">
                      {idx === 0 && <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />}
                      {cand.san}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-amber-300">
                      {cand.tacticalNote}
                    </span>
                  </div>

                  <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                    <span>Policy Win Probability:</span>
                    <span className="text-emerald-400 font-bold">{cand.probability}%</span>
                  </div>

                  <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${idx === 0 ? 'bg-cyan-400' : 'bg-slate-700'}`}
                      style={{ width: `${cand.probability}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Search Metrics Telemetry */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3 font-mono text-xs">
            <div className="flex items-center space-x-2 text-slate-200 font-bold text-sm">
              <Activity className="w-4 h-4 text-purple-400" />
              <span>Engine Metrics</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[10px]">EVAL NODES</span>
                <span className="text-slate-200 font-bold">{searchResult?.nodesEvaluated || 0}</span>
              </div>

              <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[10px]">SEARCH DEPTH</span>
                <span className="text-purple-400 font-bold">{searchResult?.depthReached || 0}-Ply</span>
              </div>
            </div>

            {/* Principal Variation (PV Line) */}
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-500 font-bold block">PRINCIPAL VARIATION (PV):</span>
              <p className="text-cyan-300 font-bold text-[11px]">
                {searchResult?.pvLine.join(' ➔ ') || 'Calculating line...'}
              </p>
            </div>
          </div>

          {/* Move History Notation Log */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between text-slate-200 font-bold text-sm">
              <div className="flex items-center space-x-2">
                <Cpu className="w-4 h-4 text-emerald-400" />
                <span>Move History Notation</span>
              </div>
              <span className="text-[10px] font-mono text-slate-500">{moveHistory.length} Moves</span>
            </div>

            <div className="h-32 bg-slate-950 rounded-xl border border-slate-800 p-3 overflow-y-auto space-y-1 font-mono text-xs">
              {moveHistory.length === 0 ? (
                <span className="text-slate-600 text-[11px] italic">No moves played yet.</span>
              ) : (
                moveHistory.map((pair, idx) => (
                  <div key={idx} className="flex items-center justify-between text-slate-300 border-b border-slate-900/50 pb-0.5">
                    <span className="text-slate-500 w-8">{idx + 1}.</span>
                    <span className="w-20 font-bold text-cyan-300">{pair.white}</span>
                    <span className="w-20 font-bold text-rose-300">{pair.black || ''}</span>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
