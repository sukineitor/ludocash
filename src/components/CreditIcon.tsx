import React from 'react';

interface CreditIconProps {
  className?: string;
}

export const CreditIcon: React.FC<CreditIconProps> = ({ className = 'h-4 w-4' }) => {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-cyan-200/50 shadow-sm ${className}`}
    >
      <img
        src="/assets/aistudio/1797223276226_e0fa98ba.png"
        alt=""
        className="h-full w-full object-cover scale-[1.48] select-none"
        draggable={false}
      />
    </span>
  );
};
