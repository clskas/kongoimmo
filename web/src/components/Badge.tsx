import { ReactNode } from "react";

const variants = {
  success: "bg-[#EAF3DE] text-forest",
  warning: "bg-cream text-gold",
  danger: "bg-[#FCEBEB] text-alert",
  info: "bg-[#E6F1FB] text-info",
  neutral: "bg-cream text-earth",
};

type BadgeProps = {
  children: ReactNode;
  variant?: keyof typeof variants;
  className?: string;
};

export function Badge({ children, variant = "neutral", className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-xl px-2 py-0.5 text-[9px] font-semibold ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
