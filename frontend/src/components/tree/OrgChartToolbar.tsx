import React, { useState, useEffect, useRef } from 'react';
import './OrgChartToolbar.css';
import { Button } from '../ui/Button';
import { api } from '../../services/api';
import { Employee } from '../../types';
import {
  Search,
  X,
  Plus,
  Maximize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ArrowDownUp,
  ArrowLeftRight,
  Eye,
  EyeOff,
  FoldVertical,
  UnfoldVertical,
} from 'lucide-react';

interface OrgChartToolbarProps {
  onAddEmployee: () => void;
  onFitView: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  direction: 'TB' | 'LR';
  onToggleDirection: () => void;
  focusEmployee: Employee | null;
  onClearFocus: () => void;
  selectedEmployee: Employee | null;
  onClearSelection: () => void;
  onSelectSearchEmployee: (emp: Employee) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  allCollapsed: boolean;
}

export const OrgChartToolbar: React.FC<OrgChartToolbarProps> = ({
  onAddEmployee,
  onFitView,
  onZoomIn,
  onZoomOut,
  onResetView,
  direction,
  onToggleDirection,
  focusEmployee,
  onClearFocus,
  selectedEmployee,
  onClearSelection,
  onSelectSearchEmployee,
  onExpandAll,
  onCollapseAll,
  allCollapsed,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Employee[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Debounced search against real C++ backend endpoint
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setIsDropdownOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await api.searchEmployees(searchQuery.trim());
        setSearchResults(res.matches || []);
        setIsDropdownOpen(true);
      } catch (err) {
        setSearchResults([]);
        setIsDropdownOpen(true);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Click outside listener for search dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectResult = (emp: Employee) => {
    onSelectSearchEmployee(emp);
    setIsDropdownOpen(false);
    setSearchQuery('');
  };

  return (
    <div className="org-chart-toolbar">
      {/* Left: Search input & live results */}
      <div className="toolbar-search-section" ref={dropdownRef}>
        <div className="search-input-wrapper">
          <Search size={14} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search by ID, Name or Role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => searchQuery.trim() && setIsDropdownOpen(true)}
            aria-label="Search employees"
          />
          {searchQuery && (
            <button
              className="search-clear-btn"
              onClick={() => {
                setSearchQuery('');
                setIsDropdownOpen(false);
              }}
              title="Clear search"
              aria-label="Clear search query"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Search Results Dropdown */}
        {isDropdownOpen && (
          <div className="search-dropdown">
            {isSearching ? (
              <div className="search-dropdown-status">Searching C++ engine...</div>
            ) : searchResults.length > 0 ? (
              <ul className="search-results-list">
                {searchResults.map((emp) => (
                  <li
                    key={emp.id}
                    className="search-result-item"
                    onClick={() => handleSelectResult(emp)}
                  >
                    <div className="result-main">
                      <span className="result-name">{emp.name}</span>
                      <span className="result-id">{emp.id}</span>
                    </div>
                    <div className="result-sub">
                      <span>{emp.designation}</span>
                      <span className="result-dept">{emp.department}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="search-dropdown-status empty">
                No matching employee found
              </div>
            )}
          </div>
        )}
      </div>

      {/* Middle: Contextual Status Pills (Focus Mode & Subtree Highlight) */}
      <div className="toolbar-middle-section">
        {focusEmployee && (
          <div className="toolbar-focus-pill">
            <Eye size={13} className="focus-pill-icon" />
            <span className="focus-pill-text">
              Focused: <strong>{focusEmployee.name}</strong>
            </span>
            <button
              className="focus-pill-close"
              onClick={onClearFocus}
              title="Exit Focus View (Show Full Organization)"
            >
              <EyeOff size={12} />
              <span>Full Org</span>
            </button>
          </div>
        )}

        {selectedEmployee && (
          <div className="toolbar-selection-pill">
            <span className="selection-pill-dot" />
            <span className="selection-pill-text">
              Subtree: <strong>{selectedEmployee.name}</strong>
            </span>
            <button
              className="selection-pill-clear"
              onClick={onClearSelection}
              title="Clear subtree highlight (Restore normal view)"
              aria-label="Clear highlight"
            >
              <X size={12} />
              <span>Clear Highlight</span>
            </button>
          </div>
        )}
      </div>

      {/* Right: Controls & Actions */}
      <div className="toolbar-controls-section">
        {/* Expand / Collapse All */}
        <button
          className="toolbar-icon-btn"
          onClick={allCollapsed ? onExpandAll : onCollapseAll}
          title={allCollapsed ? 'Expand All Branches' : 'Collapse All Branches'}
          aria-label={allCollapsed ? 'Expand All Branches' : 'Collapse All Branches'}
        >
          {allCollapsed ? <UnfoldVertical size={15} /> : <FoldVertical size={15} />}
        </button>

        {/* Layout Direction */}
        <button
          className="toolbar-icon-btn"
          onClick={onToggleDirection}
          title={direction === 'TB' ? 'Switch to Horizontal Layout (Left-to-Right)' : 'Switch to Vertical Layout (Top-to-Bottom)'}
          aria-label="Toggle layout direction"
        >
          {direction === 'TB' ? <ArrowLeftRight size={15} /> : <ArrowDownUp size={15} />}
        </button>

        <div className="toolbar-divider" />

        {/* Zoom & Fit */}
        <button
          className="toolbar-icon-btn"
          onClick={onZoomIn}
          title="Zoom In"
          aria-label="Zoom in"
        >
          <ZoomIn size={15} />
        </button>

        <button
          className="toolbar-icon-btn"
          onClick={onZoomOut}
          title="Zoom Out"
          aria-label="Zoom out"
        >
          <ZoomOut size={15} />
        </button>

        <button
          className="toolbar-icon-btn"
          onClick={onFitView}
          title="Fit Hierarchy to Screen"
          aria-label="Fit to screen"
        >
          <Maximize2 size={15} />
        </button>

        <button
          className="toolbar-icon-btn"
          onClick={onResetView}
          title="Reset View and Clear Highlights"
          aria-label="Reset view"
        >
          <RotateCcw size={15} />
        </button>

        <div className="toolbar-divider" />

        {/* Global Add Employee */}
        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus size={14} />}
          onClick={onAddEmployee}
          title="Add a new employee to organization"
        >
          Add Employee
        </Button>
      </div>
    </div>
  );
};
