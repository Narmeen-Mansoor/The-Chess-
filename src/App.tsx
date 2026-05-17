import React, { useState, useCallback } from 'react';
import { Chess } from 'chess.js';
import { ChessBoard } from './components/ChessBoard';
import { motion } from 'motion/react';
import { Settings, HelpCircle, ShieldAlert, RotateCcw } from 'lucide-react';

export default function App() {
  const [game, setGame] = useState(new Chess());
  const [isProcessing, setIsProcessing] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const makeAIMove = useCallback(async (currentFen: string, currentHistory: string[]) => {
    setIsProcessing(true);
    setError(null);
    try {
      const response = await fetch('/api/chess/move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fen: currentFen, history: currentHistory }),
      });

      if (!response.ok) throw new Error('AI failed to respond');

      const data = await response.json();
      
      if (data.move) {
        const newGame = new Chess(currentFen);
        newGame.move(data.move);
        setGame(newGame);
        setHistory(prev => [...prev, data.move]);
      }
    } catch (err) {
      console.error(err);
      setError("AI strategy engine offline.");
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const handlePlayerMove = (move: { from: string; to: string; promotion?: string }) => {
    const newGame = new Chess(game.fen());
    try {
      const result = newGame.move(move);
      if (result) {
        setGame(newGame);
        const moveStr = result.san;
        const newHistory = [...history, moveStr];
        setHistory(newHistory);
        
        if (!newGame.isGameOver()) {
          makeAIMove(newGame.fen(), newHistory);
        }
      }
    } catch (e) {
      console.error("Invalid move", e);
    }
  };

  const resetGame = () => {
    setGame(new Chess());
    setHistory([]);
    setIsProcessing(false);
    setError(null);
  };

  const isGameOver = game.isGameOver();
  const turn = game.turn();
  const status = isGameOver 
    ? (game.isCheckmate() ? 'CHECKMATE' : 'DRAW')
    : (game.inCheck() ? 'IN CHECK' : (turn === 'w' ? 'WHITE TO MOVE' : 'BLACK TO MOVE'));

  return (
    <div className="h-screen w-full bg-[#0a0a0a] text-[#f2f2f2] font-sans flex flex-col overflow-hidden">
      {/* Header Section */}
      <header className="flex items-center justify-between px-8 py-6 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-light tracking-[0.4em] uppercase">Mono // Chess</h1>
          <span className="px-2 py-0.5 text-[10px] bg-white/5 border border-white/20 rounded uppercase tracking-widest text-white/50">Ranked Match</span>
        </div>
        <div className="hidden md:flex items-center space-x-12">
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase tracking-widest text-white/40">Game State</span>
            <span className="text-sm font-medium uppercase tracking-tighter">{status}</span>
          </div>
          <div className="flex gap-4">
            <button onClick={resetGame} className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center hover:bg-white/5 cursor-pointer transition-colors" title="Reset">
              <RotateCcw className="w-4 h-4 opacity-70" />
            </button>
            <div className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center hover:bg-white/5 cursor-pointer">
              <Settings className="w-4 h-4 opacity-70" />
            </div>
            <div className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center hover:bg-white/5 cursor-pointer">
              <HelpCircle className="w-4 h-4 opacity-70" />
            </div>
          </div>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 flex overflow-hidden">
        {/* Sidebar Left: Player Info */}
        <aside className="w-64 border-r border-white/10 hidden lg:flex flex-col shrink-0">
          <div className="p-8 space-y-12">
            <div className="space-y-4">
              <div className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-mono">Opponent</div>
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-white/10 rounded-sm flex items-center justify-center text-lg">{game.turn() === 'b' && !isGameOver ? '●' : ''}</div>
                <div>
                  <div className="text-sm font-medium">Gemini Pro 4</div>
                  <div className="text-xs text-white/30 font-mono">ELO 2840</div>
                </div>
              </div>
              <div className="text-4xl font-light tracking-tighter tabular-nums text-white/90">--:--</div>
            </div>

            <div className="space-y-4">
              <div className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-mono">You</div>
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-white/90 rounded-sm flex items-center justify-center text-lg text-black">{game.turn() === 'w' && !isGameOver ? '●' : ''}</div>
                <div>
                  <div className="text-sm font-medium">Player 1</div>
                  <div className="text-xs text-white/30 font-mono">ELO 2155</div>
                </div>
              </div>
              <div className="text-4xl font-light tracking-tighter tabular-nums text-white/90">--:--</div>
            </div>
          </div>
          
          <div className="mt-auto p-8 border-t border-white/10">
            <div className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-4 font-mono">Captured assets</div>
            <div className="flex flex-wrap gap-2 text-xl opacity-60">
              {/* This is a visual decoration from the theme */}
              <span>♟</span><span>♟</span><span>♞</span><span>♝</span>
            </div>
          </div>
        </aside>

        {/* Center: The Chessboard */}
        <section className="flex-1 flex items-center justify-center bg-[#0d0d0d] relative overflow-hidden">
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }} 
              animate={{ opacity: 1, y: 0 }}
              className="absolute top-8 bg-red-950/50 border border-red-500/30 text-red-200 px-6 py-2 rounded-sm flex items-center gap-3 text-xs font-mono tracking-wider z-30 backdrop-blur-md"
            >
              <ShieldAlert className="w-4 h-4 text-red-500" /> {error}
            </motion.div>
          )}
          
          <ChessBoard 
            fen={game.fen()} 
            onMove={handlePlayerMove} 
            isProcessing={isProcessing}
            playerColor="w"
          />
        </section>

        {/* Sidebar Right: Notation & Analysis */}
        <aside className="w-80 border-l border-white/10 bg-[#0c0c0c] hidden md:flex flex-col shrink-0">
          <div className="p-6 border-b border-white/10 flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-widest text-white/40 font-mono">Move History</span>
            <span className="text-[10px] text-white/60 font-mono uppercase tracking-tighter">PGN v1.0</span>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6">
            <div className="grid grid-cols-12 gap-y-3 gap-x-2 text-[11px] font-mono">
              {Array.from({ length: Math.ceil(history.length / 2) }).map((_, i) => (
                <React.Fragment key={i}>
                  <div className="col-span-2 text-white/20">{i + 1}.</div>
                  <div className="col-span-5 text-white/80 border-b border-white/5 pb-1">{history[i * 2]}</div>
                  <div className="col-span-5 text-white/80 border-b border-white/5 pb-1">
                    {history[i * 2 + 1] || <span className="opacity-30">...</span>}
                  </div>
                </React.Fragment>
              ))}
              {history.length === 0 && (
                <div className="col-span-12 py-12 text-center text-white/20 italic text-[10px] leading-relaxed uppercase tracking-widest">
                  Awaiting Strategic Deployment
                </div>
              )}
            </div>
          </div>

          <div className="p-6 border-t border-white/10 bg-white/[0.02] space-y-4">
            <div className="flex justify-between items-end">
              <span className="text-[10px] uppercase tracking-widest text-white/40 font-mono">Precision</span>
              <span className="text-xs font-mono text-white/60 tracking-tighter">{isProcessing ? 'SCANNING...' : 'ANALYZED'}</span>
            </div>
            <div className="h-[2px] bg-white/10 w-full rounded-full overflow-hidden">
               <motion.div 
                 initial={{ width: 0 }}
                 animate={{ width: isProcessing ? '100%' : '52%' }}
                 className={`h-full transition-all duration-1000 ${isProcessing ? 'bg-white/40' : 'bg-white'}`} 
               />
            </div>
            <div className="flex gap-2">
              <button 
                onClick={resetGame}
                className="flex-1 py-3 bg-white text-black text-[10px] uppercase font-bold tracking-[0.2em] hover:bg-white/90 transition-colors"
                disabled={isProcessing}
              >
                Reset
              </button>
              <button 
                className="flex-1 py-3 border border-white/20 text-[10px] uppercase font-bold tracking-[0.2em] text-white/60 hover:bg-white/5 transition-colors"
              >
                Analysis
              </button>
            </div>
          </div>
        </aside>
      </main>

      {/* Footer Bar */}
      <footer className="px-8 py-4 bg-[#050505] border-t border-white/10 flex items-center justify-between shrink-0">
        <div className="flex gap-8 text-[10px] uppercase tracking-widest text-white/20 font-medium font-mono">
          <span className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-green-500/50" /> Strategic Assets Linked</span>
          <span>Latency: 14ms</span>
          <span>Module: Gemini 3.1</span>
        </div>
        <div className="text-[10px] uppercase tracking-widest text-white/20 font-mono">
          © 2026 MONO LABS // ZERO TRUST CHESS
        </div>
      </footer>
    </div>
  );
}
