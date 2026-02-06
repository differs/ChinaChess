import React from 'react';
import './MoveMarker.css';

interface MoveMarkerProps {
  type?: 'dot' | 'ring';
  color?: string;
}

export const MoveMarker: React.FC<MoveMarkerProps> = ({
  type = 'dot',
  color,
}) => {
  if (type === 'ring') {
    return (
      <div
        className="move-marker move-marker-ring"
        style={{ borderColor: color || 'rgba(0, 0, 0, 0.3)' }}
      />
    );
  }

  return (
    <div
      className="move-marker move-marker-dot"
      style={{ backgroundColor: color || 'rgba(0, 0, 0, 0.3)' }}
    />
  );
};
