#ifndef ALGORITHM_TRACES_H
#define ALGORITHM_TRACES_H

#include "OrganizationTree.h"
#include "SimpleJson.h"
#include <string>
#include <vector>

/**
 * @brief Represents a discrete animation step/frame in algorithm playback.
 */
struct TraceEvent {
    size_t stepIndex{0};                 // 1-based sequential step index
    std::string action;                  // "PUSH_STACK", "POP_STACK", "ENQUEUE", "DEQUEUE", "VISIT", "EXAMINE", "FOUND", "NOT_FOUND", "COMPLETE"
    std::string currentNodeId;           // Active employee ID
    std::string currentNodeName;         // Active employee name
    std::string currentNodeDesignation;  // Active employee title
    std::string message;                 // Educational explanation of this exact algorithmic step
    std::vector<std::string> visitedIds; // All IDs visited up to this point
    std::vector<std::string> queueState; // Active snapshot of BFS queue IDs
    std::vector<std::string> stackState; // Active snapshot of DFS call stack IDs or Stack 1
    std::vector<std::string> stack2State; // Active snapshot of Stack 2 IDs (for Two-Stack Postorder)
    int depth{0};                        // Tree depth of the active node
    int pseudocodeLine{0};               // 1-based line of pseudocode currently executing

    JsonValue toJson() const;
};

/**
 * @brief Represents the complete trace result for a traversal or search algorithm execution.
 */
struct AlgorithmTraceResult {
    std::string algorithm;               // "PREORDER", "POSTORDER", "LEVEL_ORDER", "SEARCH"
    std::string status;                  // "SUCCESS", "NOT_FOUND", "EMPTY_TREE"
    std::string query;                   // Query string (if search)
    size_t totalSteps{0};
    std::vector<std::string> finalOrder; // Final traversal ID sequence
    std::vector<TraceEvent> events;

    JsonValue toJson() const;
};

/**
 * @brief Dedicated trace generator that executes genuine C++ tree algorithms and records every event.
 */
class AlgorithmTraceGenerator {
private:
    static void preorderTraceHelper(const Employee* node,
                                    const OrganizationTree& tree,
                                    std::vector<std::string>& callStack,
                                    std::vector<std::string>& visited,
                                    AlgorithmTraceResult& trace);

    static void postorderTraceHelper(const Employee* node,
                                     const OrganizationTree& tree,
                                     std::vector<std::string>& callStack,
                                     std::vector<std::string>& visited,
                                     AlgorithmTraceResult& trace);

public:
    static AlgorithmTraceResult generatePreorderRecursiveTrace(const OrganizationTree& tree);
    static AlgorithmTraceResult generatePreorderIterativeTrace(const OrganizationTree& tree);
    static AlgorithmTraceResult generatePostorderRecursiveTrace(const OrganizationTree& tree);
    static AlgorithmTraceResult generatePostorderIterativeTrace(const OrganizationTree& tree);
    static AlgorithmTraceResult generateLevelOrderTrace(const OrganizationTree& tree);
    static AlgorithmTraceResult generateSearchTrace(const OrganizationTree& tree, const std::string& query);

    // Aliases for backwards compatibility
    static AlgorithmTraceResult generatePreorderTrace(const OrganizationTree& tree) {
        return generatePreorderRecursiveTrace(tree);
    }
    static AlgorithmTraceResult generatePostorderTrace(const OrganizationTree& tree) {
        return generatePostorderRecursiveTrace(tree);
    }
};

#endif // ALGORITHM_TRACES_H

