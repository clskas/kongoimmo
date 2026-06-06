import { ButtonHTMLAttributes, ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary";
  children: ReactNode;
};

export function Button({ variant = "primary", className = "", children, ...props }: Props) {
  const base = "w-full rounded-btn text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-50";
  const styles =
    variant === "primary"
      ? "bg-gold text-white py-3"
      : "bg-transparent text-gray-500 border border-[#e0d4c0] py-2.5";
  return (
    <button className={`${base} ${styles} ${className}`} {...props}>
      {children}
    </button>
  );
}
