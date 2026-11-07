import React from 'react';
import './Badge.css';

export interface BadgeProps {
  children: React.ReactNode;
  variant?:
    | 'cyan'
    | 'purple'
    | 'green'
    | 'amber'
    | 'red'
    | 'neutral'
    | 'primary'
    | 'info'
    | 'success'
    | 'warning'
    | 'danger';
  size?: 'sm' | 'md';
  dot?: boolean;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  dot = false,
  className = '',
}) => {
  return (
    <span className={`org-badge org-badge-${variant} org-badge-${size} ${className}`}>
      {dot && <span className="org-badge-dot" />}
      <span className="org-badge-label">{children}</span>
    </span>
  );
};

