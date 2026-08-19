import React, { forwardRef } from 'react';
import { AlertCircle } from 'lucide-react';

export interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const FormInput = forwardRef<HTMLInputElement, FormInputProps>(
  ({ className = '', error, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={`w-full bg-white dark:bg-slate-900 border ${
          error
            ? 'border-brand-error focus:ring-brand-error/30'
            : 'border-slate-200 dark:border-slate-700 focus:ring-brand-blue/30 focus:border-brand-blue'
        } text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 disabled:opacity-60 disabled:bg-slate-100 dark:disabled:bg-slate-800/50 transition-colors ${className}`}
        {...props}
      />
    );
  }
);
FormInput.displayName = 'FormInput';

export interface FormSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
}

export const FormSelect = forwardRef<HTMLSelectElement, FormSelectProps>(
  ({ className = '', error, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={`w-full bg-white dark:bg-slate-900 border ${
          error
            ? 'border-brand-error focus:ring-brand-error/30'
            : 'border-slate-200 dark:border-slate-700 focus:ring-brand-blue/30 focus:border-brand-blue'
        } text-slate-900 dark:text-slate-100 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 disabled:opacity-60 transition-colors ${className}`}
        {...props}
      >
        {children}
      </select>
    );
  }
);
FormSelect.displayName = 'FormSelect';

export interface FormTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const FormTextarea = forwardRef<HTMLTextAreaElement, FormTextareaProps>(
  ({ className = '', error, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={`w-full bg-white dark:bg-slate-900 border ${
          error
            ? 'border-brand-error focus:ring-brand-error/30'
            : 'border-slate-200 dark:border-slate-700 focus:ring-brand-blue/30 focus:border-brand-blue'
        } text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 disabled:opacity-60 transition-colors ${className}`}
        {...props}
      />
    );
  }
);
FormTextarea.displayName = 'FormTextarea';

export const FormLabel: React.FC<{
  htmlFor?: string;
  children: React.ReactNode;
  required?: boolean;
  className?: string;
}> = ({ htmlFor, children, required, className = '' }) => (
  <label
    htmlFor={htmlFor}
    className={`block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider ${className}`}
  >
    {children}
    {required && <span className="text-brand-error ml-1">*</span>}
  </label>
);

export const FormError: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  if (!children) return null;
  return (
    <div className="text-xs font-semibold text-brand-error mt-1 flex items-center">
      <AlertCircle className="w-3.5 h-3.5 mr-1 flex-shrink-0" />
      <span>{children}</span>
    </div>
  );
};

export const FormField: React.FC<{
  label?: string;
  htmlFor?: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ label, htmlFor, required, error, children, className = '' }) => (
  <div className={`space-y-1 ${className}`}>
    {label && <FormLabel htmlFor={htmlFor} required={required}>{label}</FormLabel>}
    {children}
    <FormError>{error}</FormError>
  </div>
);
