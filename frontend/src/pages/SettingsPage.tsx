import React, { useState } from 'react';
import './SettingsPage.css';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import {
  Server,
  Save,
  Trash2,
  HardDrive,
  RefreshCw,
  Code2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const {
    health,
    isBackendOnline,
    isCheckingHealth,
    checkBackendHealth,
    organization,
    refreshOrganization,
    notify,
  } = useApp();

  const [savePath, setSavePath] = useState('data/organization.json');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [showConfirmReset, setShowConfirmReset] = useState(false);

  const handleSaveToDisk = async () => {
    setIsSaving(true);
    try {
      const res = await api.saveOrganization({ filePath: savePath.trim() });
      notify(res.message || 'Organization successfully saved to disk.', 'success', 'Saved');
    } catch (err: any) {
      notify(err.message || 'Failed to save organization.', 'error', 'Save Error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadSampleDataset = async () => {
    setIsLoadingSample(true);
    try {
      const res = await api.loadOrganization({ loadSample: true });
      notify(res.message || 'Sample startup organization loaded.', 'success', 'Sample Org');
      await refreshOrganization();
      await checkBackendHealth();
    } catch (err: any) {
      notify(err.message || 'Failed to load sample dataset.', 'error', 'Load Error');
    } finally {
      setIsLoadingSample(false);
    }
  };

  const handleConfirmReset = async () => {
    setIsResetting(true);
    try {
      // Re-init with empty flag or load sample
      await api.initOrganization({
        name: 'Alexandra Chen',
        designation: 'CEO',
        department: 'Executive Office',
        email: 'ceo@orgtree.internal',
        joiningDate: '2023-01-01',
        forceReset: true,
      });
      notify('Organization has been reset to root executive.', 'info', 'Reset Complete');
      await refreshOrganization();
      await checkBackendHealth();
      setShowConfirmReset(false);
    } catch (err: any) {
      notify(err.message || 'Failed to reset organization.', 'error', 'Reset Error');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="settings-container">
      <div className="settings-header">
        <h1 className="settings-title">Application &amp; Backend Settings</h1>
        <p className="settings-subtitle">
          Inspect C++ backend environment parameters, persistence paths, and data structure diagnostics.
        </p>
      </div>

      <div className="settings-grid">
        {/* Backend Diagnostics Card */}
        <Card className="settings-card" header={
          <div className="card-header-flex">
            <div className="card-title-group">
              <Server size={18} className="header-icon cyan" />
              <h3>Backend Diagnostics</h3>
            </div>
            <Badge variant={isBackendOnline ? 'success' : 'danger'} size="sm" dot>
              {isBackendOnline ? 'Online' : 'Offline'}
            </Badge>
          </div>
        }>
          <div className="diagnostics-list">
            <div className="diag-row">
              <span className="diag-label">Target REST API</span>
              <span className="diag-val mono">http://127.0.0.1:8085 (proxied via /api)</span>
            </div>
            <div className="diag-row">
              <span className="diag-label">Designated Compiler</span>
              <span className="diag-val">
                {health?.compiler || 'MSYS2 UCRT64 GCC 16.2.0'}
              </span>
            </div>
            <div className="diag-row">
              <span className="diag-label">C++ Standard</span>
              <span className="diag-val mono">ISO C++17 (-std=c++17)</span>
            </div>
            <div className="diag-row">
              <span className="diag-label">In-Memory Nodes</span>
              <span className="diag-val">{organization?.totalEmployees ?? 0}</span>
            </div>
            <div className="diag-row">
              <span className="diag-label">Persistence Mode</span>
              <span className="diag-val">Atomic JSON (Temporary .tmp swap)</span>
            </div>
          </div>

          <div className="card-action-bar" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Button
              variant="secondary"
              size="sm"
              isLoading={isCheckingHealth}
              leftIcon={<RefreshCw size={14} />}
              onClick={async () => {
                await checkBackendHealth();
                await refreshOrganization();
                notify('Backend status re-queried.', 'info', 'Status Refreshed');
              }}
            >
              Ping Backend
            </Button>
            <Button
              variant="secondary"
              size="sm"
              isLoading={isLoadingSample}
              leftIcon={<Sparkles size={14} />}
              onClick={handleLoadSampleDataset}
            >
              Reload Sample Dataset
            </Button>
          </div>
        </Card>

        {/* Disk Persistence Card */}
        <Card className="settings-card" header={
          <div className="card-header-flex">
            <div className="card-title-group">
              <HardDrive size={18} className="header-icon purple" />
              <h3>Data Persistence</h3>
            </div>
            <Badge variant="neutral" size="sm">
              JSON File
            </Badge>
          </div>
        }>
          <p className="card-explainer">
            Export the current in-memory C++ General Tree to a serialized JSON file on disk.
          </p>

          <div className="form-group settings-input-group">
            <label className="form-label">Destination File Path</label>
            <input
              type="text"
              className="form-input"
              value={savePath}
              onChange={(e) => setSavePath(e.target.value)}
              placeholder="data/organization.json"
            />
          </div>

          <div className="card-action-bar">
            <Button
              variant="primary"
              size="sm"
              isLoading={isSaving}
              leftIcon={<Save size={14} />}
              onClick={handleSaveToDisk}
              disabled={!isBackendOnline || !organization || organization.empty}
            >
              Save Organization
            </Button>
          </div>
        </Card>

        {/* Algorithm Complexity Reference */}
        <Card className="settings-card full-width" header={
          <div className="card-header-flex">
            <div className="card-title-group">
              <Code2 size={18} className="header-icon green" />
              <h3>Academic Algorithm Complexity Reference</h3>
            </div>
            <Badge variant="neutral" size="sm">
              ADS Syllabus Invariants
            </Badge>
          </div>
        }>
          <div className="complexity-table-wrapper">
            <table className="complexity-table">
              <thead>
                <tr>
                  <th>Operation</th>
                  <th>Data Structure / Algorithm</th>
                  <th>Time Complexity</th>
                  <th>Space Complexity</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Find Employee by ID</td>
                  <td><code>unordered_map&lt;string, Employee*&gt;</code></td>
                  <td><span className="complexity-badge o1">O(1)</span> avg</td>
                  <td><span className="complexity-badge o1">O(1)</span></td>
                  <td>Instant pointer resolution via hash index</td>
                </tr>
                <tr>
                  <td>Find Employee by Name</td>
                  <td>Subtree DFS Search with Trace</td>
                  <td><span className="complexity-badge on">O(N)</span></td>
                  <td><span className="complexity-badge oh">O(H)</span></td>
                  <td>Case-insensitive substring search</td>
                </tr>
                <tr>
                  <td>Add Employee</td>
                  <td>Parent child vector insertion + Index</td>
                  <td><span className="complexity-badge o1">O(1)</span> amortized</td>
                  <td><span className="complexity-badge o1">O(1)</span></td>
                  <td>Node created via unique_ptr</td>
                </tr>
                <tr>
                  <td>Transfer Subtree</td>
                  <td>Cycle Check (isDescendant) + Reparent</td>
                  <td><span className="complexity-badge oh">O(H)</span></td>
                  <td><span className="complexity-badge o1">O(1)</span></td>
                  <td>H is tree height; climbs parent pointers</td>
                </tr>
                <tr>
                  <td>Delete Leaf Node</td>
                  <td>Parent children vector erase + Hash index erase</td>
                  <td><span className="complexity-badge on">O(C)</span></td>
                  <td><span className="complexity-badge o1">O(1)</span></td>
                  <td>C is sibling count in parent; safe leaf deletion protects subtrees</td>
                </tr>
                <tr>
                  <td>Tree Statistics</td>
                  <td>Single-pass Postorder Traversal</td>
                  <td><span className="complexity-badge on">O(N)</span></td>
                  <td><span className="complexity-badge oh">O(H)</span></td>
                  <td>Unified metrics (height, managers, leaves)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        {/* Danger Zone */}
        <Card className="settings-card full-width danger-card" header={
          <div className="card-header-flex">
            <div className="card-title-group">
              <AlertTriangle size={18} className="header-icon red" />
              <h3>Danger Zone</h3>
            </div>
            <Badge variant="red" size="sm">
              Destructive Actions
            </Badge>
          </div>
        }>
          <div className="danger-zone-content">
            <div className="danger-desc">
              <h4>Reset Organization Tree</h4>
              <p>
                Clears all employees from the C++ tree and reinitializes with a default single root executive node.
                This operation cannot be undone unless you have saved a JSON backup.
              </p>
            </div>
            {!showConfirmReset ? (
              <Button
                variant="danger"
                size="sm"
                leftIcon={<Trash2 size={14} />}
                onClick={() => setShowConfirmReset(true)}
              >
                Reset Organization
              </Button>
            ) : (
              <div className="confirm-reset-group">
                <span className="confirm-prompt">Are you sure?</span>
                <Button
                  variant="danger"
                  size="sm"
                  isLoading={isResetting}
                  onClick={handleConfirmReset}
                >
                  Yes, Reset Tree
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowConfirmReset(false)}
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
