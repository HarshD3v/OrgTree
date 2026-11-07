import React, { useState } from 'react';
import './Sidebar.css';
import { useApp } from '../../context/AppContext';
import { PageId } from '../../types';
import {
  LayoutGrid,
  Network,
  Users,
  Cpu,
  Terminal,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Database,
} from 'lucide-react';

interface NavItem {
  id: PageId;
  label: string;
  icon: React.ReactNode;
}

export const Sidebar: React.FC = () => {
  const { activePage, setActivePage, organization, setIsWelcomeOpen } = useApp();

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('orgtree_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('orgtree_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutGrid size={16} /> },
    { id: 'tree', label: 'Org Chart', icon: <Network size={16} /> },
    { id: 'employees', label: 'Employees', icon: <Users size={16} /> },
    { id: 'algorithms', label: 'Algorithm Lab', icon: <Cpu size={16} /> },
    { id: 'console', label: 'Command Console', icon: <Terminal size={16} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={16} /> },
  ];

  const orgLabel =
    organization && !organization.empty && organization.rootId
      ? organization.employees?.find((e) => e.id === organization.rootId)?.department || 'Executive'
      : 'Executive';

  return (
    <aside className={`org-sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      {/* Brand Header */}
      <div className="sidebar-brand">
        <div className="brand-logo-group">
          {/* Custom Connected Tree Nodes Molecule Logo */}
          <div className="brand-logo" title="OrgTree C++ Engine">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="brand-svg-logo"
            >
              <circle cx="12" cy="5" r="3" stroke="#F5F5F5" strokeWidth="2" fill="#141414" />
              <circle cx="5" cy="18" r="3" stroke="#F5F5F5" strokeWidth="2" fill="#141414" />
              <circle cx="19" cy="18" r="3" stroke="#F5F5F5" strokeWidth="2" fill="#141414" />
              <path d="M12 8V12M12 12L7.5 15.5M12 12L16.5 15.5" stroke="#D8D8D8" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
          {!isCollapsed && (
            <div className="brand-info">
              <span className="brand-title">OrgTree</span>
              <span className="brand-tag">C++17 • ADS ENGINE</span>
            </div>
          )}
        </div>

        {/* Top Header Collapse Toggle Button */}
        <button
          className="brand-collapse-toggle"
          onClick={toggleCollapse}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronsRight size={14} /> : <ChevronsLeft size={14} />}
        </button>
      </div>

      {/* Dataset Selector Glass Card */}
      <div className="sidebar-dataset-card-wrap">
        <button
          className="sidebar-dataset-card"
          onClick={() => setIsWelcomeOpen(true)}
          title="Switch Dataset / Manage Organization"
        >
          <div className="dataset-card-icon-wrap">
            <Database size={15} className="dataset-card-icon" />
          </div>
          {!isCollapsed && (
            <>
              <div className="dataset-card-meta">
                <span className="dataset-card-title">{orgLabel}</span>
                <span className="dataset-card-sub">Switch Dataset</span>
              </div>
              <ChevronRight size={13} className="dataset-card-arrow" />
            </>
          )}
        </button>
      </div>

      {/* Navigation Menu */}
      <nav className="sidebar-nav" aria-label="Workspace Navigation">
        {!isCollapsed && <div className="nav-group-label">WORKSPACE</div>}
        <ul className="nav-list">
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <li key={item.id} className="nav-list-item">
                <button
                  className={`nav-button ${isActive ? 'active' : ''}`}
                  onClick={() => setActivePage(item.id)}
                  title={isCollapsed ? item.label : undefined}
                >
                  <span className="nav-icon">{item.icon}</span>
                  {!isCollapsed && <span className="nav-label">{item.label}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* 
        VERY IMPORTANT: SIDEBAR BOTTOM
        Must remain completely plain AMOLED black with zero decorative waves, 
        gradients, particles, or illustrations.
      */}
      <div className="sidebar-footer">
        <button
          className="collapse-toggle-btn"
          onClick={toggleCollapse}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          {!isCollapsed && <span className="collapse-text">Collapse Menu</span>}
        </button>
      </div>
    </aside>
  );
};
