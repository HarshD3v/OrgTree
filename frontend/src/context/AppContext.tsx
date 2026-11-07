import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  PageId,
  OrganizationData,
  HealthStatus,
  NotificationItem,
  NotificationType,
} from '../types';
import { api } from '../services/api';

interface AppContextType {
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  organization: OrganizationData | null;
  health: HealthStatus | null;
  isBackendOnline: boolean;
  isLoadingOrg: boolean;
  isCheckingHealth: boolean;
  refreshOrganization: () => Promise<void>;
  checkBackendHealth: () => Promise<void>;
  notifications: NotificationItem[];
  notify: (message: string, type?: NotificationType, title?: string, duration?: number) => void;
  dismissNotification: (id: string) => void;
  isWelcomeOpen: boolean;
  setIsWelcomeOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const getInitialPage = (): PageId => {
    try {
      const params = new URLSearchParams(window.location.search);
      const p = params.get('page') as PageId;
      if (p && ['overview', 'tree', 'employees', 'algorithms', 'console', 'settings'].includes(p)) {
        return p;
      }
    } catch {}
    return 'overview';
  };

  const [activePage, setActivePage] = useState<PageId>(getInitialPage);
  const [organization, setOrganization] = useState<OrganizationData | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [isBackendOnline, setIsBackendOnline] = useState<boolean>(false);
  const [isLoadingOrg, setIsLoadingOrg] = useState<boolean>(false);
  const [isCheckingHealth, setIsCheckingHealth] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isWelcomeOpen, setIsWelcomeOpen] = useState<boolean>(false);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, type: NotificationType = 'info', title?: string, duration = 4000) => {
      const id = 'notif_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
      const newNotification: NotificationItem = { id, message, type, title, duration };
      setNotifications((prev) => [...prev, newNotification]);

      if (duration > 0) {
        setTimeout(() => {
          dismissNotification(id);
        }, duration);
      }
    },
    [dismissNotification],
  );

  const checkBackendHealth = useCallback(async () => {
    setIsCheckingHealth(true);
    try {
      const res = await api.checkHealth();
      setHealth(res);
      setIsBackendOnline(true);
    } catch {
      setIsBackendOnline(false);
      setHealth(null);
    } finally {
      setIsCheckingHealth(false);
    }
  }, []);

  const refreshOrganization = useCallback(async () => {
    setIsLoadingOrg(true);
    try {
      const data = await api.getOrganization();
      setOrganization(data);
    } catch (err: any) {
      // If server unreachable, organization is null
      setOrganization(null);
    } finally {
      setIsLoadingOrg(false);
    }
  }, []);

  // Initial load and periodic health polling (every 10 seconds)
  useEffect(() => {
    checkBackendHealth();
    refreshOrganization();

    const interval = setInterval(() => {
      checkBackendHealth();
    }, 10000);

    return () => clearInterval(interval);
  }, [checkBackendHealth, refreshOrganization]);

  return (
    <AppContext.Provider
      value={{
        activePage,
        setActivePage,
        organization,
        health,
        isBackendOnline,
        isLoadingOrg,
        isCheckingHealth,
        refreshOrganization,
        checkBackendHealth,
        notifications,
        notify,
        dismissNotification,
        isWelcomeOpen,
        setIsWelcomeOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextType {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

