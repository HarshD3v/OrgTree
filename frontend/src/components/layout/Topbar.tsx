import React, { useState, useRef, useEffect } from 'react';
import './Topbar.css';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import {
  FolderOpen,
  Sparkles,
  RefreshCw,
  ChevronDown,
  Database,
  Command,
} from 'lucide-react';

interface TopbarProps {
  onOpenCommandPalette?: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenCommandPalette }) => {
  const {
    activePage,
    isBackendOnline,
    isCheckingHealth,
    checkBackendHealth,
    refreshOrganization,
    notify,
    setIsWelcomeOpen,
    organization,
  } = useApp();

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getBreadcrumbPage = () => {
    switch (activePage) {
      case 'overview':
        return 'Executive Overview';
      case 'tree':
        return 'Org Chart';
      case 'employees':
        return 'Employees';
      case 'algorithms':
        return 'Algorithm Lab';
      case 'console':
        return 'Command Console';
      case 'settings':
        return 'Settings';
      default:
        return 'Overview';
    }
  };

  const handleLoadSample = async () => {
    try {
      const res = await api.loadOrganization({ loadSample: true });
      notify(res.message || 'Sample startup organization loaded.', 'success', 'Sample Org');
      await refreshOrganization();
      await checkBackendHealth();
    } catch (err: any) {
      notify(err.message || 'Failed to load sample dataset.', 'error', 'Load Error');
    } finally {
      setIsDropdownOpen(false);
    }
  };

  const datasetName =
    organization && !organization.empty && organization.rootId
      ? 'Sample Startup'
      : 'No Org Loaded';

  return (
    <header className="org-topbar">
      {/* Breadcrumb Navigation */}
      <div className="topbar-left">
        <div className="topbar-breadcrumbs">
          <span className="crumb-root">OrgTree</span>
          <span className="crumb-separator">/</span>
          <span className="crumb-active">{getBreadcrumbPage()}</span>
        </div>
      </div>

      {/* Right Action & Status Group */}
      <div className="topbar-right">
        {/* Command Palette Trigger Pill */}
        {onOpenCommandPalette && (
          <button
            className="topbar-cmd-btn"
            onClick={onOpenCommandPalette}
            title="Global Command Palette (Ctrl+K)"
          >
            <Command size={12} />
            <span className="topbar-cmd-text">Ctrl K</span>
          </button>
        )}

        {/* C++ Backend Online Status Pill */}
        <div
          className={`topbar-status-pill ${isBackendOnline ? 'online' : 'offline'}`}
          title={isBackendOnline ? 'C++ WinSock2 Backend Online (Port 8085)' : 'C++ Backend Offline'}
        >
          <span className="status-dot" />
          <span className="status-label">
            {isBackendOnline ? 'C++ Backend Online' : 'Backend Offline'}
          </span>
          <button
            className={`status-refresh-btn ${isCheckingHealth ? 'spinning' : ''}`}
            onClick={async () => {
              await checkBackendHealth();
              await refreshOrganization();
            }}
            title="Ping C++ server"
            aria-label="Refresh backend health"
          >
            <RefreshCw size={11} />
          </button>
        </div>

        {/* Dataset Selector Dropdown */}
        <div className="topbar-dropdown-wrap" ref={dropdownRef}>
          <button
            className="topbar-dataset-btn"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            title="Select or load dataset"
          >
            <Sparkles size={13} className="dataset-icon" />
            <span className="dataset-name">{datasetName}</span>
            <ChevronDown size={12} className="dataset-chevron" />
          </button>

          {isDropdownOpen && (
            <div className="topbar-dropdown-menu">
              <button className="topbar-menu-item" onClick={handleLoadSample}>
                <Sparkles size={13} />
                <span>Load Sample Startup</span>
              </button>
              <button
                className="topbar-menu-item"
                onClick={() => {
                  setIsWelcomeOpen(true);
                  setIsDropdownOpen(false);
                }}
              >
                <Database size={13} />
                <span>Manage / Switch Dataset...</span>
              </button>
            </div>
          )}
        </div>

        {/* Manage Org Action Button */}
        <button
          className="topbar-manage-btn"
          onClick={() => setIsWelcomeOpen(true)}
          title="Open dataset management"
        >
          <FolderOpen size={13} />
          <span>Manage Org</span>
        </button>
      </div>
    </header>
  );
};
