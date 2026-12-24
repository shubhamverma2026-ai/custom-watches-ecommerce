import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface AdminModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: 'md' | 'lg' | '2xl';
}

const WIDTH_CLASSES = {
  md: 'max-w-md',
  lg: 'max-w-xl',
  '2xl': 'max-w-3xl',
};

export function AdminModal({
  isOpen,
  title,
  subtitle,
  onClose,
  children,
  maxWidth = '2xl',
}: AdminModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${WIDTH_CLASSES[maxWidth]} max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-neutral-200 overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-neutral-100 bg-brand-cream/40 px-6 py-4">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-brand-ink">
              {title}
            </h2>
            {subtitle && <p className="text-xs text-neutral-600 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-white hover:text-neutral-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
