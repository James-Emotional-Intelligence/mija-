import React from 'react';
import { Modal } from './Modal';
import { AlertTriangle, Loader } from 'lucide-react';

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'primary';
  loading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Xác nhận',
  cancelText = 'Hủy',
  variant = 'danger',
  loading = false,
}) => {
  const buttonVariantClass =
    variant === 'danger'
      ? 'bg-brand-error hover:bg-red-700 text-white'
      : variant === 'warning'
      ? 'bg-amber-600 hover:bg-amber-700 text-white'
      : 'bg-brand-navy hover:bg-brand-navy/95 text-white';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="sm">
      <div className="space-y-4 font-sans">
        <div className="flex items-start space-x-3">
          <div className={`p-2.5 rounded-2xl flex-shrink-0 ${
            variant === 'danger' ? 'bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-300' : 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300'
          }`}>
            <AlertTriangle className="h-5 w-5" />
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium pt-1">
            {message}
          </p>
        </div>

        <div className="pt-2 flex space-x-3">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-xs rounded-xl transition-all cursor-pointer disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`flex-1 py-2.5 font-bold text-xs rounded-xl transition-all flex items-center justify-center cursor-pointer shadow-md disabled:opacity-50 ${buttonVariantClass}`}
          >
            {loading ? <Loader className="h-4 w-4 animate-spin mr-1.5" /> : confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
};
