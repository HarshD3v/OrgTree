#include "../include/OrganizationTree.h"
#include <algorithm>
#include <cctype>
#include <cstdio>
#include <sstream>

namespace {
    // Helper to convert string to lowercase for case-insensitive comparisons
    std::string toLower(const std::string& str) {
        std::string result = str;
        std::transform(result.begin(), result.end(), result.begin(),
                       [](unsigned char c) { return std::tolower(c); });
        return result;
    }

    // Helper to trim leading and trailing whitespace
    std::string trim(const std::string& str) {
        size_t first = str.find_first_not_of(" \t\n\r");
        if (first == std::string::npos) return "";
        size_t last = str.find_last_not_of(" \t\n\r");
        return str.substr(first, (last - first + 1));
    }
}

bool OrganizationTree::validateEmployeeData(const Employee& emp, std::string& errorMsg) {
    if (trim(emp.name).empty()) {
        errorMsg = "Employee name cannot be empty.";
        return false;
    }
    if (trim(emp.designation).empty()) {
        errorMsg = "Employee designation cannot be empty.";
        return false;
    }
    if (trim(emp.department).empty()) {
        errorMsg = "Employee department cannot be empty.";
        return false;
    }
    if (trim(emp.email).empty()) {
        errorMsg = "Employee email cannot be empty.";
        return false;
    }
    // Basic email format validation: must have '@' and '.' after '@'
    size_t atPos = emp.email.find('@');
    if (atPos == std::string::npos || atPos == 0) {
        errorMsg = "Invalid email format (missing '@' or user portion).";
        return false;
    }
    size_t dotPos = emp.email.find('.', atPos);
    if (dotPos == std::string::npos || dotPos == atPos + 1 || dotPos == emp.email.length() - 1) {
        errorMsg = "Invalid email format (missing domain or extension).";
        return false;
    }
    // joiningDate is optional; if missing, deterministic tie-breakers (ID) are used for seniority
    return true;
}

std::string OrganizationTree::generateNextId() {
    char buffer[32];
    while (true) {
        std::snprintf(buffer, sizeof(buffer), "E%03zu", nextIdNumber++);
        std::string candidate(buffer);
        if (idIndex.find(candidate) == idIndex.end()) {
            return candidate;
        }
    }
}

OperationResult OrganizationTree::createRoot(Employee emp) {
    if (root != nullptr) {
        return OperationResult::Fail("An organization already has a root employee. A second root is rejected.");
    }

    // Assign ID if not provided
    if (trim(emp.id).empty()) {
        emp.id = generateNextId();
    } else {
        emp.id = trim(emp.id);
        if (idIndex.find(emp.id) != idIndex.end()) {
            return OperationResult::Fail("Duplicate employee ID '" + emp.id + "' is rejected.");
        }
    }

    std::string errorMsg;
    if (!validateEmployeeData(emp, errorMsg)) {
        return OperationResult::Fail(errorMsg);
    }

    emp.parent = nullptr;
    root = std::make_unique<Employee>(std::move(emp));
    idIndex[root->id] = root.get();

    return OperationResult::Ok("Root employee '" + root->name + "' (" + root->id + ") created successfully.");
}

bool OrganizationTree::isEmpty() const noexcept {
    return root == nullptr;
}

void OrganizationTree::clear() noexcept {
    idIndex.clear();
    root.reset();
    nextIdNumber = 1;
}

const Employee* OrganizationTree::getRoot() const noexcept {
    return root.get();
}

Employee* OrganizationTree::getRoot() noexcept {
    return root.get();
}

OperationResult OrganizationTree::insertEmployee(const std::string& parentId, Employee emp, std::string* assignedId) {
    if (root == nullptr) {
        return OperationResult::Fail("Cannot insert employee: organization is empty. Create root first.");
    }

    std::string cleanParentId = trim(parentId);
    auto parentIt = idIndex.find(cleanParentId);
    if (parentIt == idIndex.end()) {
        return OperationResult::Fail("Manager with ID '" + cleanParentId + "' does not exist.");
    }
    Employee* parentNode = parentIt->second;

    // Handle ID (auto-generate or validate custom)
    if (trim(emp.id).empty()) {
        emp.id = generateNextId();
    } else {
        emp.id = trim(emp.id);
        if (idIndex.find(emp.id) != idIndex.end()) {
            return OperationResult::Fail("Duplicate employee ID '" + emp.id + "' is rejected.");
        }
    }

    std::string errorMsg;
    if (!validateEmployeeData(emp, errorMsg)) {
        return OperationResult::Fail(errorMsg);
    }

    emp.parent = parentNode;
    std::string finalId = emp.id;

    auto newChild = std::make_unique<Employee>(std::move(emp));
    Employee* rawChild = newChild.get();
    idIndex[finalId] = rawChild;
    parentNode->children.push_back(std::move(newChild));

    if (assignedId != nullptr) {
        *assignedId = finalId;
    }

    return OperationResult::Ok("Employee '" + rawChild->name + "' (" + finalId + ") inserted successfully under manager " + cleanParentId + ".");
}

Employee* OrganizationTree::findById(const std::string& id) const {
    std::string cleanId = trim(id);
    auto it = idIndex.find(cleanId);
    if (it != idIndex.end()) {
        return it->second;
    }
    return nullptr;
}

std::vector<Employee*> OrganizationTree::findByName(const std::string& name) const {
    std::vector<Employee*> matches;
    std::string queryLower = toLower(trim(name));
    if (queryLower.empty()) {
        return matches;
    }

    for (const auto& pair : idIndex) {
        if (toLower(pair.second->name).find(queryLower) != std::string::npos) {
            matches.push_back(pair.second);
        }
    }
    return matches;
}

OperationResult OrganizationTree::updateEmployee(const std::string& id,
                                                const std::string& name,
                                                const std::string& designation,
                                                const std::string& department,
                                                const std::string& email,
                                                const std::string& joiningDate) {
    Employee* emp = findById(id);
    if (emp == nullptr) {
        return OperationResult::Fail("Employee with ID '" + id + "' not found.");
    }

    Employee dummy(id, name, designation, department, email, joiningDate);
    std::string errorMsg;
    if (!validateEmployeeData(dummy, errorMsg)) {
        return OperationResult::Fail(errorMsg);
    }

    emp->name = trim(name);
    emp->designation = trim(designation);
    emp->department = trim(department);
    emp->email = trim(email);
    emp->joiningDate = trim(joiningDate);

    return OperationResult::Ok("Employee (" + id + ") updated successfully.");
}

bool OrganizationTree::isDescendant(const Employee* ancestor, const Employee* potentialDescendant) const {
    if (ancestor == nullptr || potentialDescendant == nullptr) {
        return false;
    }

    const Employee* curr = potentialDescendant;
    while (curr != nullptr) {
        if (curr == ancestor) {
            return true;
        }
        curr = curr->parent;
    }
    return false;
}

OperationResult OrganizationTree::transferEmployee(const std::string& employeeId, const std::string& newParentId) {
    if (root == nullptr) {
        return OperationResult::Fail("Organization is empty.");
    }

    Employee* emp = findById(employeeId);
    if (emp == nullptr) {
        return OperationResult::Fail("Employee with ID '" + employeeId + "' not found.");
    }

    if (emp == root.get()) {
        return OperationResult::Fail("Cannot transfer the root employee.");
    }

    Employee* newParent = findById(newParentId);
    if (newParent == nullptr) {
        return OperationResult::Fail("Target manager with ID '" + newParentId + "' not found.");
    }

    if (emp == newParent) {
        return OperationResult::Fail("Cannot transfer an employee under itself.");
    }

    // Cycle detection: ensure newParent is not a descendant of emp
    if (isDescendant(emp, newParent)) {
        return OperationResult::Fail("Cannot transfer employee under its own descendant (cycle prevention).");
    }

    if (emp->parent == newParent) {
        return OperationResult::Ok("Employee is already reporting to manager " + newParent->id + ".");
    }

    Employee* oldParent = emp->parent;
    if (oldParent == nullptr) {
        return OperationResult::Fail("Corrupt state: Non-root employee has null parent.");
    }

    // Locate and extract unique_ptr from oldParent's children vector
    std::unique_ptr<Employee> movedNode;
    for (auto it = oldParent->children.begin(); it != oldParent->children.end(); ++it) {
        if (it->get() == emp) {
            movedNode = std::move(*it);
            oldParent->children.erase(it);
            break;
        }
    }

    if (!movedNode) {
        return OperationResult::Fail("Failed to detach employee from old manager.");
    }

    // Re-parent and attach to newParent
    movedNode->parent = newParent;
    newParent->children.push_back(std::move(movedNode));

    return OperationResult::Ok("Transferred employee '" + emp->name + "' (" + emp->id + ") under manager '" + newParent->name + "' (" + newParent->id + ").");
}

void OrganizationTree::removeSubtreeFromIndex(const Employee* node) {
    if (node == nullptr) return;
    idIndex.erase(node->id);
    for (const auto& child : node->children) {
        removeSubtreeFromIndex(child.get());
    }
}

bool OrganizationTree::isSeniorTo(const Employee* a, const Employee* b) {
    if (a == nullptr) return false;
    if (b == nullptr) return true;
    if (!a->joiningDate.empty() && !b->joiningDate.empty()) {
        if (a->joiningDate != b->joiningDate) {
            return a->joiningDate < b->joiningDate; // Earliest joining date wins
        }
    } else if (!a->joiningDate.empty() && b->joiningDate.empty()) {
        return true;
    } else if (a->joiningDate.empty() && !b->joiningDate.empty()) {
        return false;
    }
    // Equal or both missing: tie-breaker is ID
    return a->id < b->id;
}

OperationResult OrganizationTree::deleteEmployee(const std::string& employeeId, DeletionStrategy strategy) {
    if (root == nullptr) {
        return OperationResult::Fail("Organization is empty.");
    }

    Employee* emp = findById(employeeId);
    if (emp == nullptr) {
        return OperationResult::Fail("Employee with ID '" + employeeId + "' not found.");
    }

    // CEO / Root is protected under ALL circumstances
    if (emp == root.get()) {
        return OperationResult::Fail("Cannot delete the root employee (CEO). Root succession is protected.");
    }

    Employee* parent = emp->parent;
    if (parent == nullptr) {
        return OperationResult::Fail("Corrupt state: Non-root employee has null parent.");
    }

    // Capture canonical ID before node destruction
    std::string canonicalId = emp->id;
    std::string empName = emp->name;

    // CASE 1: Leaf node (no subordinates) -> always safe to delete regardless of strategy
    if (emp->isLeaf()) {
        idIndex.erase(canonicalId);
        for (auto it = parent->children.begin(); it != parent->children.end(); ++it) {
            if (it->get() == emp) {
                parent->children.erase(it);
                break;
            }
        }
        return OperationResult::Ok("Employee (" + canonicalId + ") deleted successfully.");
    }

    // CASE 2: Manager with direct reports
    if (strategy == DeletionStrategy::LEAF_ONLY) {
        return OperationResult::Fail("Cannot delete manager '" + empName + "' (" + canonicalId + ") with active subordinates. Please specify a manager deletion strategy (DELETE_SUBTREE or PROMOTE_SENIOR).");
    }

    if (strategy == DeletionStrategy::DELETE_SUBTREE) {
        // Collect and erase all IDs in this subtree from index
        removeSubtreeFromIndex(emp);

        // Erase emp from parent->children; unique_ptr cascade-destroys the entire subtree
        for (auto it = parent->children.begin(); it != parent->children.end(); ++it) {
            if (it->get() == emp) {
                parent->children.erase(it);
                break;
            }
        }
        return OperationResult::Ok("Deleted manager '" + empName + "' (" + canonicalId + ") and all subordinate descendants.");
    }

    if (strategy == DeletionStrategy::PROMOTE_SENIOR) {
        if (emp->children.empty()) {
            return OperationResult::Fail("Cannot promote: Manager has no subordinates.");
        }

        // 1. Find the most senior direct child
        size_t seniorIndex = 0;
        for (size_t i = 1; i < emp->children.size(); ++i) {
            if (isSeniorTo(emp->children[i].get(), emp->children[seniorIndex].get())) {
                seniorIndex = i;
            }
        }

        // 2. Extract senior child unique_ptr
        std::unique_ptr<Employee> promotedNode = std::move(emp->children[seniorIndex]);
        emp->children.erase(emp->children.begin() + seniorIndex);

        std::string promotedId = promotedNode->id;
        std::string promotedName = promotedNode->name;

        // 3. Re-parent all other children of emp under promotedNode
        for (auto& remainingChild : emp->children) {
            remainingChild->parent = promotedNode.get();
            promotedNode->children.push_back(std::move(remainingChild));
        }
        emp->children.clear();

        // 4. Attach promotedNode to emp's parent in place of emp
        promotedNode->parent = parent;
        idIndex.erase(canonicalId);

        for (auto it = parent->children.begin(); it != parent->children.end(); ++it) {
            if (it->get() == emp) {
                // Replace emp with promotedNode (destroys emp node)
                *it = std::move(promotedNode);
                break;
            }
        }

        return OperationResult::Ok("Manager '" + empName + "' (" + canonicalId + ") deleted. Promoted most senior report '" + promotedName + "' (" + promotedId + ") to manager position.");
    }

    return OperationResult::Fail("Invalid deletion strategy specified.");
}

void OrganizationTree::preorderHelper(const Employee* node, std::vector<const Employee*>& result) const {
    if (node == nullptr) return;
    result.push_back(node);
    for (const auto& child : node->children) {
        preorderHelper(child.get(), result);
    }
}

std::vector<const Employee*> OrganizationTree::getPreorderTraversal() const {
    std::vector<const Employee*> result;
    if (root != nullptr) {
        preorderHelper(root.get(), result);
    }
    return result;
}

std::vector<const Employee*> OrganizationTree::getPreorderIterativeTraversal() const {
    std::vector<const Employee*> result;
    if (root == nullptr) return result;

    std::vector<const Employee*> stack;
    stack.push_back(root.get());

    while (!stack.empty()) {
        const Employee* curr = stack.back();
        stack.pop_back();
        result.push_back(curr);

        // Push children in reverse order so leftmost child is on top of LIFO stack
        for (auto it = curr->children.rbegin(); it != curr->children.rend(); ++it) {
            stack.push_back(it->get());
        }
    }
    return result;
}

void OrganizationTree::postorderHelper(const Employee* node, std::vector<const Employee*>& result) const {
    if (node == nullptr) return;
    for (const auto& child : node->children) {
        postorderHelper(child.get(), result);
    }
    result.push_back(node);
}

std::vector<const Employee*> OrganizationTree::getPostorderTraversal() const {
    std::vector<const Employee*> result;
    if (root != nullptr) {
        postorderHelper(root.get(), result);
    }
    return result;
}

std::vector<const Employee*> OrganizationTree::getPostorderIterativeTraversal() const {
    std::vector<const Employee*> result;
    if (root == nullptr) return result;

    // Two-Stack Iterative Postorder Algorithm
    std::vector<const Employee*> stack1;
    std::vector<const Employee*> stack2;
    stack1.push_back(root.get());

    while (!stack1.empty()) {
        const Employee* curr = stack1.back();
        stack1.pop_back();
        stack2.push_back(curr);

        // Push children from left to right onto stack1
        for (const auto& child : curr->children) {
            stack1.push_back(child.get());
        }
    }

    // Pop stack2 to obtain postorder sequence (children first, then root)
    while (!stack2.empty()) {
        result.push_back(stack2.back());
        stack2.pop_back();
    }
    return result;
}

std::vector<const Employee*> OrganizationTree::getLevelOrderTraversal() const {
    std::vector<const Employee*> result;
    if (root == nullptr) {
        return result;
    }

    std::queue<const Employee*> q;
    q.push(root.get());

    while (!q.empty()) {
        const Employee* curr = q.front();
        q.pop();
        result.push_back(curr);

        for (const auto& child : curr->children) {
            q.push(child.get());
        }
    }

    return result;
}

size_t OrganizationTree::getTotalEmployees() const noexcept {
    return idIndex.size();
}

int OrganizationTree::computeStatsHelper(const Employee* node, size_t& total, size_t& managers, size_t& leaves) const {
    if (node == nullptr) {
        return 0;
    }
    total++;
    if (node->isLeaf()) {
        leaves++;
        return 1;
    }

    managers++;
    int maxChildHeight = 0;
    for (const auto& child : node->children) {
        maxChildHeight = std::max(maxChildHeight, computeStatsHelper(child.get(), total, managers, leaves));
    }
    return 1 + maxChildHeight;
}

TreeStatistics OrganizationTree::getStatistics() const {
    if (root == nullptr) {
        return {0, 0, 0, 0};
    }
    size_t total = 0;
    size_t managers = 0;
    size_t leaves = 0;
    int height = computeStatsHelper(root.get(), total, managers, leaves);
    return {total, managers, leaves, height};
}

size_t OrganizationTree::getManagerCount() const {
    return getStatistics().managerCount;
}

size_t OrganizationTree::getLeafCount() const {
    return getStatistics().leafCount;
}

int OrganizationTree::calculateHeightHelper(const Employee* node) const {
    if (node == nullptr) {
        return 0;
    }
    if (node->children.empty()) {
        return 1;
    }

    int maxChildHeight = 0;
    for (const auto& child : node->children) {
        maxChildHeight = std::max(maxChildHeight, calculateHeightHelper(child.get()));
    }
    return 1 + maxChildHeight;
}

int OrganizationTree::getHeight() const {
    return getStatistics().height;
}

int OrganizationTree::getDepth(const std::string& id) const {
    const Employee* emp = findById(id);
    if (emp == nullptr) {
        return -1;
    }

    int depth = 0;
    const Employee* curr = emp;
    while (curr->parent != nullptr) {
        depth++;
        curr = curr->parent;
    }
    return depth;
}

bool OrganizationTree::verifyInvariants() const {
    if (root == nullptr) {
        return idIndex.empty();
    }

    // 1. Root parent must be null
    if (root->parent != nullptr) {
        return false;
    }

    // 2. Traversal count must match index size
    auto nodes = getLevelOrderTraversal();
    if (nodes.size() != idIndex.size()) {
        return false;
    }

    // 3. Every node must be in idIndex with identical pointer, and parent links must be consistent
    for (const Employee* emp : nodes) {
        auto it = idIndex.find(emp->id);
        if (it == idIndex.end() || it->second != emp) {
            return false;
        }

        if (emp != root.get()) {
            if (emp->parent == nullptr) return false;
            // Check that parent's children contains emp
            bool foundInParent = false;
            for (const auto& childPtr : emp->parent->children) {
                if (childPtr.get() == emp) {
                    foundInParent = true;
                    break;
                }
            }
            if (!foundInParent) return false;
        }
    }

    return true;
}

