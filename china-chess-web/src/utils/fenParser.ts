import { Side, PieceType, Piece } from '../types/chess';

export interface ParsedFEN {
  board: (Piece | null)[][];
  sideToMove: Side;
  castlingRights: {
    whiteKingSide: boolean;
    whiteQueenSide: boolean;
    blackKingSide: boolean;
    blackQueenSide: boolean;
  };
  enPassantTarget: { x: number; y: number } | null;
  halfmoveClock: number;
  fullmoveNumber: number;
}

export function parseFEN(fen: string): ParsedFEN {
  const parts = fen.split(' ');

  if (parts.length < 4) {
    throw new Error('无效的FEN格式：部分不足');
  }

  const board = parseBoard(parts[0]);
  const sideToMove = parts[1] === 'w' ? Side.RED : Side.BLACK;
  const castlingRights = parseCastlingRights(parts[2]);
  const enPassantTarget = parseEnPassant(parts[3]);
  const halfmoveClock = parseInt(parts[4]) || 0;
  const fullmoveNumber = parseInt(parts[5]) || 1;

  return {
    board,
    sideToMove,
    castlingRights,
    enPassantTarget,
    halfmoveClock,
    fullmoveNumber,
  };
}

function parseBoard(boardString: string): (Piece | null)[][] {
  const rows = boardString.split('/');
  const board: (Piece | null)[][] = [];

  for (const row of rows) {
    const boardRow: (Piece | null)[] = [];

    for (const char of row) {
      if (char >= '1' && char <= '9') {
        const emptyCount = parseInt(char);
        for (let i = 0; i < emptyCount; i++) {
          boardRow.push(null);
        }
      } else {
        boardRow.push(parsePieceChar(char));
      }
    }

    board.push(boardRow);
  }

  return board;
}

function parsePieceChar(char: string): Piece | null {
  const isUpperCase = char === char.toUpperCase();
  const side = isUpperCase ? Side.RED : Side.BLACK;

  const pieceTypeMap: Record<string, PieceType> = {
    K: PieceType.KING,
    A: PieceType.ADVISOR,
    B: PieceType.BISHOP,
    N: PieceType.KNIGHT,
    R: PieceType.ROOK,
    C: PieceType.CANNON,
    P: PieceType.PAWN,
  };

  const upperChar = char.toUpperCase();
  const pieceType = pieceTypeMap[upperChar];

  if (!pieceType) {
    return null;
  }

  return {
    type: pieceType,
    side,
    hasMoved: false,
  };
}

function parseCastlingRights(castlingString: string): ParsedFEN['castlingRights'] {
  return {
    whiteKingSide: castlingString.includes('K'),
    whiteQueenSide: castlingString.includes('Q'),
    blackKingSide: castlingString.includes('k'),
    blackQueenSide: castlingString.includes('q'),
  };
}

function parseEnPassant(enPassantString: string): ParsedFEN['enPassantTarget'] {
  if (enPassantString === '-') {
    return null;
  }

  const x = 'abcdefghi'.indexOf(enPassantString[0]);
  const y = parseInt(enPassantString[1]);

  return { x, y };
}

export function boardToFEN(board: (Piece | null)[][]): string {
  let fen = '';

  for (let y = 0; y < 10; y++) {
    let row = '';
    let emptyCount = 0;

    for (let x = 0; x < 9; x++) {
      const piece = board[y]?.[x];

      if (!piece) {
        emptyCount++;
      } else {
        if (emptyCount > 0) {
          row += emptyCount.toString();
          emptyCount = 0;
        }
        const char = pieceCharToFEN(piece);
        row += char;
      }
    }

    if (emptyCount > 0) {
      row += emptyCount.toString();
    }

    fen += row + (y < 9 ? '/' : '');
  }

  return fen;
}

function pieceCharToFEN(piece: Piece): string {
  const charMap: Record<Side, Record<PieceType, string>> = {
    [Side.RED]: {
      [PieceType.KING]: 'K',
      [PieceType.ADVISOR]: 'A',
      [PieceType.BISHOP]: 'B',
      [PieceType.KNIGHT]: 'N',
      [PieceType.ROOK]: 'R',
      [PieceType.CANNON]: 'C',
      [PieceType.PAWN]: 'P',
    },
    [Side.BLACK]: {
      [PieceType.KING]: 'k',
      [PieceType.ADVISOR]: 'a',
      [PieceType.BISHOP]: 'b',
      [PieceType.KNIGHT]: 'n',
      [PieceType.ROOK]: 'r',
      [PieceType.CANNON]: 'c',
      [PieceType.PAWN]: 'p',
    },
  };

  return charMap[piece.side][piece.type];
}
