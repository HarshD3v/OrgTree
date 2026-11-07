#ifndef ORGANIZATION_TREE_H
#define ORGANIZATION_TREE_H

#include "Employee.h"
#include <string>
#include <vector>
#include <memory>
#include <unordered_map>
#include <queue>
#include <functional>

/**
 * @brief Strategy options for deleting an employee node in the tree.
 */
enum class DeletionStrategy {
    LEAF_ONLY,       // Only allow deletion if node has 0 subordinates
    DELETE_SUBTREE,  // Cascade deletion of node and all its descendants
    PROMOTE_SENIOR   // Promote most senior direct report to manager position
};

/**
 * @brief Structure holding core tree statistics.
 */
struct TreeStatistics {
    size_t totalEmployees{0};
    size_t managerCount{0};
    size_t leafCount{0};
    int height{0};
};

/**
 * @brief Result struct for operations returning status and human-readable message.
 */
struct OperationResult {
    bool success{false};
    std::string message;

    static OperationResult Ok(std::string msg = "") {
        return {true, std::move(msg)};
    }
    static OperationResult Fail(std::string msg) {
        return {false, std::move(msg)};
    }
};

/**
 * @brief Rooted General Tree implementation for OrgTree.
 * 
 * Invariants Enforced:
 * 1. Exactly one root node when non-empty.
 * 2. Root node has parent == nullptr.
 * 3. Every non-root node has exactly one parent.
 * 4. Each node owns its children through std::unique_ptr<Employee>.
 * 5. Parent pointers are non-owning raw pointers (Employee*).
 * 6. Node IDs are unique across the entire organization.
 * 7. Tree is strictly acyclic.
 * 8. Deletion is restricted to leaf nodes to prevent orphaned subordinates.
 */
class OrganizationTree {
private:
    std::unique_ptr<Employee> root{nullptr};
    std::unordered_map<std::string, Employee*> idIndex;
    size_t nextIdNumber{1};

    // Internal traversal helpers
    void preorderHelper(const Employee* node, std::vector<const Employee*>& result) const;
    void postorderHelper(const Employee* node, std::vector<const Employee*>& result) const;
    int calculateHeightHelper(const Employee* node) const;
    int computeStatsHelper(const Employee* node, size_t& total, size_t& managers, size_t& leaves) const;
    void removeSubtreeFromIndex(const Employee* node);
    static bool isSeniorTo(const Employee* a, const Employee* b);

public:
    OrganizationTree() = default;
    ~OrganizationTree() = default;

    // Non-copyable (unique_ptr ownership)
    OrganizationTree(const OrganizationTree&) = delete;
    OrganizationTree& operator=(const OrganizationTree&) = delete;

    // Movable
    OrganizationTree(OrganizationTree&&) noexcept = default;
    OrganizationTree& operator=(OrganizationTree&&) noexcept = default;

    // --- A. Organization Setup & Lifecycle ---
    OperationResult createRoot(Employee emp);
    bool isEmpty() const noexcept;
    void clear() noexcept;
    const Employee* getRoot() const noexcept;
    Employee* getRoot() noexcept;

    // --- B. Employee Insertion ---
    OperationResult insertEmployee(const std::string& parentId, Employee emp, std::string* assignedId = nullptr);
    std::string generateNextId();

    // --- C. Employee Searching ---
    Employee* findById(const std::string& id) const;
    std::vector<Employee*> findByName(const std::string& name) const;

    // --- D. Employee Updates ---
    OperationResult updateEmployee(const std::string& id,
                                  const std::string& name,
                                  const std::string& designation,
                                  const std::string& department,
                                  const std::string& email,
                                  const std::string& joiningDate);

    // --- E. Employee Transfer (Re-parenting) ---
    OperationResult transferEmployee(const std::string& employeeId, const std::string& newParentId);
    bool isDescendant(const Employee* ancestor, const Employee* potentialDescendant) const;

    // --- F. Employee Deletion ---
    OperationResult deleteEmployee(const std::string& employeeId, DeletionStrategy strategy = DeletionStrategy::LEAF_ONLY);

    // --- G. Tree Traversals ---
    std::vector<const Employee*> getPreorderTraversal() const;
    std::vector<const Employee*> getPreorderIterativeTraversal() const;
    std::vector<const Employee*> getPostorderTraversal() const;
    std::vector<const Employee*> getPostorderIterativeTraversal() const;
    std::vector<const Employee*> getLevelOrderTraversal() const;

    // --- H. Tree Statistics ---
    size_t getTotalEmployees() const noexcept;
    size_t getManagerCount() const;
    size_t getLeafCount() const;
    int getHeight() const;
    int getDepth(const std::string& id) const;
    TreeStatistics getStatistics() const;

    // --- Validation & Invariant Checking ---
    static bool validateEmployeeData(const Employee& emp, std::string& errorMsg);
    bool verifyInvariants() const;
};

#endif // ORGANIZATION_TREE_H

