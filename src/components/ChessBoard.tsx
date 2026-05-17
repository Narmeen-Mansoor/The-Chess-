import React, { useState, useEffect, useMemo } from 'react';
import { Chess, Square, Move } from 'chess.js';
import { motion, AnimatePresence } from 'motion/react';
import { getPieceUnicode } from '../lib/chessUtils';
import { Loader2 } from 'lucide-react';

interface ChessBoardProps {
  fen: string;
  onMove: (move: { from: string; to: string; promotion?: string }) => void;
  isProcessing: boolean;
  playerColor: 'w' | 'b';
}

export const ChessBoard: React.FC<ChessBoardProps> = ({ fen, onMove, isProcessing, playerColor }) => {
  const game = useMemo(() => new Chess(fen), [fen]);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [validMoves, setValidMoves] = useState<string[]>([]);

  const board = game.board();

  const handleSquareClick = (square: Square) => {
    if (isProcessing) return;

    if (selectedSquare === square) {
      setSelectedSquare(null);
      setValidMoves([]);
      return;
    }

    const piece = game.get(square);
    
    // If selecting own piece
    if (piece && piece.color === playerColor) {
      setSelectedSquare(square);
      const moves = game.moves({ square, verbose: true });
      setValidMoves(moves.map(m => m.to));
      return;
    }

    // Attempt move
    if (selectedSquare) {
      const moveAttempt = { from: selectedSquare, to: square, promotion: 'q' };
      const move = game.move(moveAttempt);
      
      if (move) {
        onMove(moveAttempt);
        setSelectedSquare(null);
        setValidMoves([]);
      } else {
        setSelectedSquare(null);
        setValidMoves([]);
      }
    }
  };

  const renderSquare = (row: number, col: number) => {
    const squareNames = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const squareName = `${squareNames[col]}${8 - row}` as Square;
    const piece = board[row][col];
    const isDark = (row + col) % 2 === 1;
    const isSelected = selectedSquare === squareName;
    const isValidMove = validMoves.includes(squareName);

    return (
      <div
        key={squareName}
        onClick={() => handleSquareClick(squareName)}
        className={`
          relative w-full aspect-square flex items-center justify-center cursor-pointer
          transition-colors duration-200
          ${isDark ? 'bg-[#0f0f0f]' : 'bg-[#1a1a1a]'}
          ${isSelected ? 'bg-[#222] ring-1 ring-inset ring-white/30 z-10' : ''}
          ${isValidMove ? 'after:content-[""] after:w-2 after:h-2 after:bg-white/10 after:rounded-full after:absolute' : ''}
        `}
      >
        <AnimatePresence mode="popLayout">
          {piece && (
            <motion.div
              layoutId={`${piece.color}${piece.type}-${squareName}`}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className={`
                text-3xl sm:text-4xl md:text-5xl select-none flex items-center justify-center w-full h-full
                ${piece.color === 'w' ? 'text-white/90 drop-shadow-[0_1px_2px_rgba(255,255,255,0.1)]' : 'text-white/40 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]'}
              `}
            >
              {getPieceUnicode(piece.type, piece.color)}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <div className="relative border border-white/10 shadow-[0_0_100px_rgba(0,0,0,0.8)] bg-[#0d0d0d]">
      {/* Board Labels: Numbers */}
      <div className="absolute -left-6 top-0 bottom-0 flex flex-col justify-around text-[10px] text-white/20 font-mono">
        {['8','7','6','5','4','3','2','1'].map(n => <span key={n}>{n}</span>)}
      </div>
      {/* Board Labels: Letters */}
      <div className="absolute -bottom-6 left-0 right-0 flex justify-around text-[10px] text-white/20 font-mono">
        {['A','B','C','D','E','F','G','H'].map(l => <span key={l}>{l}</span>)}
      </div>

      <div className="grid grid-cols-8 grid-rows-8 w-[300px] h-[300px] sm:w-[450px] sm:h-[450px] md:w-[520px] md:h-[520px]">
        {Array.from({ length: 8 }).map((_, row) =>
          Array.from({ length: 8 }).map((_, col) => renderSquare(row, col))
        )}
      </div>
      
      {isProcessing && (
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-20 backdrop-blur-[1px]">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-3"
          >
            <Loader2 className="w-6 h-6 animate-spin text-white/50" />
            <span className="text-[10px] font-mono text-white/50 tracking-[0.2em] uppercase">AI Thinking...</span>
          </motion.div>
        </div>
      )}
    </div>
  );
};
