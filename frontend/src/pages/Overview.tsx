import React, { useMemo } from 'react';
import './Overview.css';
import { useApp } from '../context/AppContext';
import { Employee } from '../types';
import { SilverWave } from '../components/overview/SilverWave';
import {
  Users,
  Layers,
  User,
  Crown,
  Database,
  ArrowRight,
  GitFork,
  Sparkles,
} from 'lucide-react';

export const Overview: React.FC = () => {
  const { organization, isBackendOnline, setActivePage, setIsWelcomeOpen } = useApp();

  const isTreeEmpty = !organization || organization.empty || organization.totalEmployees === 0;

  const stats = organization?.statistics || {
    totalEmployees: organization?.totalEmployees || 0,
    managerCount: 0,
    leafCount: 0,
    height: 0,
  };

  const employees: Employee[] = useMemo(() => organization?.employees || [], [organization]);

  const rootEmp = useMemo(
    () => employees.find((e: Employee) => e.id === organization?.rootId) || null,
    [employees, organization?.rootId],
  );

  // 1. Workforce department distribution mini-data (derived from real employee data)
  const deptDistribution = useMemo<number[]>(() => {
    if (employees.length === 0) return [20, 45, 75, 55, 90];
    const deptCounts: { [dept: string]: number } = {};
    for (const e of employees) {
      const d = e.department || 'General';
      deptCounts[d] = (deptCounts[d] || 0) + 1;
    }
    const counts = Object.values(deptCounts);
    const max = Math.max(...counts, 1);
    const normalized = counts.map((c: number) => Math.max(18, Math.round((c / max) * 100)));
    while (normalized.length < 4) normalized.push(25);
    return normalized.slice(0, 5);
  }, [employees]);

  // 2. Manager branching ratios (derived from manager reports count)
  const managerBranchRatios = useMemo<number[]>(() => {
    const managers = employees.filter((e: Employee) => e.isManager);
    if (managers.length === 0) return [30, 60, 95, 45];
    const reportCounts = managers.map((m: Employee) => m.directReports?.length || 1);
    const max = Math.max(...reportCounts, 1);
    const normalized = reportCounts.map((c: number) => Math.max(20, Math.round((c / max) * 100)));
    while (normalized.length < 4) normalized.push(35);
    return normalized.slice(0, 5);
  }, [employees]);

  // 3. Contributor distribution across departments / branches
  const leafDistribution = useMemo<number[]>(() => {
    const leaves = employees.filter((e: Employee) => e.isLeaf);
    if (leaves.length === 0) return [25, 50, 75, 100];
    const byDepth: { [depth: number]: number } = {};
    for (const l of leaves) {
      byDepth[l.depth] = (byDepth[l.depth] || 0) + 1;
    }
    const counts = Object.values(byDepth);
    const max = Math.max(...counts, 1);
    const normalized = counts.map((c: number) => Math.max(22, Math.round((c / max) * 100)));
    while (normalized.length < 4) normalized.push(40);
    return normalized.slice(0, 4);
  }, [employees]);

  // 4. Hierarchical tree depth levels indicator
  const depthLevels = useMemo<number[]>(() => {
    const height = Math.max(1, stats.height);
    const levels: number[] = [];
    for (let i = 1; i <= Math.min(5, Math.max(4, height)); i++) {
      levels.push(Math.round((i / Math.max(4, height)) * 100));
    }
    return levels;
  }, [stats.height]);

  return (
    <div className="executive-overview-page">
      {/* Background Subtle Silver Particle Wave (Executive Overview ONLY) */}
      <SilverWave />

      {/* Main Foreground Container */}
      <div className="overview-content-layer">
        {/* Empty State Banner (if no tree loaded) */}
        {isTreeEmpty && (
          <div className="overview-empty-banner">
            <div className="empty-banner-content">
              <Sparkles size={16} className="empty-banner-icon" />
              <div className="empty-banner-text">
                <span className="empty-banner-title">No Active Organization Loaded</span>
                <span className="empty-banner-sub">
                  Load the sample technology hierarchy to populate the C++ tree engine.
                </span>
              </div>
            </div>
            <button className="overview-hero-btn secondary" onClick={() => setIsWelcomeOpen(true)}>
              Load Sample Dataset
            </button>
          </div>
        )}

        {/* Hero Section matching Screenshot */}
        <div className="overview-hero-section">
          <div className="overview-hero-text">
            <span className="overview-eyebrow">EXECUTIVE OVERVIEW</span>
            <h1 className="overview-main-heading">Organization at a Glance</h1>
            <div className="overview-status-strip">
              <span className={`engine-status-pill ${isBackendOnline ? 'online' : 'offline'}`}>
                <span className="engine-dot" />
                <span>{isBackendOnline ? 'C++ Engine Active' : 'C++ Engine Offline'}</span>
              </span>
              {!isTreeEmpty && rootEmp && (
                <>
                  <span className="status-separator">|</span>
                  <span className="root-status-pill">
                    <Crown size={13} className="root-crown-icon" />
                    <span className="root-label">
                      Root: <strong className="root-name">{rootEmp.name}</strong> [{rootEmp.id}]
                    </span>
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="overview-hero-actions">
            <button
              className="overview-hero-btn secondary"
              onClick={() => setIsWelcomeOpen(true)}
              title="Manage or switch dataset"
            >
              <Database size={14} className="btn-icon" />
              <span>Manage Dataset</span>
            </button>

            {!isTreeEmpty && (
              <button
                className="overview-hero-btn primary"
                onClick={() => setActivePage('tree')}
                title="Open interactive org chart"
              >
                <GitFork size={14} className="btn-icon" />
                <span>View Org Chart</span>
                <ArrowRight size={14} className="btn-arrow" />
              </button>
            )}
          </div>
        </div>

        {/* 4 Premium Glass KPI Cards */}
        <div className="overview-kpi-grid">
          {/* 1. Total Employees */}
          <div className="glass-kpi-card">
            <div className="kpi-card-inner">
              <div className="kpi-icon-box silver">
                <Users size={18} />
              </div>
              <div className="kpi-text-block">
                <span className="kpi-tag">TOTAL EMPLOYEES</span>
                <span className="kpi-value tabular-nums">{stats.totalEmployees}</span>
              </div>
              {/* Meaningful Workforce Distribution Visual */}
              <div className="kpi-visual-mini bars-silver" title="Workforce distribution across departments">
                {deptDistribution.map((heightPct: number, idx: number) => (
                  <div
                    key={idx}
                    className="mini-bar silver"
                    style={{ height: `${heightPct}%` }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* 2. Managers */}
          <div className="glass-kpi-card">
            <div className="kpi-card-inner">
              <div className="kpi-icon-box blue">
                <Layers size={18} />
              </div>
              <div className="kpi-text-block">
                <span className="kpi-tag">MANAGERS</span>
                <span className="kpi-value tabular-nums">{stats.managerCount}</span>
              </div>
              {/* Meaningful Manager Branching Hierarchy Visual */}
              <div className="kpi-visual-mini bars-blue" title="Manager branching spans">
                {managerBranchRatios.map((heightPct: number, idx: number) => (
                  <div
                    key={idx}
                    className="mini-bar blue"
                    style={{ height: `${heightPct}%` }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* 3. Individual Contributors */}
          <div className="glass-kpi-card">
            <div className="kpi-card-inner">
              <div className="kpi-icon-box green">
                <User size={18} />
              </div>
              <div className="kpi-text-block">
                <span className="kpi-tag">INDIVIDUAL CONTRIBUTORS</span>
                <span className="kpi-value tabular-nums">{stats.leafCount}</span>
              </div>
              {/* Meaningful Leaf / Contributor Distribution Visual */}
              <div className="kpi-visual-mini bars-green" title="Leaf contributor distribution">
                {leafDistribution.map((heightPct: number, idx: number) => (
                  <div
                    key={idx}
                    className="mini-bar green"
                    style={{ height: `${heightPct}%` }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* 4. Tree Height */}
          <div className="glass-kpi-card">
            <div className="kpi-card-inner">
              <div className="kpi-icon-box amber">
                <Layers size={18} />
              </div>
              <div className="kpi-text-block">
                <span className="kpi-tag">TREE HEIGHT</span>
                <span className="kpi-value tabular-nums">{stats.height}</span>
              </div>
              {/* Meaningful Stepped Hierarchical Depth Indicator */}
              <div className="kpi-visual-mini bars-amber" title="Stepped hierarchical tree levels">
                {depthLevels.map((heightPct: number, idx: number) => (
                  <div
                    key={idx}
                    className="mini-bar amber"
                    style={{ height: `${heightPct}%` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
