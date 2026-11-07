#include "../../backend/include/OrganizationTree.h"
#include <iostream>
#include <string>
#include <vector>
#include <cassert>

namespace {
    int totalTests = 0;
    int passedTests = 0;
    int failedTests = 0;

    void recordResult(bool success, const std::string& testName, const std::string& errorDetail = "") {
        totalTests++;
        if (success) {
            passedTests++;
            std::cout << "  [PASS] Test " << totalTests << ": " << testName << "\n";
        } else {
            failedTests++;
            std::cout << "  [FAIL] Test " << totalTests << ": " << testName << "\n";
            if (!errorDetail.empty()) {
                std::cout << "         Reason: " << errorDetail << "\n";
            }
        }
    }

    std::vector<std::string> extractIds(const std::vector<const Employee*>& list) {
        std::vector<std::string> ids;
        ids.reserve(list.size());
        for (const Employee* emp : list) {
            if (emp != nullptr) ids.push_back(emp->id);
        }
        return ids;
    }
}

// 1. Creating an organization
void test1_CreateOrganization() {
    OrganizationTree tree;
    Employee ceo("E001", "Alice Smith", "Chief Executive Officer", "Executive", "alice@orgtree.com", "2020-01-01");
    auto res = tree.createRoot(std::move(ceo));

    bool ok = res.success &&
              !tree.isEmpty() &&
              tree.getRoot() != nullptr &&
              tree.getRoot()->id == "E001" &&
              tree.getRoot()->name == "Alice Smith" &&
              tree.getTotalEmployees() == 1 &&
              tree.verifyInvariants();

    recordResult(ok, "Creating an organization");
}

// 2. Creating an empty organization
void test2_CreateEmptyOrganization() {
    OrganizationTree tree;
    bool ok = tree.isEmpty() &&
              tree.getRoot() == nullptr &&
              tree.getTotalEmployees() == 0 &&
              tree.getHeight() == 0 &&
              tree.getPreorderTraversal().empty() &&
              tree.getPostorderTraversal().empty() &&
              tree.getLevelOrderTraversal().empty() &&
              tree.verifyInvariants();

    recordResult(ok, "Creating an empty organization");
}

// 3. Inserting multiple employees under one manager
void test3_InsertMultipleUnderOneManager() {
    OrganizationTree tree;
    tree.createRoot(Employee("E001", "Alice", "CEO", "Exec", "alice@org.com", "2020-01-01"));

    auto r1 = tree.insertEmployee("E001", Employee("E002", "Bob", "VP Eng", "Eng", "bob@org.com", "2020-02-01"));
    auto r2 = tree.insertEmployee("E001", Employee("E003", "Charlie", "VP Sales", "Sales", "charlie@org.com", "2020-03-01"));

    Employee* root = tree.getRoot();
    bool ok = r1.success && r2.success &&
              root->childCount() == 2 &&
              tree.getTotalEmployees() == 3 &&
              root->children[0]->name == "Bob" &&
              root->children[1]->name == "Charlie" &&
              root->children[0]->parent == root &&
              root->children[1]->parent == root &&
              tree.verifyInvariants();

    recordResult(ok, "Inserting multiple employees under one manager");
}

// 4. Automatic ID generation
void test4_AutoIdGeneration() {
    OrganizationTree tree;
    // Root with empty ID -> should auto-generate E001
    tree.createRoot(Employee("", "Root Alice", "CEO", "Exec", "alice@org.com", "2020-01-01"));
    std::string rootId = tree.getRoot()->id;

    // Subordinate with empty ID -> should auto-generate E002
    std::string childId;
    auto res = tree.insertEmployee(rootId, Employee("", "Sub Bob", "Dir", "Eng", "bob@org.com", "2020-02-01"), &childId);

    bool ok = res.success &&
              !rootId.empty() &&
              !childId.empty() &&
              rootId != childId &&
              rootId == "E001" &&
              childId == "E002" &&
              tree.findById("E001") != nullptr &&
              tree.findById("E002") != nullptr &&
              tree.verifyInvariants();

    recordResult(ok, "Automatic ID generation");
}

// 5. Custom ID insertion
void test5_CustomIdInsertion() {
    OrganizationTree tree;
    tree.createRoot(Employee("EXEC-01", "Alice", "CEO", "Exec", "alice@org.com", "2020-01-01"));
    auto res = tree.insertEmployee("EXEC-01", Employee("CUSTOM-ENG-99", "Diana", "Architect", "Eng", "diana@org.com", "2021-05-10"));

    Employee* found = tree.findById("CUSTOM-ENG-99");
    bool ok = res.success &&
              found != nullptr &&
              found->name == "Diana" &&
              found->department == "Eng" &&
              tree.verifyInvariants();

    recordResult(ok, "Custom ID insertion");
}

// 6. Duplicate ID rejection
void test6_DuplicateIdRejection() {
    OrganizationTree tree;
    tree.createRoot(Employee("E001", "Alice", "CEO", "Exec", "alice@org.com", "2020-01-01"));

    // Attempt to insert another employee with ID E001
    auto res = tree.insertEmployee("E001", Employee("E001", "Imposter", "Spy", "Ops", "spy@org.com", "2020-01-01"));

    bool ok = !res.success &&
              tree.getTotalEmployees() == 1 &&
              tree.getRoot()->childCount() == 0 &&
              tree.verifyInvariants();

    recordResult(ok, "Duplicate ID rejection");
}

// 7. Searching by ID
void test7_SearchById() {
    OrganizationTree tree;
    tree.createRoot(Employee("E001", "Alice", "CEO", "Exec", "alice@org.com", "2020-01-01"));
    tree.insertEmployee("E001", Employee("E002", "Bob", "VP", "Eng", "bob@org.com", "2020-02-01"));

    Employee* foundBob = tree.findById("E002");
    Employee* notFound = tree.findById("NON_EXISTENT");

    bool ok = (foundBob != nullptr && foundBob->name == "Bob") &&
              (notFound == nullptr);

    recordResult(ok, "Searching by ID");
}

// 8. Case-insensitive name search
void test8_CaseInsensitiveNameSearch() {
    OrganizationTree tree;
    tree.createRoot(Employee("E001", "Alice Smith", "CEO", "Exec", "alice@org.com", "2020-01-01"));
    // Insert two employees with identical names but different departments/IDs
    tree.insertEmployee("E001", Employee("E002", "David Miller", "Engineer", "Eng", "d1@org.com", "2021-01-01"));
    tree.insertEmployee("E001", Employee("E003", "David Miller", "Recruiter", "HR", "d2@org.com", "2022-01-01"));

    auto matchesUpper = tree.findByName("DAVID MILLER");
    auto matchesLower = tree.findByName("david miller");
    auto matchesMixed = tree.findByName("DaViD MiLlEr");

    bool ok = matchesUpper.size() == 2 &&
              matchesLower.size() == 2 &&
              matchesMixed.size() == 2 &&
              matchesUpper[0]->id != matchesUpper[1]->id;

    recordResult(ok, "Case-insensitive name search");
}

// 9. Updating employee details
void test9_UpdateEmployeeDetails() {
    OrganizationTree tree;
    tree.createRoot(Employee("E001", "Alice", "CEO", "Exec", "alice@org.com", "2020-01-01"));
    tree.insertEmployee("E001", Employee("E002", "Bob", "Junior Dev", "Eng", "bob@org.com", "2020-02-01"));

    auto res = tree.updateEmployee("E002", "Robert Tables", "Senior Lead", "Core Eng", "robert@org.com", "2020-02-01");
    Employee* bob = tree.findById("E002");

    bool ok = res.success &&
              bob != nullptr &&
              bob->name == "Robert Tables" &&
              bob->designation == "Senior Lead" &&
              bob->department == "Core Eng" &&
              bob->email == "robert@org.com" &&
              bob->parent == tree.getRoot() && // Reporting relation intact
              tree.verifyInvariants();

    recordResult(ok, "Updating employee details");
}

// Helper to build a standard 5-node test tree:
// Node A (Root) has children: B, C
// Node B (Manager) has children: D, E
// Node C (Leaf), D (Leaf), E (Leaf)
static OrganizationTree buildSampleFiveNodeTree() {
    OrganizationTree tree;
    tree.createRoot(Employee("A", "Alice", "CEO", "Exec", "a@org.com", "2020-01-01"));
    tree.insertEmployee("A", Employee("B", "Bob", "VP Eng", "Eng", "b@org.com", "2020-02-01"));
    tree.insertEmployee("A", Employee("C", "Charlie", "VP Sales", "Sales", "c@org.com", "2020-03-01"));
    tree.insertEmployee("B", Employee("D", "David", "Dev 1", "Eng", "d@org.com", "2021-01-01"));
    tree.insertEmployee("B", Employee("E", "Eve", "Dev 2", "Eng", "e@org.com", "2021-02-01"));
    return tree;
}

// 10. Preorder traversal: A -> B -> D -> E -> C
void test10_PreorderTraversal() {
    OrganizationTree tree = buildSampleFiveNodeTree();
    auto list = tree.getPreorderTraversal();

    std::vector<std::string> expected = {"A", "B", "D", "E", "C"};
    bool ok = list.size() == expected.size();
    if (ok) {
        for (size_t i = 0; i < expected.size(); ++i) {
            if (list[i]->id != expected[i]) {
                ok = false;
                break;
            }
        }
    }
    recordResult(ok, "Preorder traversal");
}

// 11. Postorder traversal: D -> E -> B -> C -> A
void test11_PostorderTraversal() {
    OrganizationTree tree = buildSampleFiveNodeTree();
    auto list = tree.getPostorderTraversal();

    std::vector<std::string> expected = {"D", "E", "B", "C", "A"};
    bool ok = list.size() == expected.size();
    if (ok) {
        for (size_t i = 0; i < expected.size(); ++i) {
            if (list[i]->id != expected[i]) {
                ok = false;
                break;
            }
        }
    }
    recordResult(ok, "Postorder traversal");
}

// 12. Level-order traversal: A -> B -> C -> D -> E
void test12_LevelOrderTraversal() {
    OrganizationTree tree = buildSampleFiveNodeTree();
    auto list = tree.getLevelOrderTraversal();

    std::vector<std::string> expected = {"A", "B", "C", "D", "E"};
    bool ok = list.size() == expected.size();
    if (ok) {
        for (size_t i = 0; i < expected.size(); ++i) {
            if (list[i]->id != expected[i]) {
                ok = false;
                break;
            }
        }
    }
    recordResult(ok, "Level-order traversal");
}

// 13. Successful employee transfer: move leaf E under C
void test13_SuccessfulEmployeeTransfer() {
    OrganizationTree tree = buildSampleFiveNodeTree();
    auto res = tree.transferEmployee("E", "C");

    Employee* e = tree.findById("E");
    Employee* b = tree.findById("B");
    Employee* c = tree.findById("C");

    bool ok = res.success &&
              e->parent == c &&
              b->childCount() == 1 &&
              b->children[0]->id == "D" &&
              c->childCount() == 1 &&
              c->children[0]->id == "E" &&
              tree.verifyInvariants();

    recordResult(ok, "Successful employee transfer");
}

// 14. Transfer preserving descendants: move B (with D & E) under C
void test14_TransferPreservingDescendants() {
    OrganizationTree tree = buildSampleFiveNodeTree();
    auto res = tree.transferEmployee("B", "C");

    Employee* b = tree.findById("B");
    Employee* c = tree.findById("C");
    Employee* d = tree.findById("D");
    Employee* e = tree.findById("E");

    bool ok = res.success &&
              b->parent == c &&
              b->childCount() == 2 &&
              d->parent == b &&
              e->parent == b &&
              tree.getTotalEmployees() == 5 &&
              tree.verifyInvariants();

    recordResult(ok, "Transfer preserving descendants");
}

// 15. Self-transfer rejection: move B under B
void test15_SelfTransferRejection() {
    OrganizationTree tree = buildSampleFiveNodeTree();
    auto res = tree.transferEmployee("B", "B");

    bool ok = !res.success &&
              tree.findById("B")->parent == tree.getRoot() &&
              tree.verifyInvariants();

    recordResult(ok, "Self-transfer rejection");
}

// 16. Descendant-transfer rejection: move B under its child D
void test16_DescendantTransferRejection() {
    OrganizationTree tree = buildSampleFiveNodeTree();
    auto res = tree.transferEmployee("B", "D");

    bool ok = !res.success &&
              tree.findById("B")->parent == tree.getRoot() &&
              tree.findById("D")->parent == tree.findById("B") &&
              tree.verifyInvariants();

    recordResult(ok, "Descendant-transfer rejection");
}

// 17. Root transfer rejection: move A under C
void test17_RootTransferRejection() {
    OrganizationTree tree = buildSampleFiveNodeTree();
    auto res = tree.transferEmployee("A", "C");

    bool ok = !res.success &&
              tree.getRoot()->id == "A" &&
              tree.getRoot()->parent == nullptr &&
              tree.verifyInvariants();

    recordResult(ok, "Root transfer rejection");
}

// 18. Leaf deletion: delete D
void test18_LeafDeletion() {
    OrganizationTree tree = buildSampleFiveNodeTree();
    auto res = tree.deleteEmployee("D");

    bool ok = res.success &&
              tree.findById("D") == nullptr &&
              tree.getTotalEmployees() == 4 &&
              tree.findById("B")->childCount() == 1 &&
              tree.findById("B")->children[0]->id == "E" &&
              tree.verifyInvariants();

    recordResult(ok, "Leaf deletion");
}

// 19. Manager deletion rejection: attempt to delete B when children D & E exist
void test19_ManagerDeletionRejection() {
    OrganizationTree tree = buildSampleFiveNodeTree();
    auto res = tree.deleteEmployee("B");

    bool ok = !res.success &&
              tree.findById("B") != nullptr &&
              tree.getTotalEmployees() == 5 &&
              tree.verifyInvariants();

    recordResult(ok, "Manager deletion rejection");
}

// 20. Root deletion rejection
void test20_RootDeletionRejection() {
    OrganizationTree tree = buildSampleFiveNodeTree();
    auto res = tree.deleteEmployee("A");

    bool ok = !res.success &&
              tree.getRoot() != nullptr &&
              tree.getTotalEmployees() == 5 &&
              tree.verifyInvariants();

    recordResult(ok, "Root deletion rejection");
}

// 21. Tree statistics
void test21_TreeStatistics() {
    OrganizationTree tree = buildSampleFiveNodeTree();
    // In buildSampleFiveNodeTree:
    // Nodes: A, B, C, D, E (Total = 5)
    // Managers: A (has B, C), B (has D, E) -> Count = 2
    // Leaves: C (0 children), D (0 children), E (0 children) -> Count = 3
    // Height: Path A -> B -> D (3 nodes) -> Height = 3
    // Depths: A=0, B=1, C=1, D=2, E=2
    TreeStatistics stats = tree.getStatistics();

    bool ok = stats.totalEmployees == 5 &&
              stats.managerCount == 2 &&
              stats.leafCount == 3 &&
              stats.height == 3 &&
              tree.getDepth("A") == 0 &&
              tree.getDepth("B") == 1 &&
              tree.getDepth("C") == 1 &&
              tree.getDepth("D") == 2 &&
              tree.getDepth("E") == 2 &&
              tree.getDepth("NON_EXISTENT") == -1;

    // Test height of empty tree = 0, root only = 1
    OrganizationTree emptyTree;
    bool emptyOk = emptyTree.getHeight() == 0;

    OrganizationTree rootOnlyTree;
    rootOnlyTree.createRoot(Employee("R", "Root", "CEO", "Exec", "r@org.com", "2020-01-01"));
    bool rootOnlyOk = rootOnlyTree.getHeight() == 1;

    recordResult(ok && emptyOk && rootOnlyOk, "Tree statistics");
}

// 22. Invalid manager rejection: insert under non-existent manager
void test22_InvalidManagerRejection() {
    OrganizationTree tree = buildSampleFiveNodeTree();
    auto res = tree.insertEmployee("GHOST-MANAGER-999", Employee("X", "Nobody", "Dev", "Eng", "x@org.com", "2022-01-01"));

    bool ok = !res.success &&
              tree.getTotalEmployees() == 5 &&
              tree.findById("X") == nullptr &&
              tree.verifyInvariants();

    recordResult(ok, "Invalid manager rejection");
}

// 23. Regression: Deletion with leading/trailing whitespace & hash index consistency
void test23_DeletionWithWhitespaceAndIndexConsistency() {
    OrganizationTree tree;
    tree.createRoot(Employee("E001", "Alice", "CEO", "Exec", "alice@org.com", "2020-01-01"));
    tree.insertEmployee("E001", Employee("E002", "Bob", "Dev", "Eng", "bob@org.com", "2020-02-01"));

    // Attempt deletion with padded whitespace
    auto res = tree.deleteEmployee("  E002  ");

    bool ok = res.success &&
              tree.findById("E002") == nullptr &&
              tree.findById("  E002  ") == nullptr &&
              tree.getTotalEmployees() == 1 &&
              tree.getRoot()->childCount() == 0 &&
              res.message.find("(E002)") != std::string::npos &&
              tree.verifyInvariants();

    recordResult(ok, "Deletion with whitespace & hash index consistency");
}

// 24. Regression: Statistics on empty, root-only, chain and branching trees
void test24_ComprehensiveStatisticsTopologies() {
    // 1. Empty tree
    OrganizationTree emptyTree;
    TreeStatistics sEmpty = emptyTree.getStatistics();
    bool emptyOk = (sEmpty.totalEmployees == 0 && sEmpty.managerCount == 0 &&
                    sEmpty.leafCount == 0 && sEmpty.height == 0);

    // 2. Root-only tree
    OrganizationTree rootTree;
    rootTree.createRoot(Employee("R", "Root CEO", "CEO", "Exec", "r@org.com", "2020-01-01"));
    TreeStatistics sRoot = rootTree.getStatistics();
    bool rootOk = (sRoot.totalEmployees == 1 && sRoot.managerCount == 0 &&
                   sRoot.leafCount == 1 && sRoot.height == 1);

    // 3. Chain tree (A -> B -> C)
    OrganizationTree chainTree;
    chainTree.createRoot(Employee("A", "Lead", "VP", "Eng", "a@org.com", "2020-01-01"));
    chainTree.insertEmployee("A", Employee("B", "Senior", "Lead", "Eng", "b@org.com", "2020-02-01"));
    chainTree.insertEmployee("B", Employee("C", "Junior", "Dev", "Eng", "c@org.com", "2020-03-01"));
    TreeStatistics sChain = chainTree.getStatistics();
    bool chainOk = (sChain.totalEmployees == 3 && sChain.managerCount == 2 &&
                    sChain.leafCount == 1 && sChain.height == 3 &&
                    chainTree.getDepth("A") == 0 && chainTree.getDepth("B") == 1 &&
                    chainTree.getDepth("C") == 2);

    // 4. Branching tree
    OrganizationTree branchTree = buildSampleFiveNodeTree();
    TreeStatistics sBranch = branchTree.getStatistics();
    bool branchOk = (sBranch.totalEmployees == 5 && sBranch.managerCount == 2 &&
                     sBranch.leafCount == 3 && sBranch.height == 3);

    recordResult(emptyOk && rootOk && chainOk && branchOk, "Statistics on empty, root-only, chain and branching trees");
}

// 25. Regression: Transfer success message formatting with whitespace
void test25_TransferMessageFormattingWithWhitespace() {
    OrganizationTree tree;
    tree.createRoot(Employee("E001", "Alice", "CEO", "Exec", "alice@org.com", "2020-01-01"));
    tree.insertEmployee("E001", Employee("E002", "Bob", "VP Eng", "Eng", "bob@org.com", "2020-02-01"));
    tree.insertEmployee("E001", Employee("E003", "Charlie", "VP Sales", "Sales", "charlie@org.com", "2020-03-01"));

    // Transfer with padded whitespace around IDs
    auto res = tree.transferEmployee("  E002  ", "  E003  ");

    bool ok = res.success &&
              res.message.find("(E002)") != std::string::npos &&
              res.message.find("(E003)") != std::string::npos &&
              res.message.find("  E002  ") == std::string::npos &&
              res.message.find("  E003  ") == std::string::npos &&
              tree.findById("E002")->parent == tree.findById("E003");

    // Also verify idempotent transfer to same parent message
    auto resSame = tree.transferEmployee("  E002  ", "  E003  ");
    bool sameOk = resSame.success && resSame.message == "Employee is already reporting to manager E003.";

    recordResult(ok && sameOk && tree.verifyInvariants(), "Transfer success message formatting with whitespace");
}

// 26. Regression: Invariant verification after all modifying operations
void test26_InvariantsAfterModifyingOperations() {
    OrganizationTree tree;
    bool allValid = true;

    // Operation 1: create root
    tree.createRoot(Employee("R", "Root", "CEO", "Exec", "r@org.com", "2020-01-01"));
    allValid = allValid && tree.verifyInvariants();

    // Operation 2: insert children
    tree.insertEmployee("R", Employee("M1", "Mgr 1", "Mgr", "Eng", "m1@org.com", "2020-02-01"));
    allValid = allValid && tree.verifyInvariants();

    tree.insertEmployee("R", Employee("M2", "Mgr 2", "Mgr", "Eng", "m2@org.com", "2020-02-01"));
    allValid = allValid && tree.verifyInvariants();

    tree.insertEmployee("M1", Employee("L1", "Leaf 1", "Dev", "Eng", "l1@org.com", "2020-03-01"));
    allValid = allValid && tree.verifyInvariants();

    // Operation 3: update employee
    tree.updateEmployee("L1", "Leaf 1 Updated", "Senior Dev", "Eng", "l1_new@org.com", "2020-03-01");
    allValid = allValid && tree.verifyInvariants();

    // Operation 4: transfer employee
    tree.transferEmployee("L1", "M2");
    allValid = allValid && tree.verifyInvariants();

    // Operation 5: delete leaf
    tree.deleteEmployee("L1");
    allValid = allValid && tree.verifyInvariants();

    // Operation 6: clear tree
    tree.clear();
    allValid = allValid && tree.verifyInvariants() && tree.isEmpty();

    recordResult(allValid, "Invariant verification after modifying operations");
}

// 27. Regression: Comprehensive traversals on empty, root-only, linear chain, multi-branch, and multi-level
void test27_ComprehensiveTraversalsTopologies() {
    bool allOk = true;

    // A. Empty tree
    OrganizationTree emptyTree;
    allOk = allOk && emptyTree.getPreorderTraversal().empty()
                  && emptyTree.getPostorderTraversal().empty()
                  && emptyTree.getLevelOrderTraversal().empty();

    // B. Root-only tree
    OrganizationTree rootTree;
    rootTree.createRoot(Employee("R", "Root", "CEO", "Exec", "r@org.com", "2020-01-01"));
    auto rPre = rootTree.getPreorderTraversal();
    auto rPost = rootTree.getPostorderTraversal();
    auto rLvl = rootTree.getLevelOrderTraversal();
    allOk = allOk && (rPre.size() == 1 && rPre[0]->id == "R")
                  && (rPost.size() == 1 && rPost[0]->id == "R")
                  && (rLvl.size() == 1 && rLvl[0]->id == "R");

    // C. Linear chain tree (A -> B -> C)
    OrganizationTree chainTree;
    chainTree.createRoot(Employee("A", "Lead", "VP", "Eng", "a@org.com", "2020-01-01"));
    chainTree.insertEmployee("A", Employee("B", "Senior", "Lead", "Eng", "b@org.com", "2020-02-01"));
    chainTree.insertEmployee("B", Employee("C", "Junior", "Dev", "Eng", "c@org.com", "2020-03-01"));

    auto cPre = extractIds(chainTree.getPreorderTraversal());
    auto cPost = extractIds(chainTree.getPostorderTraversal());
    auto cLvl = extractIds(chainTree.getLevelOrderTraversal());

    std::vector<std::string> expChainPre = {"A", "B", "C"};
    std::vector<std::string> expChainPost = {"C", "B", "A"};
    std::vector<std::string> expChainLvl = {"A", "B", "C"};

    allOk = allOk && (cPre == expChainPre) && (cPost == expChainPost) && (cLvl == expChainLvl);

    // D. Multi-branch tree (R -> C1, C2, C3)
    OrganizationTree branchTree;
    branchTree.createRoot(Employee("R", "Root", "CEO", "Exec", "r@org.com", "2020-01-01"));
    branchTree.insertEmployee("R", Employee("C1", "C1", "Dev", "Eng", "c1@org.com", "2020-02-01"));
    branchTree.insertEmployee("R", Employee("C2", "C2", "Dev", "Eng", "c2@org.com", "2020-02-01"));
    branchTree.insertEmployee("R", Employee("C3", "C3", "Dev", "Eng", "c3@org.com", "2020-02-01"));

    auto bPre = extractIds(branchTree.getPreorderTraversal());
    auto bPost = extractIds(branchTree.getPostorderTraversal());
    auto bLvl = extractIds(branchTree.getLevelOrderTraversal());

    std::vector<std::string> expBranchPre = {"R", "C1", "C2", "C3"};
    std::vector<std::string> expBranchPost = {"C1", "C2", "C3", "R"};
    std::vector<std::string> expBranchLvl = {"R", "C1", "C2", "C3"};

    allOk = allOk && (bPre == expBranchPre) && (bPost == expBranchPost) && (bLvl == expBranchLvl);

    // E. Multi-level hierarchy (R -> M1, M2; M1 -> L1, L2; M2 -> L3)
    OrganizationTree multiTree;
    multiTree.createRoot(Employee("R", "Root", "CEO", "Exec", "r@org.com", "2020-01-01"));
    multiTree.insertEmployee("R", Employee("M1", "Mgr 1", "Mgr", "Eng", "m1@org.com", "2020-02-01"));
    multiTree.insertEmployee("R", Employee("M2", "Mgr 2", "Mgr", "Eng", "m2@org.com", "2020-02-01"));
    multiTree.insertEmployee("M1", Employee("L1", "Leaf 1", "Dev", "Eng", "l1@org.com", "2020-03-01"));
    multiTree.insertEmployee("M1", Employee("L2", "Leaf 2", "Dev", "Eng", "l2@org.com", "2020-03-01"));
    multiTree.insertEmployee("M2", Employee("L3", "Leaf 3", "Dev", "Eng", "l3@org.com", "2020-03-01"));

    auto mPre = extractIds(multiTree.getPreorderTraversal());
    auto mPost = extractIds(multiTree.getPostorderTraversal());
    auto mLvl = extractIds(multiTree.getLevelOrderTraversal());

    std::vector<std::string> expMultiPre = {"R", "M1", "L1", "L2", "M2", "L3"};
    std::vector<std::string> expMultiPost = {"L1", "L2", "M1", "L3", "M2", "R"};
    std::vector<std::string> expMultiLvl = {"R", "M1", "M2", "L1", "L2", "L3"};

    allOk = allOk && (mPre == expMultiPre) && (mPost == expMultiPost) && (mLvl == expMultiLvl);

    recordResult(allOk, "Traversals across topologies (empty, root, chain, branch, multi-level)");
}

// 28. Manager deletion with DELETE_SUBTREE on multi-level tree
void test28_ManagerDeletionSubtree() {
    // Tree:
    // CEO (E001)
    // └── M1 (E002)
    //     ├── L1 (E003)
    //     │   └── G1 (E005)
    //     └── L2 (E004)
    OrganizationTree tree;
    tree.createRoot(Employee("E001", "CEO", "CEO", "Exec", "ceo@org.com", "2020-01-01"));
    tree.insertEmployee("E001", Employee("E002", "M1", "VP", "Eng", "m1@org.com", "2021-01-01"));
    tree.insertEmployee("E002", Employee("E003", "L1", "Lead", "Eng", "l1@org.com", "2022-01-01"));
    tree.insertEmployee("E002", Employee("E004", "L2", "Dev", "Eng", "l2@org.com", "2023-01-01"));
    tree.insertEmployee("E003", Employee("E005", "G1", "Intern", "Eng", "g1@org.com", "2024-01-01"));

    assert(tree.getTotalEmployees() == 5);

    // Delete M1 with DELETE_SUBTREE -> Should remove E002, E003, E004, E005 (leaving only E001)
    auto res = tree.deleteEmployee("E002", DeletionStrategy::DELETE_SUBTREE);

    bool ok = res.success &&
              tree.getTotalEmployees() == 1 &&
              tree.findById("E001") != nullptr &&
              tree.findById("E002") == nullptr &&
              tree.findById("E003") == nullptr &&
              tree.findById("E004") == nullptr &&
              tree.findById("E005") == nullptr &&
              tree.getRoot()->children.empty() &&
              tree.verifyInvariants();

    recordResult(ok, "Manager deletion with DELETE_SUBTREE cascade");
}

// 29. Manager deletion with PROMOTE_SENIOR
void test29_ManagerDeletionPromoteSenior() {
    // Structure from prompt example:
    // CEO
    // └── Manager A
    //     ├── Employee B (joined 2022-01-01)
    //     │   └── Employee E (joined 2024-01-01)
    //     ├── Employee C (joined 2024-01-01)
    //     └── Employee D (joined 2023-01-01)
    OrganizationTree tree;
    tree.createRoot(Employee("E001", "CEO", "CEO", "Exec", "ceo@org.com", "2020-01-01"));
    tree.insertEmployee("E001", Employee("E002", "Manager A", "Director", "Eng", "a@org.com", "2021-01-01"));
    tree.insertEmployee("E002", Employee("E003", "Employee B", "Senior Dev", "Eng", "b@org.com", "2022-01-01"));
    tree.insertEmployee("E002", Employee("E004", "Employee C", "Junior Dev", "Eng", "c@org.com", "2024-01-01"));
    tree.insertEmployee("E002", Employee("E005", "Employee D", "Mid Dev", "Eng", "d@org.com", "2023-01-01"));
    tree.insertEmployee("E003", Employee("E006", "Employee E", "Associate", "Eng", "e@org.com", "2024-01-01"));

    assert(tree.getTotalEmployees() == 6);

    // Delete Manager A with PROMOTE_SENIOR -> Earliest joined direct child is Employee B (2022)
    auto res = tree.deleteEmployee("E002", DeletionStrategy::PROMOTE_SENIOR);

    Employee* b = tree.findById("E003");
    Employee* c = tree.findById("E004");
    Employee* d = tree.findById("E005");
    Employee* e = tree.findById("E006");
    Employee* ceo = tree.findById("E001");

    bool ok = res.success &&
              tree.getTotalEmployees() == 5 &&
              tree.findById("E002") == nullptr && // Manager A deleted
              b != nullptr && b->parent == ceo &&  // B promoted under CEO
              e != nullptr && e->parent == b &&    // B preserved its child E
              c != nullptr && c->parent == b &&    // C now reports to B
              d != nullptr && d->parent == b &&    // D now reports to B
              tree.verifyInvariants();

    recordResult(ok, "Manager deletion with PROMOTE_SENIOR (succession & report re-parenting)");
}

// 30. Seniority tie-breaker: Equal joining dates & missing joining dates
void test30_SeniorityTieBreaker() {
    // Tree:
    // CEO
    // └── M
    //     ├── C1 (joined 2023-05-01, id: "E010")
    //     └── C2 (joined 2023-05-01, id: "E005") -> Smaller ID wins tie-breaker!
    OrganizationTree tree;
    tree.createRoot(Employee("E001", "CEO", "CEO", "Exec", "ceo@org.com", "2020-01-01"));
    tree.insertEmployee("E001", Employee("E002", "M", "Mgr", "Eng", "m@org.com", "2021-01-01"));
    tree.insertEmployee("E002", Employee("E010", "C1", "Dev", "Eng", "c1@org.com", "2023-05-01"));
    tree.insertEmployee("E002", Employee("E005", "C2", "Dev", "Eng", "c2@org.com", "2023-05-01"));

    // E005 should be promoted because 2023-05-01 == 2023-05-01 and "E005" < "E010"
    auto res = tree.deleteEmployee("E002", DeletionStrategy::PROMOTE_SENIOR);

    Employee* promoted = tree.findById("E005");
    Employee* other = tree.findById("E010");

    bool ok = res.success &&
              promoted != nullptr && promoted->parent == tree.getRoot() &&
              other != nullptr && other->parent == promoted &&
              tree.verifyInvariants();

    // Also test missing joining dates:
    OrganizationTree tree2;
    tree2.createRoot(Employee("E001", "CEO", "CEO", "Exec", "ceo@org.com", ""));
    tree2.insertEmployee("E001", Employee("E002", "M", "Mgr", "Eng", "m@org.com", ""));
    tree2.insertEmployee("E002", Employee("E020", "NoDate1", "Dev", "Eng", "n1@org.com", ""));
    tree2.insertEmployee("E002", Employee("E008", "NoDate2", "Dev", "Eng", "n2@org.com", ""));

    auto res2 = tree2.deleteEmployee("E002", DeletionStrategy::PROMOTE_SENIOR);
    Employee* p2 = tree2.findById("E008");
    bool ok2 = res2.success && p2 != nullptr && p2->parent == tree2.getRoot() && tree2.verifyInvariants();

    recordResult(ok && ok2, "Seniority tie-breaker (equal and missing joining dates)");
}

// 31. Root deletion rejection through all strategies
void test31_RootDeletionRejectionAllStrategies() {
    OrganizationTree tree;
    tree.createRoot(Employee("E001", "CEO", "CEO", "Exec", "ceo@org.com", "2020-01-01"));
    tree.insertEmployee("E001", Employee("E002", "VP", "VP", "Eng", "vp@org.com", "2021-01-01"));

    auto r1 = tree.deleteEmployee("E001", DeletionStrategy::LEAF_ONLY);
    auto r2 = tree.deleteEmployee("E001", DeletionStrategy::DELETE_SUBTREE);
    auto r3 = tree.deleteEmployee("E001", DeletionStrategy::PROMOTE_SENIOR);

    bool allRejected = (!r1.success && r1.message.find("root") != std::string::npos) &&
                       (!r2.success && r2.message.find("root") != std::string::npos) &&
                       (!r3.success && r3.message.find("root") != std::string::npos);

    bool intact = (tree.getTotalEmployees() == 2 && tree.getRoot() != nullptr && tree.getRoot()->id == "E001");

    recordResult(allRejected && intact && tree.verifyInvariants(), "Root deletion protection through all deletion strategies");
}

// 32. Iterative Preorder Traversal vs Recursive Preorder Equivalence
void test32_IterativePreorderEquivalence() {
    OrganizationTree tree = buildSampleFiveNodeTree();
    // Add more nodes for a deep multi-level tree
    tree.insertEmployee("D", Employee("F", "Frank", "Dev", "Eng", "f@org.com", "2022-01-01"));
    tree.insertEmployee("D", Employee("G", "Grace", "Dev", "Eng", "g@org.com", "2022-02-01"));
    tree.insertEmployee("E", Employee("H", "Henry", "Dev", "Eng", "h@org.com", "2022-03-01"));

    auto recOrder = extractIds(tree.getPreorderTraversal());
    auto iterOrder = extractIds(tree.getPreorderIterativeTraversal());

    bool ok = (recOrder.size() == 8) && (recOrder == iterOrder);
    recordResult(ok, "Iterative Preorder vs Recursive Preorder exact equivalence");
}

// 33. Two-Stack Iterative Postorder vs Recursive Postorder Equivalence
void test33_IterativePostorderEquivalence() {
    OrganizationTree tree = buildSampleFiveNodeTree();
    tree.insertEmployee("D", Employee("F", "Frank", "Dev", "Eng", "f@org.com", "2022-01-01"));
    tree.insertEmployee("D", Employee("G", "Grace", "Dev", "Eng", "g@org.com", "2022-02-01"));
    tree.insertEmployee("E", Employee("H", "Henry", "Dev", "Eng", "h@org.com", "2022-03-01"));

    auto recOrder = extractIds(tree.getPostorderTraversal());
    auto iterOrder = extractIds(tree.getPostorderIterativeTraversal());

    bool ok = (recOrder.size() == 8) && (recOrder == iterOrder);
    recordResult(ok, "Two-Stack Iterative Postorder vs Recursive Postorder exact equivalence");
}

// 34. Preorder vs Postorder Traversal Distinction across multi-child hierarchy
void test34_PreorderPostorderDistinction() {
    OrganizationTree tree;
    tree.createRoot(Employee("A", "Alice", "CEO", "Exec", "a@org.com", "2020-01-01"));
    tree.insertEmployee("A", Employee("B", "Bob", "VP", "Eng", "b@org.com", "2020-02-01"));
    tree.insertEmployee("A", Employee("C", "Charlie", "VP", "Sales", "c@org.com", "2020-03-01"));
    tree.insertEmployee("B", Employee("D", "David", "Lead", "Eng", "d@org.com", "2020-04-01"));
    tree.insertEmployee("B", Employee("E", "Eve", "Lead", "Eng", "e@org.com", "2020-05-01"));
    tree.insertEmployee("C", Employee("F", "Frank", "Lead", "Sales", "f@org.com", "2020-06-01"));

    auto preOrder = extractIds(tree.getPreorderTraversal());
    auto postOrder = extractIds(tree.getPostorderTraversal());
    auto levelOrder = extractIds(tree.getLevelOrderTraversal());

    std::vector<std::string> expectedPre = {"A", "B", "D", "E", "C", "F"};
    std::vector<std::string> expectedPost = {"D", "E", "B", "F", "C", "A"};
    std::vector<std::string> expectedLevel = {"A", "B", "C", "D", "E", "F"};

    bool preOk = (preOrder == expectedPre);
    bool postOk = (postOrder == expectedPost);
    bool levelOk = (levelOrder == expectedLevel);
    bool distinct = (preOrder != postOrder) && (preOrder != levelOrder);

    // In preorder: Root is index 0. In postorder: Root is last index.
    bool rootProperties = (preOrder.front() == "A") && (postOrder.back() == "A");

    recordResult(preOk && postOk && levelOk && distinct && rootProperties,
                 "Preorder vs Postorder vs Level-order distinct authentic orders");
}

// 35. Auto Successor Deletion preserving deep descendant hierarchy and index integrity
void test35_AutoSuccessorDeepHierarchy() {
    OrganizationTree tree;
    tree.createRoot(Employee("E001", "CEO", "CEO", "Exec", "ceo@org.com", "2020-01-01"));
    tree.insertEmployee("E001", Employee("E002", "Mgr", "Manager", "Eng", "m@org.com", "2020-06-01"));
    tree.insertEmployee("E002", Employee("E003", "Successor", "Lead", "Eng", "s@org.com", "2021-01-01"));
    tree.insertEmployee("E002", Employee("E004", "Sibling1", "Dev", "Eng", "s1@org.com", "2022-01-01"));
    tree.insertEmployee("E002", Employee("E007", "Sibling2", "Dev", "Eng", "s2@org.com", "2023-01-01"));
    tree.insertEmployee("E003", Employee("E005", "Subordinate", "Junior", "Eng", "sub@org.com", "2022-06-01"));
    tree.insertEmployee("E005", Employee("E006", "Intern", "Intern", "Eng", "int@org.com", "2023-06-01"));

    assert(tree.getTotalEmployees() == 7);

    // Delete Mgr with Auto Successor Assignment (PROMOTE_SENIOR)
    auto res = tree.deleteEmployee("E002", DeletionStrategy::PROMOTE_SENIOR);

    bool okDelete = res.success;
    bool mgrGone = (tree.findById("E002") == nullptr);
    Employee* succ = tree.findById("E003");
    Employee* sib1 = tree.findById("E004");
    Employee* sib2 = tree.findById("E007");
    Employee* sub = tree.findById("E005");
    Employee* intern = tree.findById("E006");

    bool succPromoted = (succ != nullptr && succ->parent == tree.getRoot());
    bool siblingsReassigned = (sib1 != nullptr && sib1->parent == succ) &&
                              (sib2 != nullptr && sib2->parent == succ);
    bool deepSubtreePreserved = (sub != nullptr && sub->parent == succ) &&
                                (intern != nullptr && intern->parent == sub);
    bool totalCountOk = (tree.getTotalEmployees() == 6);
    bool invariantsOk = tree.verifyInvariants();

    recordResult(okDelete && mgrGone && succPromoted && siblingsReassigned &&
                 deepSubtreePreserved && totalCountOk && invariantsOk,
                 "Auto Successor Deletion preserving deep descendant hierarchy and index integrity");
}

int main() {
    std::cout << "=====================================================\n";
    std::cout << " OrgTree C++ Rooted General Tree Unit Test Suite\n";
    std::cout << " Testing Invariants, Operations, and Traversal Orders\n";
    std::cout << "=====================================================\n\n";

    test1_CreateOrganization();
    test2_CreateEmptyOrganization();
    test3_InsertMultipleUnderOneManager();
    test4_AutoIdGeneration();
    test5_CustomIdInsertion();
    test6_DuplicateIdRejection();
    test7_SearchById();
    test8_CaseInsensitiveNameSearch();
    test9_UpdateEmployeeDetails();
    test10_PreorderTraversal();
    test11_PostorderTraversal();
    test12_LevelOrderTraversal();
    test13_SuccessfulEmployeeTransfer();
    test14_TransferPreservingDescendants();
    test15_SelfTransferRejection();
    test16_DescendantTransferRejection();
    test17_RootTransferRejection();
    test18_LeafDeletion();
    test19_ManagerDeletionRejection();
    test20_RootDeletionRejection();
    test21_TreeStatistics();
    test22_InvalidManagerRejection();
    test23_DeletionWithWhitespaceAndIndexConsistency();
    test24_ComprehensiveStatisticsTopologies();
    test25_TransferMessageFormattingWithWhitespace();
    test26_InvariantsAfterModifyingOperations();
    test27_ComprehensiveTraversalsTopologies();
    test28_ManagerDeletionSubtree();
    test29_ManagerDeletionPromoteSenior();
    test30_SeniorityTieBreaker();
    test31_RootDeletionRejectionAllStrategies();
    test32_IterativePreorderEquivalence();
    test33_IterativePostorderEquivalence();
    test34_PreorderPostorderDistinction();
    test35_AutoSuccessorDeepHierarchy();

    std::cout << "\n=====================================================\n";
    std::cout << " Test Summary: " << passedTests << " / " << totalTests << " Passed";
    if (failedTests > 0) {
        std::cout << " (" << failedTests << " FAILED)\n";
        std::cout << "=====================================================\n";
        return 1;
    } else {
        std::cout << " (ALL TESTS PASSED!)\n";
        std::cout << "=====================================================\n";
        return 0;
    }
}
