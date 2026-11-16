import type { ReactNode } from 'react';

interface CardProps {
  title?: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  noPadding?: boolean;
}

export const Card = ({ title, icon, action, children, noPadding = false }: CardProps) => (
  <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
    {title && (
      <div className="flex items-center justify-between border-b border-black/[0.06] px-6 py-4 bg-white">
        <div className="flex items-center gap-2">
          {icon}
          <h2 className="text-base font-semibold tracking-tight text-[#1D1D1F]">{title}</h2>
        </div>
        {action}
      </div>
    )}
    <div className={noPadding ? '' : 'p-6'}>{children}</div>
  </section>
);

