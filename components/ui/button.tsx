import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "quiet";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

export function Button({ children, onClick, variant = "primary", type = "button", disabled = false, className = "", ...props }: ButtonProps) {
  const colors = variant === "primary"
    ? "bg-brand text-white shadow-sm shadow-blue-100 hover:bg-brand-dark"
    : variant === "secondary"
      ? "border border-line bg-white text-slate-700 hover:bg-slate-50"
      : "text-slate-600 hover:bg-slate-100";
  return <button {...props} type={type} disabled={disabled} onClick={onClick} className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${colors} ${className}`}>{children}</button>;
}
