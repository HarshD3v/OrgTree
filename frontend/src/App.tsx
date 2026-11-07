import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { Overview } from './pages/Overview';
import { OrgChartPage } from './pages/OrgChartPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { AlgorithmLabPage } from './pages/AlgorithmLabPage';
import { ConsolePage } from './pages/ConsolePage';
import { SettingsPage } from './pages/SettingsPage';

const MainContent: React.FC = () => {
  const { activePage } = useApp();

  const renderCurrentPage = () => {
    switch (activePage) {
      case 'overview':
        return <Overview />;
      case 'tree':
        return <OrgChartPage />;
      case 'employees':
        return <EmployeesPage />;
      case 'algorithms':
        return <AlgorithmLabPage />;
      case 'console':
        return <ConsolePage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <Overview />;
    }
  };

  return <AppShell>{renderCurrentPage()}</AppShell>;
};

export function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}

export default App;
