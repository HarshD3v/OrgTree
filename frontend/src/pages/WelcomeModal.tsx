import React, { useState } from 'react';
import './WelcomeModal.css';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { Sparkles, PlusCircle, FolderOpen, Building, CheckCircle2 } from 'lucide-react';

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({ isOpen, onClose }) => {
  const { refreshOrganization, notify, checkBackendHealth } = useApp();
  const [activeTab, setActiveTab] = useState<'sample' | 'create' | 'open'>('sample');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Form states for creating new org
  const [ceoName, setCeoName] = useState('Alexandra Chen');
  const [ceoTitle, setCeoTitle] = useState('Chief Executive Officer');
  const [orgDept, setOrgDept] = useState('Executive Board');
  const [ceoEmail, setCeoEmail] = useState('a.chen@orgtree.io');
  const [joiningDate, setJoiningDate] = useState('2021-01-15');

  // Open existing file
  const [filePath, setFilePath] = useState('data/organization.json');

  const handleLoadSample = async () => {
    setIsLoading(true);
    try {
      const res = await api.loadOrganization({ loadSample: true });
      notify(res.message || 'Sample organization loaded successfully!', 'success', 'Sample Org');
      await refreshOrganization();
      await checkBackendHealth();
      onClose();
    } catch (err: any) {
      notify(err.message || 'Failed to load sample organization', 'error', 'Load Error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ceoName.trim()) {
      notify('Please provide the Root Executive name.', 'warning', 'Validation');
      return;
    }
    setIsLoading(true);
    try {
      const res = await api.initOrganization({
        name: ceoName.trim(),
        designation: ceoTitle.trim() || 'Chief Executive Officer',
        department: orgDept.trim() || 'Executive Office',
        email: ceoEmail.trim() || 'ceo@company.internal',
        joiningDate: joiningDate || '2023-01-01',
        forceReset: true,
      });
      notify(res.message || 'New organization created successfully!', 'success', 'Initialized');
      await refreshOrganization();
      await checkBackendHealth();
      onClose();
    } catch (err: any) {
      notify(err.message || 'Failed to initialize organization', 'error', 'Init Error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenExisting = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await api.loadOrganization({ filePath: filePath.trim() });
      notify(res.message || 'Organization loaded from disk.', 'success', 'Loaded');
      await refreshOrganization();
      await checkBackendHealth();
      onClose();
    } catch (err: any) {
      notify(err.message || 'Failed to open file. Make sure file exists on backend host.', 'error', 'Load Failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Manage Organization"
      subtitle="Select a dataset, create a fresh hierarchy, or open a saved JSON organization file."
      maxWidth="620px"
    >
      <div className="welcome-tabs">
        <button
          className={`welcome-tab ${activeTab === 'sample' ? 'active' : ''}`}
          onClick={() => setActiveTab('sample')}
        >
          <Sparkles size={16} />
          <span>Sample Startup</span>
        </button>
        <button
          className={`welcome-tab ${activeTab === 'create' ? 'active' : ''}`}
          onClick={() => setActiveTab('create')}
        >
          <PlusCircle size={16} />
          <span>Create New</span>
        </button>
        <button
          className={`welcome-tab ${activeTab === 'open' ? 'active' : ''}`}
          onClick={() => setActiveTab('open')}
        >
          <FolderOpen size={16} />
          <span>Open File</span>
        </button>
      </div>

      <div className="welcome-tab-content">
        {activeTab === 'sample' && (
          <div className="welcome-panel sample-panel">
            <div className="sample-card-preview">
              <div className="sample-icon">
                <Building size={32} />
              </div>
              <div className="sample-details">
                <h4>Apex Global Technologies</h4>
                <p>
                  A multi-level tech enterprise hierarchy with 10 employees spanning Executive,
                  Engineering, Product, and Design branches. Ideal for testing tree traversals and visual layout.
                </p>
                <div className="sample-meta-tags">
                  <span className="sample-tag">1 Root Node</span>
                  <span className="sample-tag">4 Managers</span>
                  <span className="sample-tag">6 Leaf Nodes</span>
                  <span className="sample-tag">Height: 3</span>
                </div>
              </div>
            </div>

            <div className="welcome-actions">
              <Button
                variant="primary"
                size="md"
                isLoading={isLoading}
                leftIcon={<Sparkles size={16} />}
                onClick={handleLoadSample}
              >
                Load Sample Tech Startup
              </Button>
            </div>
          </div>
        )}

        {activeTab === 'create' && (
          <form className="welcome-panel create-panel" onSubmit={handleCreateNew}>
            <p className="panel-instructions">
              Every rooted general tree must begin with exactly one root node. Enter the root executive details below:
            </p>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Root Executive Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={ceoName}
                  onChange={(e) => setCeoName(e.target.value)}
                  placeholder="e.g. Alexandra Chen"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Designation / Role</label>
                <input
                  type="text"
                  className="form-input"
                  value={ceoTitle}
                  onChange={(e) => setCeoTitle(e.target.value)}
                  placeholder="e.g. Chief Executive Officer"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Department / Organization</label>
                <input
                  type="text"
                  className="form-input"
                  value={orgDept}
                  onChange={(e) => setOrgDept(e.target.value)}
                  placeholder="e.g. Executive Board"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  value={ceoEmail}
                  onChange={(e) => setCeoEmail(e.target.value)}
                  placeholder="e.g. a.chen@company.io"
                />
              </div>

              <div className="form-group full-width">
                <label className="form-label">Joining Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                />
              </div>
            </div>

            <div className="welcome-actions">
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isLoading}
                leftIcon={<CheckCircle2 size={16} />}
              >
                Initialize Root &amp; Start Org
              </Button>
            </div>
          </form>
        )}

        {activeTab === 'open' && (
          <form className="welcome-panel open-panel" onSubmit={handleOpenExisting}>
            <p className="panel-instructions">
              Load an organization hierarchy from a JSON file stored on the backend host.
            </p>

            <div className="form-group">
              <label className="form-label">JSON File Path</label>
              <input
                type="text"
                className="form-input"
                value={filePath}
                onChange={(e) => setFilePath(e.target.value)}
                placeholder="e.g. data/organization.json"
                required
              />
              <span className="input-helper">
                Relative path on backend or absolute path on host filesystem.
              </span>
            </div>

            <div className="welcome-actions">
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isLoading}
                leftIcon={<FolderOpen size={16} />}
              >
                Load From Disk
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};

