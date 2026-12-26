import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant?: ButtonVariant;
  children: ReactNode;
  /** When set with disabled, explains why the action is unavailable (visible + announced). */
  disabledReason?: string;
}

export function Button({
  variant = 'secondary',
  disabled,
  disabledReason,
  children,
  className,
  ...rest
}: ButtonProps) {
  const reasonId = useId();
  return (
    <>
      <button
        type="button"
        className={`btn btn--${variant}${className ? ` ${className}` : ''}`}
        disabled={disabled}
        aria-describedby={disabled && disabledReason ? reasonId : undefined}
        {...rest}
      >
        {children}
      </button>
      {disabled && disabledReason ? (
        <span id={reasonId} className="btn__reason">
          {disabledReason}
        </span>
      ) : null}
    </>
  );
}
