import React from 'react';

interface CornerBracketProps {
  color?: string;
  size?: number;
  className?: string;
}

export const CornerBracket: React.FC<CornerBracketProps> = ({
  color = '#00E5FF',
  size = 8,
  className = '',
}) => {
  const stroke = { borderColor: color, width: size, height: size };
  return (
    <div className={`pointer-events-none absolute inset-0 z-10 ${className}`} aria-hidden="true">
      <span className="absolute left-0 top-0 border-l-2 border-t-2" style={stroke} />
      <span className="absolute right-0 top-0 border-r-2 border-t-2" style={stroke} />
      <span className="absolute bottom-0 left-0 border-b-2 border-l-2" style={stroke} />
      <span className="absolute bottom-0 right-0 border-b-2 border-r-2" style={stroke} />
    </div>
  );
};
