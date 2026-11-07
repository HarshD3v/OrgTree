import React, { useEffect } from 'react';
import './Modal.css';
import { X } from 'lucide-react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = '540px',
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="org-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="org-modal-container"
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="org-modal-header">
          <div className="org-modal-title-group">
            <h2 className="org-modal-title">{title}</h2>
            {subtitle && <p className="org-modal-subtitle">{subtitle}</p>}
          </div>
          <button className="org-modal-close" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <div className="org-modal-body">{children}</div>

        {footer && <div className="org-modal-footer">{footer}</div>}
      </div>
    </div>
  );
};

