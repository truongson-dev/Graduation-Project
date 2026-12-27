import React, { useState, forwardRef } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff, AlertCircle, Mail, LockKeyhole, UserRound, KeyRound } from 'lucide-react';
import { cn } from '@/core/utils/cn';

export interface InputFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  id: string;
  label: string;
  type?: 'text' | 'email' | 'password';
  icon?: string;
  error?: string;
  helperText?: string;
  headerRightAction?: React.ReactNode;
}

export const InputField = forwardRef<HTMLInputElement, InputFieldProps>(
  (
    {
      id,
      label,
      type = 'text',
      icon,
      error,
      helperText,
      headerRightAction,
      className,
      required = false,
      autoComplete,
      placeholder,
      value,
      onChange,
      ...restProps
    },
    ref,
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const isPasswordField = type === 'password';
    const effectiveType = isPasswordField && showPassword ? 'text' : type;
    const FieldIcon = icon === 'mail' ? Mail : icon === 'person' ? UserRound : icon === 'lock_reset' ? KeyRound : LockKeyhole;

    return (
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <Label
            htmlFor={id}
            className="text-xs font-semibold text-slate-700 uppercase tracking-wider"
          >
            {label}
          </Label>
          {headerRightAction && <div>{headerRightAction}</div>}
        </div>

        <div className="relative">
          {icon && (
            <FieldIcon className="absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 pointer-events-none text-slate-500" aria-hidden="true" />
          )}

          <Input
            ref={ref}
            id={id}
            name={id}
            type={effectiveType}
            placeholder={placeholder}
            required={required}
            autoComplete={autoComplete}
            value={value}
            onChange={onChange}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : helperText ? `${id}-helper` : undefined}
            className={cn(
              'auth-input h-11 w-full rounded-xl border text-base transition-colors bg-white text-slate-800 placeholder:text-slate-500 md:text-sm',
              icon ? 'pl-10' : 'pl-3.5',
              isPasswordField ? 'pr-11' : 'pr-4',
              error
                ? 'border-red-400 focus-visible:border-red-500 focus-visible:ring-red-500/20 bg-red-50/20'
                : 'border-slate-200 focus-visible:border-ink-1 focus-visible:ring-ink-1/20 hover:border-slate-300',
              className,
            )}
            {...restProps}
          />

          {isPasswordField && (
            <button
              type="button"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              onClick={() => setShowPassword(!showPassword)}
              className="auth-password-toggle absolute right-0.5 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:text-slate-600 cursor-pointer transition-colors"
            >
              {showPassword ? <Eye className="size-4.5" /> : <EyeOff className="size-4.5" />}
            </button>
          )}
        </div>

        {error && (
          <p id={`${id}-error`} className="text-xs text-red-700 mt-1 flex items-center gap-1">
            <AlertCircle className="size-3.5 shrink-0" />
            <span>{error}</span>
          </p>
        )}

        {!error && helperText && (
          <p id={`${id}-helper`} className="mt-1 text-xs text-slate-500">
            {helperText}
          </p>
        )}
      </div>
    );
  },
);

InputField.displayName = 'InputField';
