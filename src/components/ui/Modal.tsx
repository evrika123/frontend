import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export const Modal = ({ title, onClose, children }: ModalProps) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm animate-in fade-in duration-150">
    <div className="w-full max-w-md rounded-3xl border border-black/[0.08] bg-white p-6 md:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.15)]">
      <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
        <h3 className="text-base font-semibold tracking-tight text-[#1D1D1F]">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F5F5F7] text-[#86868B] transition hover:bg-[#E5E5EA] hover:text-[#1D1D1F]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-4">{children}</div>
    </div>
  </div>
);

