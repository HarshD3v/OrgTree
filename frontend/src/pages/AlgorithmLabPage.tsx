import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
  Node,
  Edge,
  NodeTypes,
  BackgroundVariant,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import './AlgorithmLabPage.css';

import { useApp } from '../context/AppContext';
import { Employee, AlgorithmTrace, TraceEvent } from '../types';
import { api } from '../services/api';
import { calculateDagreLayout } from '../utils/dagreLayout';
import { AlgorithmNode, AlgorithmNodeData } from '../components/tree/AlgorithmNode';
import { AlgorithmControls } from '../components/algorithms/AlgorithmControls';
import {
  AlgorithmResultPanel,
  SelectedAlgorithmKey,
} from '../components/algorithms/AlgorithmResultPanel';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import {
  Search,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';

const nodeTypes: NodeTypes = {
  algoNode: AlgorithmNode,
};

const AlgorithmLabContent: React.FC = () => {
  const { organization, setIsWelcomeOpen } = useApp();
  const reactFlow = useReactFlow();

  const getInitialAlgo = (): SelectedAlgorithmKey => {
    try {
      const a = new URLSearchParams(window.location.search).get('algo');
      const v = new URLSearchParams(window.location.search).get('variant');
      if (a === 'postorder') {
        return v === 'iterative' ? 'POSTORDER_ITER' : 'POSTORDER_REC';
      }
      if (a === 'levelorder') return 'LEVEL_ORDER';
      if (a === 'search') return 'SEARCH';
      if (a === 'preorder') {
        return v === 'iterative' ? 'PREORDER_ITER' : 'PREORDER_REC';
      }
    } catch {}
    return 'PREORDER_REC';
  };

  const [activeAlgorithm, setActiveAlgorithm] = useState<SelectedAlgorithmKey>(getInitialAlgo);
  const [searchTargetId, setSearchTargetId] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('q') || 'E006';
    } catch {
      return 'E006';
    }
  });
  const [activeSearchQuery, setActiveSearchQuery] = useState(searchTargetId);

  // Trace State
  const [trace, setTrace] = useState<AlgorithmTrace | null>(null);
  const requestIdRef = React.useRef(0);
  const [currentStep, setCurrentStep] = useState<number>(() => {
    try {
      const s = new URLSearchParams(window.location.search).get('step');
      if (s) return parseInt(s, 10);
    } catch {}
    return 0;
  });
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);
  const [isLoadingTrace, setIsLoadingTrace] = useState<boolean>(false);
  const [traceError, setTraceError] = useState<string | null>(null);

  // Nodes & Edges
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const employees = useMemo(() => organization?.employees || [], [organization]);

  const employeeMap = useMemo(() => {
    const map = new Map<string, Employee>();
    for (const emp of employees) {
      map.set(emp.id, emp);
    }
    return map;
  }, [employees]);

  // Fetch genuine C++ trace for the active algorithm
  const fetchTrace = useCallback(
    async (
      algo: SelectedAlgorithmKey,
      query?: string,
      stepToSet?: number,
    ) => {
      const currentReqId = ++requestIdRef.current;
      setIsLoadingTrace(true);
      setTraceError(null);
      setIsPlaying(false);
      if (stepToSet !== undefined) {
        setCurrentStep(stepToSet);
      } else {
        setCurrentStep(0);
      }

      try {
        let res: AlgorithmTrace;
        if (algo === 'PREORDER_REC') {
          res = await api.getPreorderTraversal('recursive');
        } else if (algo === 'PREORDER_ITER') {
          res = await api.getPreorderTraversal('iterative');
        } else if (algo === 'POSTORDER_REC') {
          res = await api.getPostorderTraversal('recursive');
        } else if (algo === 'POSTORDER_ITER') {
          res = await api.getPostorderTraversal('iterative');
        } else if (algo === 'LEVEL_ORDER') {
          res = await api.getLevelOrderTraversal();
        } else {
          const searchRes = await api.searchEmployees(query || searchTargetId);
          res = searchRes.trace;
        }

        // Only commit trace if this request is still the active one
        if (currentReqId === requestIdRef.current) {
          setTrace(res);
        }
      } catch (err: any) {
        if (currentReqId === requestIdRef.current) {
          setTraceError(err.message || 'Failed to fetch algorithm trace from C++ backend.');
          setTrace(null);
        }
      } finally {
        if (currentReqId === requestIdRef.current) {
          setIsLoadingTrace(false);
        }
      }
    },
    [searchTargetId],
  );

  // Safe algorithm switching handler
  const handleAlgorithmChange = useCallback((algo: SelectedAlgorithmKey) => {
    if (algo === activeAlgorithm) return;
    setIsPlaying(false);
    setTrace(null);
    setCurrentStep(0);
    setActiveAlgorithm(algo);
  }, [activeAlgorithm]);

  // Load trace on mount or algorithm change
  useEffect(() => {
    if (organization && !organization.empty && employees.length > 0) {
      let initStep: number | undefined = undefined;
      try {
        const s = new URLSearchParams(window.location.search).get('step');
        if (s) initStep = parseInt(s, 10);
      } catch {}

      fetchTrace(
        activeAlgorithm,
        activeAlgorithm === 'SEARCH' ? searchTargetId : undefined,
        initStep,
      );
    }
  }, [activeAlgorithm, organization, employees.length]);

  // Current event snapshot
  const currentEvent: TraceEvent | null = useMemo(() => {
    if (!trace || currentStep === 0 || currentStep > trace.events.length) {
      return null;
    }
    return trace.events[currentStep - 1];
  }, [trace, currentStep]);

  // Initial Dagre Layout calculation
  useEffect(() => {
    if (employees.length === 0) {
      setNodes([]);
      setEdges([]);
      return;
    }

    const { nodes: baseNodes, edges: baseEdges } = calculateDagreLayout(
      employees,
      {
        direction: 'TB',
        nodeWidth: 230,
        nodeHeight: 95,
      },
      null,
      null,
      {
        onToggleCollapse: () => {},
        onAddReport: () => {},
        onSelectEmployee: () => {},
        onFocusSubtree: () => {},
      },
    );

    // Convert to algorithm nodes
    const algoNodes: Node[] = baseNodes.map((n) => {
      const emp = (n.data as any).employee as Employee;
      return {
        ...n,
        type: 'algoNode',
        data: {
          employee: emp,
          isCurrent: false,
          isVisited: false,
          isInQueue: false,
          isInStack: false,
          isTarget: false,
          isFound: false,
        } as AlgorithmNodeData,
      };
    });

    setNodes(algoNodes);
    setEdges(baseEdges);

    // Fit view once on load
    setTimeout(() => {
      reactFlow.fitView({ padding: 0.2, duration: 600 });
    }, 150);
  }, [employees]);

  // Update node visual states dynamically on each step change
  useEffect(() => {
    if (!trace || currentStep === 0) {
      setNodes((prevNodes) =>
        prevNodes.map((node) => {
          const emp = (node.data as any).employee as Employee;
          return {
            ...node,
            data: {
              ...node.data,
              employee: emp,
              isCurrent: false,
              isVisited: false,
              isInQueue: false,
              isInStack: false,
              isTarget: activeAlgorithm === 'SEARCH' && emp.id === activeSearchQuery,
              isFound: false,
              orderIndex: undefined,
            } as AlgorithmNodeData,
          };
        }),
      );

      setEdges((prevEdges) =>
        prevEdges.map((edge) => ({
          ...edge,
          animated: false,
          style: {
            stroke: 'rgba(255, 255, 255, 0.12)',
            strokeWidth: 1.25,
            opacity: 0.6,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 12,
            height: 12,
            color: '#6C7887',
          },
        })),
      );
      return;
    }

    const visitedSet = new Set(currentEvent ? currentEvent.visitedIds : []);
    const queueSet = new Set(currentEvent ? currentEvent.queueState : []);
    const stackSet = new Set(currentEvent ? currentEvent.stackState : []);
    const currentId = currentEvent ? currentEvent.currentNodeId : null;
    const isFoundAction = currentEvent?.action === 'FOUND';

    setNodes((prevNodes) =>
      prevNodes.map((node) => {
        const emp = (node.data as any).employee as Employee;
        const isCurrent = emp.id === currentId;
        const isVisited = visitedSet.has(emp.id);
        const isInQueue = queueSet.has(emp.id);
        const isInStack = stackSet.has(emp.id);
        const isTarget = activeAlgorithm === 'SEARCH' && emp.id === activeSearchQuery;
        const isFound = isTarget && isFoundAction && isCurrent;

        let orderIndex: number | undefined = undefined;
        if (currentEvent && currentEvent.visitedIds) {
          const idx = currentEvent.visitedIds.indexOf(emp.id);
          if (idx !== -1) orderIndex = idx + 1;
        }

        return {
          ...node,
          data: {
            ...node.data,
            employee: emp,
            isCurrent,
            isVisited,
            isInQueue,
            isInStack,
            isTarget,
            isFound,
            orderIndex,
          } as AlgorithmNodeData,
        };
      }),
    );

    // Dynamic Edge Highlighting
    setEdges((prevEdges) =>
      prevEdges.map((edge) => {
        const isTargetVisited = visitedSet.has(edge.target);
        const isCurrentEdge = edge.target === currentId;

        if (isCurrentEdge) {
          return {
            ...edge,
            animated: true,
            style: {
              stroke: '#78A6FF',
              strokeWidth: 2,
              opacity: 1,
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              width: 12,
              height: 12,
              color: '#78A6FF',
            },
          };
        } else if (isTargetVisited) {
          return {
            ...edge,
            animated: false,
            style: {
              stroke: 'rgba(56, 199, 130, 0.6)',
              strokeWidth: 1.5,
              opacity: 0.8,
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              width: 12,
              height: 12,
              color: '#38C782',
            },
          };
        } else {
          return {
            ...edge,
            animated: false,
            style: {
              stroke: 'rgba(255, 255, 255, 0.12)',
              strokeWidth: 1.25,
              opacity: 0.5,
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              width: 12,
              height: 12,
              color: '#6C7887',
            },
          };
        }
      }),
    );
  }, [currentStep, currentEvent, activeAlgorithm, activeSearchQuery, trace]);

  // Playback handlers
  const handlePlay = useCallback(() => {
    if (!trace) return;
    if (currentStep >= trace.totalSteps) {
      setCurrentStep(1);
    }
    setIsPlaying(true);
  }, [trace, currentStep]);

  const handlePause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const handleNext = useCallback(() => {
    if (!trace) return;
    setIsPlaying(false);
    setCurrentStep((prev) => Math.min(prev + 1, trace.totalSteps));
  }, [trace]);

  const handlePrev = useCallback(() => {
    setIsPlaying(false);
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  }, []);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setCurrentStep(0);
  }, []);

  // Animation ticker loop
  useEffect(() => {
    if (!isPlaying || !trace) return;

    const intervalMs = Math.max(150, Math.floor(1000 / speed));
    const timer = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= trace.totalSteps) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isPlaying, trace, speed]);

  // Search submission handler
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchTargetId.trim().toUpperCase();
    if (!query) return;
    setActiveSearchQuery(query);
    fetchTrace('SEARCH', query);
  };

  if (!organization || organization.empty || employees.length === 0) {
    return (
      <div className="algo-empty-wrapper">
        <EmptyState
          icon={<Sparkles size={24} />}
          badge="Algorithm Visualizer"
          title="No Tree Hierarchy Loaded"
          description="Load or create an organization hierarchy to inspect and step through general tree traversals and searches."
          action={
            <Button
              variant="primary"
              size="md"
              onClick={() => setIsWelcomeOpen(true)}
              leftIcon={<Sparkles size={16} />}
            >
              Load Sample Dataset
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="algo-lab-container">
      {/* Top Header & Compact Segmented Algorithm Selector */}
      <div className="algo-lab-header">
        <div className="title-row">
          <h1 className="algo-lab-title">Algorithm Lab</h1>
          <span className="algo-badge-pill">C++ Telemetry</span>
        </div>

        {/* Explicit Algorithm Navigation Selector */}
        <div className="algo-tabs">
          <button
            className={`algo-tab-btn ${activeAlgorithm === 'PREORDER_REC' ? 'active' : ''}`}
            onClick={() => handleAlgorithmChange('PREORDER_REC')}
          >
            Preorder — Recursive
          </button>

          <button
            className={`algo-tab-btn ${activeAlgorithm === 'PREORDER_ITER' ? 'active' : ''}`}
            onClick={() => handleAlgorithmChange('PREORDER_ITER')}
          >
            Preorder — Iterative
          </button>

          <button
            className={`algo-tab-btn ${activeAlgorithm === 'POSTORDER_REC' ? 'active' : ''}`}
            onClick={() => handleAlgorithmChange('POSTORDER_REC')}
          >
            Postorder — Recursive
          </button>

          <button
            className={`algo-tab-btn ${activeAlgorithm === 'POSTORDER_ITER' ? 'active' : ''}`}
            onClick={() => handleAlgorithmChange('POSTORDER_ITER')}
          >
            Postorder — Iterative
          </button>

          <button
            className={`algo-tab-btn ${activeAlgorithm === 'LEVEL_ORDER' ? 'active' : ''}`}
            onClick={() => handleAlgorithmChange('LEVEL_ORDER')}
          >
            Level-order
          </button>

          <button
            className={`algo-tab-btn ${activeAlgorithm === 'SEARCH' ? 'active' : ''}`}
            onClick={() => handleAlgorithmChange('SEARCH')}
          >
            Tree Search
          </button>
        </div>
      </div>

      {/* Search Bar (only shown when Tree Search is active) */}
      {activeAlgorithm === 'SEARCH' && (
        <form className="algo-search-bar" onSubmit={handleSearchSubmit}>
          <div className="search-input-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Enter Employee ID (e.g., E006, E008)..."
              value={searchTargetId}
              onChange={(e) => setSearchTargetId(e.target.value)}
              required
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={isLoadingTrace}
            leftIcon={<Search size={13} />}
          >
            Search
          </Button>
          <span className="search-hint">Preorder DFS search</span>
        </form>
      )}

      {/* Main Two-Column Layout */}
      <div className="algo-lab-layout">
        {/* Left Column: Large Tree Canvas & Bottom Playback Controls */}
        <div className="algo-canvas-column">
          <div className="algo-flow-wrapper">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              nodeTypes={nodeTypes}
              nodesDraggable={true}
              nodesConnectable={false}
              elementsSelectable={false}
              minZoom={0.2}
              maxZoom={2.5}
              proOptions={{ hideAttribution: true }}
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={18}
                size={1.2}
                color="rgba(255, 255, 255, 0.06)"
              />
              <Controls showInteractive={false} className="algo-flow-controls" />
            </ReactFlow>
          </div>

          {/* Compact Playback Toolbar */}
          <AlgorithmControls
            currentStep={currentStep}
            totalSteps={trace ? trace.totalSteps : 0}
            isPlaying={isPlaying}
            speed={speed}
            onPlay={handlePlay}
            onPause={handlePause}
            onNext={handleNext}
            onPrev={handlePrev}
            onReset={handleReset}
            onSpeedChange={setSpeed}
            onStepSelect={setCurrentStep}
          />
        </div>

        {/* Right Column: Simplified Results & Complexity Panel */}
        <div className="algo-telemetry-column">
          {traceError && (
            <div className="algo-error-banner">
              <AlertTriangle size={15} />
              <span>{traceError}</span>
            </div>
          )}

          <AlgorithmResultPanel
            algorithmKey={activeAlgorithm}
            currentStep={currentStep}
            totalSteps={trace ? trace.totalSteps : 0}
            currentEvent={currentEvent}
            trace={trace}
            searchTargetId={activeSearchQuery}
            totalNodes={employees.length}
            employeeMap={employeeMap}
          />
        </div>
      </div>
    </div>
  );
};

export const AlgorithmLabPage: React.FC = () => {
  return (
    <ReactFlowProvider>
      <AlgorithmLabContent />
    </ReactFlowProvider>
  );
};
