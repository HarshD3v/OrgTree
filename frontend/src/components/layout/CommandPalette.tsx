import React, { useState, useEffect, useRef, useMemo } from 'react';
import './CommandPalette.css';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import {
  Search,
  LayoutGrid,
  Network,
  Users,
  Cpu,
  Terminal,
  Settings,
  Sparkles,
  UserPlus,
  FolderOpen,
  ArrowRight,
  CornerDownLeft,
  X,
} from 'lucide-react';

interface PaletteItem {
  id: string;
  category: 'Navigation' | 'Actions' | 'Employees';
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose }) => {
  const { setActivePage, organization, setIsWelcomeOpen, refreshOrganization, notify } = useApp();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const employees = useMemo(() => organization?.employees || [], [organization]);

  const items = useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = [
      // Navigation
      {
        id: 'nav-overview',
        category: 'Navigation',
        title: 'Executive Overview',
        subtitle: 'Key organization metrics and structure at a glance',
        icon: <LayoutGrid size={15} />,
        onSelect: () => {
          setActivePage('overview');
          onClose();
        },
      },
      {
        id: 'nav-tree',
        category: 'Navigation',
        title: 'Interactive Org Chart',
        subtitle: 'Explore hierarchical tree, branches, and employee nodes',
        icon: <Network size={15} />,
        onSelect: () => {
          setActivePage('tree');
          onClose();
        },
      },
      {
        id: 'nav-employees',
        category: 'Navigation',
        title: 'Employee Directory',
        subtitle: 'Search, filter, and inspect full roster',
        icon: <Users size={15} />,
        onSelect: () => {
          setActivePage('employees');
          onClose();
        },
      },
      {
        id: 'nav-algorithms',
        category: 'Navigation',
        title: 'Algorithm Lab',
        subtitle: 'Step through C++ Preorder, Postorder, and Level-order traces',
        icon: <Cpu size={15} />,
        onSelect: () => {
          setActivePage('algorithms');
          onClose();
        },
      },
      {
        id: 'nav-console',
        category: 'Navigation',
        title: 'Command Console',
        subtitle: 'macOS terminal interface for C++ ADS commands',
        icon: <Terminal size={15} />,
        onSelect: () => {
          setActivePage('console');
          onClose();
        },
      },
      {
        id: 'nav-settings',
        category: 'Navigation',
        title: 'Application Settings',
        subtitle: 'Diagnostics, persistence configuration, and environment details',
        icon: <Settings size={15} />,
        onSelect: () => {
          setActivePage('settings');
          onClose();
        },
      },

      // Actions
      {
        id: 'act-sample',
        category: 'Actions',
        title: 'Load Sample Tech Hierarchy',
        subtitle: 'Populate in-memory tree with default tech company dataset',
        icon: <Sparkles size={15} />,
        onSelect: async () => {
          try {
            const res = await api.loadOrganization({ loadSample: true });
            notify(res.message || 'Sample organization loaded successfully!', 'success', 'Sample Org');
            await refreshOrganization();
          } catch (err: any) {
            notify(err.message || 'Failed to load sample dataset', 'error', 'Load Failed');
          }
          onClose();
        },
      },
      {
        id: 'act-manage',
        category: 'Actions',
        title: 'Manage Dataset & Persistence',
        subtitle: 'Open or create new organization tree files',
        icon: <FolderOpen size={15} />,
        onSelect: () => {
          setIsWelcomeOpen(true);
          onClose();
        },
      },
      {
        id: 'act-add-emp',
        category: 'Actions',
        title: 'Add Employee',
        subtitle: 'Navigate to directory to insert employee under a manager',
        icon: <UserPlus size={15} />,
        onSelect: () => {
          setActivePage('employees');
          onClose();
        },
      },
    ];

    // Employee search matches
    if (employees.length > 0 && query.trim()) {
      const q = query.toLowerCase();
      const matched = employees
        .filter(
          (e) =>
            e.name.toLowerCase().includes(q) ||
            e.id.toLowerCase().includes(q) ||
            e.designation.toLowerCase().includes(q) ||
            e.department.toLowerCase().includes(q),
        )
        .slice(0, 6);

      for (const emp of matched) {
        list.push({
          id: `emp-${emp.id}`,
          category: 'Employees',
          title: `${emp.name} [${emp.id}]`,
          subtitle: `${emp.designation} · ${emp.department}`,
          icon: <Users size={14} />,
          onSelect: () => {
            setActivePage('tree');
            onClose();
          },
        });
      }
    }

    return list;
  }, [employees, query, setActivePage, setIsWelcomeOpen, refreshOrganization, notify, onClose]);

  const filteredItems = useMemo(() => {
    if (!query.trim()) return items.filter((item) => item.category !== 'Employees');
    const q = query.toLowerCase();
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
        item.category.toLowerCase().includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [filteredItems]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredItems.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % Math.max(1, filteredItems.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        filteredItems[selectedIndex].onSelect();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="command-palette-backdrop" onClick={onClose}>
      <div className="command-palette-modal" onClick={(e) => e.stopPropagation()} onKeyDown={handleKeyDown}>
        {/* Search Input Bar */}
        <div className="palette-input-wrapper">
          <Search size={16} className="palette-search-icon" />
          <input
            ref={inputRef}
            type="text"
            className="palette-input"
            placeholder="Type a command or search employees..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query ? (
            <button className="palette-clear-btn" onClick={() => setQuery('')} aria-label="Clear query">
              <X size={14} />
            </button>
          ) : (
            <span className="palette-kbd-hint">ESC to close</span>
          )}
        </div>

        {/* Results List */}
        <div className="palette-results-list" ref={listRef}>
          {filteredItems.length === 0 ? (
            <div className="palette-empty-state">No matching commands or employees found.</div>
          ) : (
            filteredItems.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={item.id}
                  className={`palette-item ${isSelected ? 'selected' : ''}`}
                  onClick={() => item.onSelect()}
                  onMouseEnter={() => setSelectedIndex(idx)}
                >
                  <div className="palette-item-icon">{item.icon}</div>
                  <div className="palette-item-text">
                    <span className="palette-item-title">{item.title}</span>
                    {item.subtitle && <span className="palette-item-sub">{item.subtitle}</span>}
                  </div>
                  <div className="palette-item-action">
                    {isSelected ? <CornerDownLeft size={13} /> : <ArrowRight size={12} className="palette-arrow" />}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Palette Footer */}
        <div className="palette-footer">
          <div className="palette-footer-keys">
            <span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span>
            <span><kbd>↵</kbd> Select</span>
            <span><kbd>esc</kbd> Dismiss</span>
          </div>
          <span className="palette-footer-brand">OrgTree Command Bar</span>
        </div>
      </div>
    </div>
  );
};
