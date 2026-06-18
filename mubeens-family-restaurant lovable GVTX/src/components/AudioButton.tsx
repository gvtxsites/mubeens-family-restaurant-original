import React from 'react';
import { playSoftChime } from '../audio';

interface AudioButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children?: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'gold' | 'danger' | 'ghost' | 'none';
  className?: string;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
}

export default function AudioButton({
  children,
  onClick,
  variant = 'primary',
  className = '',
  ...props
}: AudioButtonProps) {
  
  const handleInteraction = (e: React.MouseEvent<HTMLButtonElement>) => {
    playSoftChime();
    if (onClick) {
      onClick(e);
    }
  };

  const baseStyles = "relative inline-flex items-center justify-center font-medium transition-all duration-300 rounded-lg active:scale-95 disabled:opacity-50 disabled:pointer-events-none cursor-pointer focus:outline-none";
  
  const variantStyles = {
    primary: "px-5 py-2.5 bg-[#6D0F1B] hover:bg-[#D4A017] text-white hover:text-[#6D0F1B] border border-[#D4A017]/30 shadow-[0_4px_12px_rgba(109,15,27,0.3)]",
    secondary: "px-5 py-2.5 bg-[#1A0306] hover:bg-[#2D060B] text-white/90 border border-[#D4A017]/20 hover:border-[#D4A017] transition-all",
    gold: "px-5 py-2.5 bg-[#D4A017] hover:bg-[#E5B52C] text-[#2D060B] font-bold shadow-[0_0_15px_rgba(212,160,23,0.35)] hover:shadow-[0_0_25px_rgba(212,160,23,0.5)]",
    danger: "px-5 py-2.5 bg-red-900/80 hover:bg-red-800 text-white border border-red-500/20",
    ghost: "px-3 py-1.5 bg-transparent hover:bg-[#6D0F1B]/40 text-white/80 hover:text-white border border-transparent hover:border-[#D4A017]/20",
    none: "" // raw button
  };

  const finalClass = variant === 'none' 
    ? `${className} active:scale-95 transition-transform duration-200 cursor-pointer` 
    : `${baseStyles} ${variantStyles[variant]} ${className}`;

  return (
    <button onClick={handleInteraction} className={finalClass} {...props}>
      {children}
    </button>
  );
}
