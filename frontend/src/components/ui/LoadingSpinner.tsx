import React from 'react';
import './LoadingSpinner.css';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  label?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  className = '',
  label,
}) => {
  return (
    <div className={`spinner-wrapper ${className}`}>
      <div className={`spinner-ring spinner-${size}`} role="status">
        <span className="sr-only">Loading...</span>
      </div>
      {label && <span className="spinner-label">{label}</span>}
    </div>
  );
};

