import { useCallback, useMemo, useState, useEffect } from 'react';
import { useGameStore, useUIStore } from '../../stores';
import { useGameActions } from '../../hooks';
import { Square } from './Square';
import { Piece } from './Piece';
import { MoveMarker } from './MoveMarker';
import { coordinates } from '../../utils/coordinates';
import { Side, PieceType } from '../../types/chess';
import './Board.css';

interface BoardProps {
  flipped?: boolean;
  interactive?: boolean;
  showCoordinates?: boolean;
  showMoveMarkers?: boolean;
  onMove?: (from: string, to: string) => void;
  boardSize?: number;
}

interface BoardPiece {
  type: PieceType;
  side: Side;
}

const BOARD_WIDTH = 9;
const BOARD_HEIGHT = 10;

function parseFenToBoard(fen: string): (BoardPiece | null)[][] {
  const parts = fen.split(' ');
  const rows = parts[0].split('/');
  const board: (BoardPiece | null)[][] = [];

  for (let y = 0; y < BOARD_HEIGHT; y++) {
    const row: (BoardPiece | null)[] = [];
    const rowStr = rows[y] || '';
    let x = 0;

    for (let i = 0; i < rowStr.length && x < BOARD_WIDTH; i++) {
      const char = rowStr[i];
      const num = parseInt(char, 10);

      if (!isNaN(num) && num > 0) {
        for (let j = 0; j < num; j++) {
          row.push(null);
          x++;
        }
      } else {
        const piece = charToPiece(char);
        row.push(piece);
        x++;
      }
    }

    while (row.length < BOARD_WIDTH) {
      row.push(null);
    }

    board.push(row);
  }

  return board;
}

function charToPiece(char: string): BoardPiece | null {
  const isRed = char >= 'A' && char <= 'Z';
  const type = char.toLowerCase();

  const pieceType: PieceType = {
    k: PieceType.KING,
    a: PieceType.ADVISOR,
    b: PieceType.BISHOP,
    n: PieceType.KNIGHT,
    r: PieceType.ROOK,
    c: PieceType.CANNON,
    p: PieceType.PAWN,
  }[type as string] || PieceType.PAWN;

  return {
    type: pieceType,
    side: isRed ? Side.RED : Side.BLACK,
  };
}

export function Board({
  flipped = false,
  interactive = true,
  showCoordinates = true,
  showMoveMarkers = true,
  onMove,
  boardSize = 540,
}: BoardProps) {
  const { fen, lastMove, inCheck, gameStatus } = useGameStore();
  const { theme } = useUIStore();
  const [board, setBoard] = useState<(BoardPiece | null)[][]>([]);
  const [fromSquare, setFromSquare] = useState<string | null>(null);

  useEffect(() => {
    setBoard(parseFenToBoard(fen));
  }, [fen]);

  const { validMoves, selectedSquare } = useGameStore();
  const { requestLegalMoves } = useGameActions();

  const handleSquareClick = useCallback(
    (file: number, rank: number) => {
      if (!interactive) return;

      const squareX = flipped ? 8 - file : file;
      const squareY = flipped ? 9 - rank : rank;
      const squareName = coordinates.toAlgebraic(squareX, squareY);

      if (fromSquare) {
        const moveNotation = `${fromSquare}${squareName}`;
        if (validMoves.includes(moveNotation)) {
          onMove?.(fromSquare, squareName);
          setFromSquare(null);
        } else {
          const piece = board[rank]?.[file];
          if (piece && piece.side === (fen.includes('w') ? Side.RED : Side.BLACK)) {
            setFromSquare(squareName);
            requestLegalMoves(squareName);
          } else {
            setFromSquare(null);
          }
        }
      } else {
        const piece = board[rank]?.[file];
        if (piece) {
          setFromSquare(squareName);
          requestLegalMoves(squareName);
        }
      }
    },
    [board, fromSquare, validMoves, interactive, onMove, fen, flipped, requestLegalMoves]
  );

  const targetSquares = useMemo(() => {
    if (!fromSquare) return [];
    return validMoves
      .filter((m) => m.startsWith(fromSquare))
      .map((m) => m.slice(2));
  }, [fromSquare, validMoves]);

  const squareSize = boardSize / BOARD_WIDTH;

  const squares = useMemo(() => {
    const result: React.ReactNode[] = [];
    for (let y = 0; y < BOARD_HEIGHT; y++) {
      for (let x = 0; x < BOARD_WIDTH; x++) {
        const isDark = (x + y) % 2 === 1;
        const squareX = flipped ? 8 - x : x;
        const squareY = flipped ? 9 - y : y;
        const squareName = coordinates.toAlgebraic(squareX, squareY);
        const piece = board[y]?.[x];
        const isSelected = fromSquare === squareName;
        const isLastMoveFlag = lastMove && (lastMove.from === squareName || lastMove.to === squareName);
        const isTarget = targetSquares.includes(squareName);
        const isGameOver = gameStatus === 'checkmate';

        result.push(
          <div
            key={`${x}-${y}`}
            className="board-square-wrapper"
            style={{
              left: x * squareSize,
              top: y * squareSize,
              width: squareSize,
              height: squareSize,
            }}
          >
            <Square
              x={x}
              y={y}
              isDark={isDark}
              isSelected={isSelected}
              isLastMove={!!isLastMoveFlag}
              isTarget={isTarget}
              disabled={isGameOver}
              onClick={() => handleSquareClick(x, y)}
            >
              {piece && (
                <Piece
                  type={piece.type}
                  side={piece.side}
                  isSelected={isSelected}
                  size={squareSize * 0.9}
                />
              )}
              {showMoveMarkers && isTarget && !piece && (
                <MoveMarker type="dot" />
              )}
              {showMoveMarkers && isTarget && piece && (
                <MoveMarker type="ring" />
              )}
            </Square>
            {showCoordinates && x === 0 && (
              <div
                className={`coordinate coordinate-left ${!flipped ? 'red-side' : 'black-side'}`}
                style={{
                  fontSize: squareSize * 0.25,
                  lineHeight: squareSize,
                }}
              >
                {flipped ? y + 1 : 10 - y}
              </div>
            )}
            {showCoordinates && y === BOARD_HEIGHT - 1 && (
              <div
                className={`coordinate coordinate-bottom ${!flipped ? 'black-side' : 'red-side'}`}
                style={{
                  fontSize: squareSize * 0.25,
                  lineHeight: squareSize,
                }}
              >
                {String.fromCharCode(97 + (flipped ? 8 - x : x))}
              </div>
            )}
          </div>
        );
      }
    }
    return result;
  }, [board, flipped, showCoordinates, showMoveMarkers, targetSquares, selectedSquare, fromSquare, lastMove, gameStatus, squareSize, handleSquareClick]);

  const boardStyle = {
    width: boardSize,
    height: boardSize,
  };

  return (
    <div className={`board board-classic ${theme}`} style={boardStyle}>
      {squares}
    </div>
  );
}

export default Board;
