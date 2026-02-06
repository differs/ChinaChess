import React from 'react';
import './Square.css';

interface SquareProps {
  x: number;
  y: number;
  isDark: boolean;
  isSelected: boolean;
  isLastMove: boolean;
  isTarget: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children?: React.ReactNode;
}

export const Square: React.FC<SquareProps> = ({
  x,
  y,
  isDark,
  isSelected,
  isLastMove,
  isTarget,
  disabled,
  onClick,
  children,
}) => {
  return (
    <div
      className={`square ${isDark ? 'dark' : 'light'} ${
        isSelected ? 'selected' : ''
      } ${isLastMove ? 'last-move' : ''} ${isTarget ? 'target' : ''} ${
        disabled ? 'disabled' : ''
      }`}
      data-testid={`square-${x}-${y}`}
      onClick={disabled ? undefined : onClick}
    >
      {children}
    </div>
  );
};
