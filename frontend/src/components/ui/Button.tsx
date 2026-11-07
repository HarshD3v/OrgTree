import React from 'react';
import './Button.css';
import { LoadingSpinner } from './LoadingSpinner';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  className = '',
  disabled,
  ...props
}) => {
  return (
    <button
      className={`org-btn org-btn-${variant} org-btn-${size} ${isLoading ? 'is-loading' : ''} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="org-btn-spinner">
          <LoadingSpinner size="sm" />
        </span>
      ) : (
        leftIcon && <span className="org-btn-icon left">{leftIcon}</span>
      )}
      <span className="org-btn-text">{children}</span>
      {!isLoading && rightIcon && <span className="org-btn-icon right">{rightIcon}</span>}
    </button>
  );
};

