import React from 'react';
import { motion } from 'framer-motion';
import { PieceType, Side } from '../../types/chess';
import './Piece.css';

interface PieceProps {
  type: PieceType;
  side: Side;
  isSelected?: boolean;
  size?: number;
  onClick?: () => void;
}

const pieceNames: Record<Side, Record<PieceType, string>> = {
  [Side.RED]: {
    [PieceType.KING]: '帅',
    [PieceType.ADVISOR]: '仕',
    [PieceType.BISHOP]: '相',
    [PieceType.KNIGHT]: '马',
    [PieceType.ROOK]: '车',
    [PieceType.CANNON]: '炮',
    [PieceType.PAWN]: '兵',
  },
  [Side.BLACK]: {
    [PieceType.KING]: '将',
    [PieceType.ADVISOR]: '士',
    [PieceType.BISHOP]: '象',
    [PieceType.KNIGHT]: '马',
    [PieceType.ROOK]: '车',
    [PieceType.CANNON]: '炮',
    [PieceType.PAWN]: '卒',
  },
};

const pieceSvgPaths: Record<Side, Record<PieceType, string>> = {
  [Side.RED]: {
    [PieceType.KING]:
      'M4.5,2 C3,2 1.5,3.5 1.5,5 L1.5,9 C1.5,10.5 3,12 4.5,12 C6,12 7.5,10.5 7.5,9 L7.5,5 C7.5,3.5 6,2 4.5,2 Z M2.5,5 L6.5,5 M4.5,2 L4.5,5',
    [PieceType.ADVISOR]:
      'M4.5,3 C3,3 2,4 2,5 L2,8 C2,9 3,10 4.5,10 C6,10 7,9 7,8 L7,5 C7,4 6,3 4.5,3 Z M3,6 L6,6 M4.5,3 L4.5,5',
    [PieceType.BISHOP]:
      'M4.5,2 C2,2 0.5,4 0.5,6 L0.5,9 C0.5,10.5 2,12 4.5,12 C7,12 8.5,10.5 8.5,9 L8.5,6 C8.5,4 7,2 4.5,2 Z M4.5,5 L4.5,9',
    [PieceType.KNIGHT]:
      'M4.5,2 C2,2 1,3.5 1,5 L1,8 C1,9.5 2.5,11 4.5,11 L5.5,11 L5.5,8 L6.5,8 L6.5,11 L7.5,11 C8,11 8.5,10.5 8.5,9 L8.5,6 C8.5,4.5 7.5,3 6,3 L6,5 L4,5 L4,3 C3,3 2.5,3.5 2.5,4.5 L2.5,4 C2,4 2,4 2,4 L2,6 L4,6 L4,2 Z',
    [PieceType.ROOK]:
      'M4.5,1.5 L1,1.5 L1,2 L2,2 L2,11 L3,11 L3,2 L6,2 L6,11 L7,11 L7,2 L8,2 L8,1.5 L4.5,1.5 Z',
    [PieceType.CANNON]:
      'M4.5,2 C3,2 1.5,3 1.5,4.5 L1.5,9 C1.5,10.5 3,11.5 4.5,11.5 C6,11.5 7.5,10.5 7.5,9 L7.5,4.5 C7.5,3 6,2 4.5,2 Z M3,5 L6,5',
    [PieceType.PAWN]:
      'M4.5,3 C3,3 2,4 2,5.5 L2,9 C2,10.5 3.5,11.5 4.5,11.5 C5.5,11.5 7,10.5 7,9 L7,5.5 C7,4 6,3 4.5,3 Z',
  },
  [Side.BLACK]: {
    [PieceType.KING]:
      'M4.5,2 C3,2 1.5,3.5 1.5,5 L1.5,9 C1.5,10.5 3,12 4.5,12 C6,12 7.5,10.5 7.5,9 L7.5,5 C7.5,3.5 6,2 4.5,2 Z M2.5,5 L6.5,5 M4.5,2 L4.5,5',
    [PieceType.ADVISOR]:
      'M4.5,3 C3,3 2,4 2,5 L2,8 C2,9 3,10 4.5,10 C6,10 7,9 7,8 L7,5 C7,4 6,3 4.5,3 Z M3,6 L6,6 M4.5,3 L4.5,5',
    [PieceType.BISHOP]:
      'M4.5,2 C2,2 0.5,4 0.5,6 L0.5,9 C0.5,10.5 2,12 4.5,12 C7,12 8.5,10.5 8.5,9 L8.5,6 C8.5,4 7,2 4.5,2 Z M4.5,5 L4.5,9',
    [PieceType.KNIGHT]:
      'M4.5,2 C2,2 1,3.5 1,5 L1,8 C1,9.5 2.5,11 4.5,11 L5.5,11 L5.5,8 L6.5,8 L6.5,11 L7.5,11 C8,11 8.5,10.5 8.5,9 L8.5,6 C8.5,4.5 7.5,3 6,3 L6,5 L4,5 L4,3 C3,3 2.5,3.5 2.5,4.5 L2.5,4 C2,4 2,4 2,4 L2,6 L4,6 L4,2 Z',
    [PieceType.ROOK]:
      'M4.5,1.5 L1,1.5 L1,2 L2,2 L2,11 L3,11 L3,2 L6,2 L6,11 L7,11 L7,2 L8,2 L8,1.5 L4.5,1.5 Z',
    [PieceType.CANNON]:
      'M4.5,2 C3,2 1.5,3 1.5,4.5 L1.5,9 C1.5,10.5 3,11.5 4.5,11.5 C6,11.5 7.5,10.5 7.5,9 L7.5,4.5 C7.5,3 6,2 4.5,2 Z M3,5 L6,5',
    [PieceType.PAWN]:
      'M4.5,3 C3,3 2,4 2,5.5 L2,9 C2,10.5 3.5,11.5 4.5,11.5 C5.5,11.5 7,10.5 7,9 L7,5.5 C7,4 6,3 4.5,3 Z',
  },
};

export const Piece: React.FC<PieceProps> = ({
  type,
  side,
  isSelected = false,
  size = 48,
  onClick,
}) => {
  const pieceSize = size;
  const fontSize = pieceSize * 0.5;
  const name = pieceNames[side][type];

  return (
    <motion.div
      className={`chess-piece piece-${side.toLowerCase()} piece-${type.toLowerCase()} ${
        isSelected ? 'selected' : ''
      }`}
      style={{
        width: pieceSize,
        height: pieceSize,
        fontSize,
      }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
    >
      <svg
        viewBox="0 0 9 13"
        width="100%"
        height="100%"
        className="piece-svg"
      >
        <path
          d={pieceSvgPaths[side][type]}
          fill={side === Side.RED ? '#c41e3a' : '#1a1a1a'}
          stroke={side === Side.RED ? '#8b0000' : '#000000'}
          strokeWidth="0.2"
        />
      </svg>
      <span
        className="piece-character"
        style={{
          color: '#fff',
          textShadow:
            side === Side.RED
              ? '0 0 2px #8b0000'
              : '0 0 2px #000000',
        }}
      >
        {name}
      </span>
    </motion.div>
  );
};
