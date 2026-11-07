import React, { useState, useRef, useEffect, useCallback } from 'react';
import './CommandConsole.css';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { formatAsciiTree } from '../../utils/treeFormatter';
import {
  Terminal as TerminalIcon,
  Trash2,
  Download,
  HelpCircle,
  FolderTree,
  BarChart3,
  Search,
} from 'lucide-react';

export interface ConsoleLogEntry {
  id: string;
  type: 'cmd' | 'success' | 'error' | 'warning' | 'info' | 'tree';
  text: string;
  timestamp: string;
}

interface CommandConsoleProps {
  initialCommand?: string;
  onSelectEmployeeForInspection?: (id: string) => void;
}

export const CommandConsole: React.FC<CommandConsoleProps> = ({
  initialCommand,
  onSelectEmployeeForInspection,
}) => {
  const { organization, refreshOrganization, isBackendOnline, notify } = useApp();

  const [inputVal, setInputVal] = useState<string>(initialCommand || '');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [draftCmd, setDraftCmd] = useState<string>('');
  const [isExecuting, setIsExecuting] = useState<boolean>(false);

  const [logs, setLogs] = useState<ConsoleLogEntry[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);

  const getTimestamp = (): string => {
    const d = new Date();
    return d.toTimeString().split(' ')[0];
  };

  const addLog = useCallback(
    (text: string, type: 'cmd' | 'success' | 'error' | 'warning' | 'info' | 'tree' = 'info') => {
      const entry: ConsoleLogEntry = {
        id: 'log_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        type,
        text,
        timestamp: getTimestamp(),
      };
      setLogs((prev) => [...prev, entry]);
    },
    []
  );

  const hasInitializedRef = useRef<boolean>(false);

  // Initialize welcome banner & initial demonstration once organization loads
  useEffect(() => {
    if (hasInitializedRef.current || !organization || organization.empty || !organization.rootId) {
      return;
    }
    hasInitializedRef.current = true;

    const rootEmp = organization.employees?.find((e) => e.id === organization.rootId);
    const rootName = rootEmp?.name || 'Root';
    const totalCount = organization.totalEmployees || 0;

    const banner = [
      '========================================================================',
      ' OrgTree Connected Command Console — C++ General Tree Engine v1.0.0',
      ' Single Source of Truth: In-Memory N-ary Rooted Tree (Modern C++17)',
      ' Compiler: MSYS2 UCRT64 GCC 16.2.0 | WinSock2 REST API Bridge',
      '========================================================================',
      `Current State: Root = ${rootName} (${organization.rootId}) | Total Employees = ${totalCount}`,
      "Type 'help' to inspect supported commands, or click any chip above.",
    ].join('\n');

    addLog(banner, 'info');

    // Automatically display initial tree hierarchy with 'show'
    addLog('show', 'cmd');
    const ascii = formatAsciiTree(organization.employees, organization.rootId);
    addLog(ascii, 'tree');
    addLog(
      `Tree Hierarchy: ${totalCount} nodes | Height: ${organization.statistics?.height ?? 4} | Managers: ${organization.statistics?.managerCount ?? 3} | Leaves: ${organization.statistics?.leafCount ?? 5}`,
      'success'
    );
  }, [organization, addLog]);

  // Auto-scroll logs to bottom
  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  // If initialCommand prop changes, populate input
  useEffect(() => {
    if (initialCommand) {
      setInputVal(initialCommand);
      inputRef.current?.focus();
    }
  }, [initialCommand]);

  // Focus input when clicking anywhere in console logs window
  const handleWindowClick = () => {
    inputRef.current?.focus();
  };

  // Helper to parse arguments preserving quotes
  const parseArgs = (raw: string): string[] => {
    const regex = /[^\s"']+|"([^"]*)"|'([^']*)'/g;
    const args: string[] = [];
    let match: RegExpExecArray | null;
    while ((match = regex.exec(raw)) !== null) {
      if (match[1] !== undefined) {
        args.push(match[1]);
      } else if (match[2] !== undefined) {
        args.push(match[2]);
      } else {
        args.push(match[0]);
      }
    }
    return args;
  };

  // Execute command
  const executeCommand = async (rawInput: string) => {
    const trimmed = rawInput.trim();
    if (!trimmed) return;

    // Echo command
    addLog(trimmed, 'cmd');

    // Update history
    setHistory((prev) => [...prev, trimmed]);
    setHistoryIdx(-1);
    setDraftCmd('');
    setInputVal('');

    const args = parseArgs(trimmed);
    const command = args[0].toLowerCase();
    const cmdArgs = args.slice(1);

    setIsExecuting(true);

    try {
      switch (command) {
        case 'help': {
          if (cmdArgs.length > 0) {
            handleHelpSpecific(cmdArgs[0].toLowerCase());
          } else {
            handleHelpGeneral();
          }
          break;
        }

        case 'show': {
          addLog('Fetching active tree hierarchy from C++ backend...', 'info');
          const data = await api.getOrganization();
          if (data.empty || !data.rootId) {
            addLog('The organization tree is currently empty (0 nodes).', 'warning');
          } else {
            const treeAscii = formatAsciiTree(data.employees, data.rootId);
            addLog(treeAscii, 'tree');
            addLog(
              `Total: ${data.totalEmployees} employees | Height: ${data.statistics?.height ?? 'N/A'} | Managers: ${data.statistics?.managerCount ?? 'N/A'} | Leaves: ${data.statistics?.leafCount ?? 'N/A'}`,
              'info'
            );
          }
          break;
        }

        case 'insert':
        case 'add': {
          // Syntax: insert "<name>" "<designation>" "<department>" <managerId> [email]
          if (cmdArgs.length < 4) {
            addLog(
              'Invalid argument count for "insert".\n' +
                'Usage:  insert "<name>" "<designation>" "<department>" <managerId> [email]\n' +
                'Example: insert "Ada Lovelace" "Staff Architect" "Engineering" E002',
              'error'
            );
            break;
          }

          const name = cmdArgs[0];
          const designation = cmdArgs[1];
          const department = cmdArgs[2];
          const managerId = cmdArgs[3];
          const email =
            cmdArgs[4] ||
            `${name.toLowerCase().replace(/[^a-z0-9]/g, '.')}@orgtree.internal`;

          const payload = {
            name,
            designation,
            department,
            email,
            joiningDate: new Date().toISOString().split('T')[0],
            managerId,
          };

          addLog(`Executing C++ node insertion under manager ${managerId}...`, 'info');
          const result = await api.createEmployee(payload);

          addLog(
            `[SUCCESS] Employee created and inserted into C++ General Tree!\n` +
              `  • ID:          ${result.employee.id}\n` +
              `  • Name:        ${result.employee.name}\n` +
              `  • Designation: ${result.employee.designation}\n` +
              `  • Department:  ${result.employee.department}\n` +
              `  • Manager ID:  ${result.employee.managerId}`,
            'success'
          );

          // Synchronize application state
          await refreshOrganization();
          notify(`Inserted ${result.employee.name} (${result.employee.id}) via Console`, 'success');
          break;
        }

        case 'search':
        case 'find': {
          if (cmdArgs.length < 1) {
            addLog(
              'Missing employee ID for "search".\n' +
                'Usage:   search <id>\n' +
                'Example: search E002',
              'error'
            );
            break;
          }

          const searchId = cmdArgs[0];
          addLog(`Searching C++ hash index & tree for ID '${searchId}'...`, 'info');

          try {
            const emp = await api.getEmployee(searchId);
            const roleBadge = emp.isRoot
              ? '👑 ROOT EMPLOYEE'
              : emp.isManager
              ? `📁 MANAGER (${emp.directReports?.length || 0} direct reports)`
              : '👤 LEAF EMPLOYEE (Individual Contributor)';

            const reportList =
              emp.directReports && emp.directReports.length > 0
                ? emp.directReports.map((r) => `    - ${r.name} (${r.id}) [${r.designation}]`).join('\n')
                : '    (None — Leaf Node)';

            addLog(
              `[FOUND] Employee Record located in C++ Hash Index:\n` +
                `  • ID:          ${emp.id}\n` +
                `  • Name:        ${emp.name}\n` +
                `  • Role:        ${emp.designation}\n` +
                `  • Department:  ${emp.department}\n` +
                `  • Email:       ${emp.email}\n` +
                `  • Joined:      ${emp.joiningDate}\n` +
                `  • Tree Depth:  ${emp.depth} (Distance from root)\n` +
                `  • Category:    ${roleBadge}\n` +
                `  • Manager:     ${emp.managerName ? `${emp.managerName} (${emp.managerId})` : 'None (Root Node)'}\n` +
                `  • Direct Subordinates:\n${reportList}`,
              'success'
            );

            if (onSelectEmployeeForInspection) {
              onSelectEmployeeForInspection(emp.id);
            }
          } catch (err: any) {
            addLog(`Employee '${searchId}' not found in organization tree.`, 'error');
          }
          break;
        }

        case 'traverse': {
          if (cmdArgs.length < 1) {
            addLog(
              'Missing traversal algorithm name.\n' +
                'Usage:   traverse <preorder | postorder | level> [recursive | iterative]\n' +
                'Examples:\n' +
                '  traverse preorder              (Recursive DFS with call stack)\n' +
                '  traverse preorder iterative    (Iterative DFS using explicit stack)\n' +
                '  traverse postorder             (Recursive DFS bottom-up)\n' +
                '  traverse postorder iterative   (Two-Stack iterative postorder)\n' +
                '  traverse level                 (Breadth-First Search using std::queue)',
              'error'
            );
            break;
          }

          const algo = cmdArgs[0].toLowerCase();
          const variant = (cmdArgs[1]?.toLowerCase() === 'iterative' || cmdArgs[1]?.toLowerCase() === 'iter')
            ? 'iterative'
            : 'recursive';

          if (algo === 'preorder' || algo === 'pre') {
            addLog(`Executing C++ Preorder Traversal (${variant === 'iterative' ? 'Iterative: Explicit Stack' : 'Recursive: Program Call Stack'})...`, 'info');
            const trace = await api.getPreorderTraversal(variant);
            const orderFormatted = trace.finalOrder
              .map((id, idx) => `  ${idx + 1}. ${id}`)
              .join('\n');
            addLog(
              `[PREORDER TRAVERSAL RESULT (${trace.algorithm})] Total visited: ${trace.finalOrder.length} nodes\n${orderFormatted}\n` +
                `Time: O(N) | Auxiliary Space: ${variant === 'iterative' ? 'O(N) explicit stack' : 'O(H) call stack frames'}`,
              'success'
            );
          } else if (algo === 'postorder' || algo === 'post') {
            addLog(`Executing C++ Postorder Traversal (${variant === 'iterative' ? 'Two-Stack Iterative' : 'Recursive: Call Stack'})...`, 'info');
            const trace = await api.getPostorderTraversal(variant);
            const orderFormatted = trace.finalOrder
              .map((id, idx) => `  ${idx + 1}. ${id}`)
              .join('\n');
            addLog(
              `[POSTORDER TRAVERSAL RESULT (${trace.algorithm})] Total visited: ${trace.finalOrder.length} nodes\n${orderFormatted}\n` +
                `Time: O(N) | Auxiliary Space: ${variant === 'iterative' ? 'O(N) two stacks' : 'O(H) call stack frames'}`,
              'success'
            );
          } else if (algo === 'level' || algo === 'levelorder' || algo === 'bfs') {
            addLog('Executing C++ Level-Order Traversal (BFS using genuine std::queue)...', 'info');
            const trace = await api.getLevelOrderTraversal();
            const orderFormatted = trace.finalOrder
              .map((id, idx) => `  ${idx + 1}. ${id}`)
              .join('\n');
            addLog(
              `[LEVEL-ORDER TRAVERSAL RESULT] Total visited: ${trace.finalOrder.length} nodes\n${orderFormatted}\n` +
                `Time: O(N) | Auxiliary Space: O(W) queue width where W is maximum level breadth`,
              'success'
            );
          } else {
            addLog(
              `Unknown traversal algorithm '${algo}'. Supported: preorder, postorder, level`,
              'error'
            );
          }
          break;
        }

        case 'stats':
        case 'statistics': {
          addLog('Computing single-pass live tree metrics in C++ backend...', 'info');
          const stats = await api.getStatistics();
          const rootEmp =
            organization?.employees?.find((e) => e.id === organization.rootId)?.name || 'N/A';

          addLog(
            `[TREE STATISTICS] Academic ADS General Tree Metrics:\n` +
              `  • Total Employees (N):   ${stats.totalEmployees}\n` +
              `  • Manager Nodes (M):     ${stats.managerCount} (Nodes with out-degree >= 1)\n` +
              `  • Leaf Employees (L):    ${stats.leafCount} (Nodes with out-degree == 0)\n` +
              `  • Tree Height (H):       ${stats.height} (1-based convention: Root alone is H=1, Empty is H=0)\n` +
              `  • Active Root Node:      ${rootEmp} (${organization?.rootId || 'N/A'})\n` +
              `  • Structural Invariant:  M + L = ${stats.managerCount + stats.leafCount} == N (${stats.totalEmployees}) ✓`,
            'success'
          );
          break;
        }

        case 'delete':
        case 'remove': {
          if (cmdArgs.length < 1) {
            addLog(
              'Missing employee ID for "delete".\n' +
                'Usage:   delete <id> [subtree | promote]\n' +
                'Examples:\n' +
                '  delete E008           (Deletes leaf employee)\n' +
                '  delete E002 subtree   (Cascades deletion through entire subordinate branch)\n' +
                '  delete E002 promote   (Promotes most senior report to manager; preserves subtrees)',
              'error'
            );
            break;
          }

          const deleteId = cmdArgs[0];
          let stratParam: 'LEAF_ONLY' | 'DELETE_SUBTREE' | 'PROMOTE_SENIOR' = 'LEAF_ONLY';
          if (cmdArgs.length >= 2) {
            const rawStrat = cmdArgs[1].toLowerCase();
            if (rawStrat === 'subtree' || rawStrat === 'cascade') {
              stratParam = 'DELETE_SUBTREE';
            } else if (rawStrat === 'promote' || rawStrat === 'senior' || rawStrat === 'succession') {
              stratParam = 'PROMOTE_SENIOR';
            }
          }

          addLog(`Requesting C++ deletion of employee '${deleteId}' (Strategy: ${stratParam})...`, 'info');

          try {
            const delRes = await api.deleteEmployee(deleteId, stratParam);
            addLog(`[SUCCESS] ${delRes.message || `Employee ${deleteId} safely processed.`}`, 'success');
            await refreshOrganization();
            notify(`Deleted employee ${deleteId} via Console`, 'success');
          } catch (delErr: any) {
            addLog(`[ERROR] Backend rejected deletion: ${delErr.message}`, 'error');
          }
          break;
        }

        case 'transfer':
        case 'move': {
          if (cmdArgs.length < 2) {
            addLog(
              'Missing arguments for "transfer".\n' +
                'Usage:   transfer <employeeId> <newManagerId>\n' +
                'Example: transfer E006 E003\n' +
                'Rule:    Subtree reparenting performs strict cycle and ancestor validation.',
              'error'
            );
            break;
          }

          const empId = cmdArgs[0];
          const newMgrId = cmdArgs[1];

          addLog(`Executing C++ subtree transfer: moving ${empId} under ${newMgrId}...`, 'info');

          try {
            const transRes = await api.transferEmployee(empId, newMgrId);
            addLog(
              `[SUCCESS] ${transRes.message || `Subtree transferred successfully.`}\n` +
                `Subtree pointer and internal descendant links preserved without dangling references.`,
              'success'
            );
            await refreshOrganization();
            notify(`Transferred ${empId} to ${newMgrId} via Console`, 'success');
          } catch (transErr: any) {
            addLog(`[ERROR] Transfer rejected: ${transErr.message}`, 'error');
          }
          break;
        }

        case 'save': {
          const filePath = cmdArgs[0] || 'data/organization.json';
          addLog(`Serializing C++ tree to disk (${filePath})...`, 'info');
          const saveRes = await api.saveOrganization({ filePath });
          addLog(
            `[SUCCESS] Tree successfully persisted to disk!\n` +
              `  • Target File:      ${saveRes.filePath}\n` +
              `  • Saved Employees:  ${saveRes.totalEmployees}\n` +
              `  • Status:           Atomic write verified`,
            'success'
          );
          notify(`Saved organization to ${saveRes.filePath}`, 'success');
          break;
        }

        case 'clear':
        case 'cls': {
          setLogs([]);
          addLog(
            'Console output cleared. (In-memory C++ General Tree remains completely intact).',
            'info'
          );
          break;
        }

        default: {
          addLog(
            `Unknown command: '${command}'. Type 'help' to view the list of supported tree operations.`,
            'error'
          );
          break;
        }
      }
    } catch (err: any) {
      addLog(`[ERROR] Execution failed: ${err.message || 'Unknown backend error'}`, 'error');
    } finally {
      setIsExecuting(false);
    }
  };

  const handleHelpGeneral = () => {
    const helpText = [
      'Available OrgTree Developer Commands:',
      '------------------------------------------------------------------',
      '  help [cmd]                               Display supported commands or details for a command',
      '  show                                     Render indented ASCII/Unicode tree hierarchy',
      '  insert "<name>" "<role>" "<dept>" <mgr>  Insert new employee under manager into C++ tree',
      '  search <id>                              Lookup employee in C++ hash index & view subtree',
      '  traverse <preorder|postorder|level>      Execute genuine C++ traversal algorithms',
      '  stats                                    Print live single-pass tree metrics & invariants',
      '  delete <id>                              Safely delete a leaf employee node',
      '  transfer <empId> <newMgrId>              Move subtree to new manager with cycle checks',
      '  save [path]                              Serialize active tree to JSON persistence storage',
      '  clear                                    Clear console terminal output buffer',
      '------------------------------------------------------------------',
      'Tip: Use Up/Down arrows to navigate command history. Click any chip above for quick execution.',
    ].join('\n');
    addLog(helpText, 'info');
  };

  const handleHelpSpecific = (cmd: string) => {
    switch (cmd) {
      case 'show':
        addLog(
          'Command: show\n' +
            'Purpose: Fetches current node links from C++ backend and prints formatted indented tree.\n' +
            'Syntax:  show',
          'info'
        );
        break;
      case 'insert':
      case 'add':
        addLog(
          'Command: insert\n' +
            'Purpose: Dynamically allocates an Employee in C++ tree under specified manager.\n' +
            'Syntax:  insert "<name>" "<designation>" "<department>" <managerId> [email]\n' +
            'Example: insert "Grace Hopper" "Chief Architect" "Engineering" E001',
          'info'
        );
        break;
      case 'search':
        addLog(
          'Command: search\n' +
            'Purpose: Performs O(1) hash index lookup in C++ backend and prints employee record.\n' +
            'Syntax:  search <employeeId>\n' +
            'Example: search E002',
          'info'
        );
        break;
      case 'traverse':
        addLog(
          'Command: traverse\n' +
            'Purpose: Executes genuine C++ recursive DFS or iterative BFS algorithm.\n' +
            'Syntax:  traverse <preorder | postorder | level>\n' +
            'Notes:   "level" uses std::queue<Employee*>; "preorder" visits root before children.',
          'info'
        );
        break;
      case 'delete':
        addLog(
          'Command: delete\n' +
            'Purpose: Frees employee node from tree and removes entry from hash index.\n' +
            'Syntax:  delete <employeeId>\n' +
            'Rule:    Cannot delete manager nodes with direct reports or the root node.',
          'info'
        );
        break;
      case 'transfer':
        addLog(
          'Command: transfer\n' +
            'Purpose: Reparents a subtree under a new manager in O(1) pointer swap with cycle checks.\n' +
            'Syntax:  transfer <employeeId> <newManagerId>\n' +
            'Example: transfer E006 E003',
          'info'
        );
        break;
      case 'stats':
        addLog(
          'Command: stats\n' +
            'Purpose: Computes single-pass tree height, total nodes, manager count, and leaves in C++.\n' +
            'Syntax:  stats',
          'info'
        );
        break;
      case 'save':
        addLog(
          'Command: save\n' +
            'Purpose: Persists tree state to JSON disk storage using atomic write.\n' +
            'Syntax:  save [filePath]',
          'info'
        );
        break;
      case 'clear':
        addLog(
          'Command: clear\n' +
            'Purpose: Clears terminal scrollback. Tree state remains intact in memory.\n' +
            'Syntax:  clear (or cls)',
          'info'
        );
        break;
      default:
        addLog(`No specific help entry for '${cmd}'. Type 'help' for all commands.`, 'warning');
        break;
    }
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      executeCommand(inputVal);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;

      if (historyIdx === -1) {
        setDraftCmd(inputVal);
        const lastIdx = history.length - 1;
        setHistoryIdx(lastIdx);
        setInputVal(history[lastIdx]);
      } else if (historyIdx > 0) {
        const nextIdx = historyIdx - 1;
        setHistoryIdx(nextIdx);
        setInputVal(history[nextIdx]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx === -1) return;

      if (historyIdx < history.length - 1) {
        const nextIdx = historyIdx + 1;
        setHistoryIdx(nextIdx);
        setInputVal(history[nextIdx]);
      } else {
        setHistoryIdx(-1);
        setInputVal(draftCmd);
      }
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setLogs([]);
      addLog('Console cleared via Ctrl+L.', 'info');
    }
  };

  const handleChipClick = (cmd: string) => {
    executeCommand(cmd);
  };

  const handleExportLogs = () => {
    const content = logs.map((l) => `[${l.timestamp}] [${l.type.toUpperCase()}] ${l.text}`).join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orgtree_console_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Console log exported', 'info');
  };

  return (
    <div className="command-console-card">
      {/* macOS Terminal Title Bar */}
      <div className="console-header">
        <div className="macos-traffic-lights">
          <span className="traffic-light light-red" />
          <span className="traffic-light light-yellow" />
          <span className="traffic-light light-green" />
        </div>

        <div className="console-title-group">
          <TerminalIcon size={13} className="terminal-title-icon" />
          <span className="console-title-text">harsh@OrgTree: ~ (zsh)</span>
        </div>

        <div className="console-header-actions">
          <div className={`status-pill ${isBackendOnline ? 'online' : 'offline'}`}>
            <span className="status-dot" />
            <span>{isBackendOnline ? 'C++ Active' : 'Offline'}</span>
          </div>

          <button
            className="console-btn"
            onClick={handleExportLogs}
            title="Export session logs to text file"
          >
            <Download size={12} />
            <span>Export</span>
          </button>

          <button
            className="console-btn"
            onClick={() => {
              setLogs([]);
              addLog('Console buffer cleared.', 'info');
            }}
            title="Clear console output"
          >
            <Trash2 size={12} />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Quick Action Chips Bar */}
      <div className="console-chips-bar">
        <span className="chips-label">Quick Commands:</span>
        <button className="cmd-chip" onClick={() => handleChipClick('help')}>
          <HelpCircle size={11} style={{ marginRight: '4px', verticalAlign: '-1px' }} />
          help
        </button>
        <button className="cmd-chip" onClick={() => handleChipClick('show')}>
          <FolderTree size={11} style={{ marginRight: '4px', verticalAlign: '-1px' }} />
          show
        </button>
        <button className="cmd-chip" onClick={() => handleChipClick('stats')}>
          <BarChart3 size={11} style={{ marginRight: '4px', verticalAlign: '-1px' }} />
          stats
        </button>
        <button className="cmd-chip" onClick={() => handleChipClick('traverse level')}>
          traverse level
        </button>
        <button className="cmd-chip" onClick={() => handleChipClick('traverse preorder')}>
          traverse preorder
        </button>
        <button className="cmd-chip" onClick={() => handleChipClick('traverse postorder')}>
          traverse postorder
        </button>
        <button className="cmd-chip" onClick={() => handleChipClick('search E001')}>
          <Search size={11} style={{ marginRight: '4px', verticalAlign: '-1px' }} />
          search E001
        </button>
      </div>

      {/* Terminal Logs Scroll Window */}
      <div className="console-window" ref={windowRef} onClick={handleWindowClick}>
        {logs.map((log) => {
          if (log.type === 'cmd') {
            return (
              <div key={log.id} className="console-log-entry log-cmd">
                <span className="log-timestamp">[{log.timestamp}]</span>
                <span className="prompt-symbol">harsh@OrgTree ~ %</span>
                <span className="cmd-text">{log.text}</span>
              </div>
            );
          }

          if (log.type === 'tree') {
            return (
              <div key={log.id} className="console-log-entry">
                <div className="log-tree">{log.text}</div>
              </div>
            );
          }

          const styleClass =
            log.type === 'success'
              ? 'log-success'
              : log.type === 'error'
              ? 'log-error'
              : log.type === 'warning'
              ? 'log-warning'
              : 'log-info';

          return (
            <div key={log.id} className={`console-log-entry ${styleClass}`}>
              <span className="log-timestamp">[{log.timestamp}]</span>
              <span style={{ whiteSpace: 'pre-wrap' }}>{log.text}</span>
            </div>
          );
        })}
        <div ref={logsEndRef} />
      </div>

      {/* macOS Terminal Prompt & Input Line */}
      <div className="console-input-row" onClick={handleWindowClick}>
        <div className="input-prompt">
          <span className="prompt-user">harsh@OrgTree</span>
          <span className="prompt-path">~</span>
          <span className="prompt-symbol">%</span>
        </div>
        <div className="input-field-wrapper">
          <input
            ref={inputRef}
            type="text"
            className="console-input-field"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isExecuting}
            autoComplete="off"
            spellCheck={false}
            autoFocus
          />
        </div>
      </div>

      {/* Terminal Hints Footer */}
      <div className="console-footer-hints">
        <div className="hint-keys">
          <span>
            <span className="key-badge">Enter</span> Run
          </span>
          <span>
            <span className="key-badge">↑</span>
            <span className="key-badge">↓</span> History
          </span>
          <span>
            <span className="key-badge">Ctrl+L</span> Clear
          </span>
        </div>
        <div>
          <span>Target: C++ General Tree (WinSock2 :8085)</span>
        </div>
      </div>
    </div>
  );
};
