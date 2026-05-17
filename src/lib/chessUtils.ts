export const UNICODE_PIECES: Record<string, string> = {
  'r': '♜', 'n': '♞', 'b': '♝', 'q': '♛', 'k': '♚', 'p': '♟',
  'R': '♖', 'N': '♘', 'B': '♗', 'Q': '♕', 'K': '♔', 'P': '♙'
};

export type PieceSymbol = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type Color = 'w' | 'b';

export interface SquareInfo {
  type: PieceSymbol;
  color: Color;
}

export function getPieceUnicode(type: PieceSymbol, color: Color): string {
  const symbol = color === 'w' ? type.toUpperCase() : type.toLowerCase();
  return UNICODE_PIECES[symbol] || '';
}
