import React from 'react';
import './Card.css';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  interactive?: boolean;
  glow?: boolean;
  className?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  header,
  footer,
  interactive = false,
  glow = false,
  className = '',
  ...props
}) => {
  return (
    <div
      className={`org-card ${interactive ? 'org-card-interactive' : ''} ${
        glow ? 'org-card-glow' : ''
      } ${className}`}
      {...props}
    >
      {header && <div className="org-card-header">{header}</div>}
      <div className="org-card-body">{children}</div>
      {footer && <div className="org-card-footer">{footer}</div>}
    </div>
  );
};

