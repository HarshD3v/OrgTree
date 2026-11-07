import React from 'react';
import './ConsolePage.css';
import { CommandConsole } from '../components/console/CommandConsole';

export const ConsolePage: React.FC = () => {
  return (
    <div className="console-page-layout">
      {/* Full-Workspace macOS Terminal Window */}
      <div className="terminal-workspace-wrapper">
        <CommandConsole />
      </div>
    </div>
  );
};
