import React from 'react';
import './EmptyState.css';
import { Badge } from './Badge';

export interface EmptyStateProps {
  icon: React.ReactNode;
  badge?: string;
  badgeVariant?: 'cyan' | 'purple' | 'green' | 'amber' | 'red' | 'neutral';
  title: string;
  description: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  featuresList?: string[];
  codeSnippet?: string;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  badge,
  badgeVariant = 'cyan',
  title,
  description,
  action,
  secondaryAction,
  featuresList,
  codeSnippet,
  className = '',
}) => {
  return (
    <div className={`empty-state-container ${className}`}>
      <div className="empty-state-icon-box">{icon}</div>

      {badge && (
        <Badge variant={badgeVariant} size="sm" className="empty-state-badge">
          {badge}
        </Badge>
      )}

      <h3 className="empty-state-title">{title}</h3>
      <p className="empty-state-description">{description}</p>

      {featuresList && featuresList.length > 0 && (
        <div className="empty-state-features">
          <div className="features-heading">Upcoming Capabilities:</div>
          <ul className="features-list">
            {featuresList.map((feat, i) => (
              <li key={i} className="features-item">
                <span className="features-bullet">✦</span>
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {codeSnippet && (
        <div className="empty-state-snippet">
          <pre>
            <code>{codeSnippet}</code>
          </pre>
        </div>
      )}

      {(action || secondaryAction) && (
        <div className="empty-state-actions">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
};

