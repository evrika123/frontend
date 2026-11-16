import type { ReactNode } from 'react';

type BadgeVariant = 'info' | 'success' | 'warning' | 'danger' | 'neutral';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
}

const STYLES: Record<BadgeVariant, string> = {
  info: 'border-[#0071E3]/20 bg-[#0071E3]/10 text-[#0071E3]',
  success: 'border-[#34C759]/20 bg-[#34C759]/10 text-[#1B8738]',
  warning: 'border-[#FF9500]/20 bg-[#FF9500]/10 text-[#B25E00]',
  danger: 'border-[#FF3B30]/20 bg-[#FF3B30]/10 text-[#D70015]',
  neutral: 'border-black/[0.06] bg-black/[0.04] text-[#6E6E73]',
};

export const Badge = ({ children, variant = 'neutral' }: BadgeProps) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight ${STYLES[variant]}`}
  >
    {children}
  </span>
);

