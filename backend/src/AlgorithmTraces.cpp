#include "../include/AlgorithmTraces.h"
#include <algorithm>
#include <cctype>
#include <queue>
#include <stack>

namespace {
    std::string toLower(const std::string& str) {
        std::string result = str;
        std::transform(result.begin(), result.end(), result.begin(),
                       [](unsigned char c) { return std::tolower(c); });
        return result;
    }

    std::string trim(const std::string& str) {
        size_t first = str.find_first_not_of(" \t\n\r");
        if (first == std::string::npos) return "";
        size_t last = str.find_last_not_of(" \t\n\r");
        return str.substr(first, (last - first + 1));
    }

    std::vector<std::string> extractQueueIds(std::queue<const Employee*> q) {
        std::vector<std::string> ids;
        while (!q.empty()) {
            ids.push_back(q.front()->id);
            q.pop();
        }
        return ids;
    }
}

JsonValue TraceEvent::toJson() const {
    auto j = JsonValue::object();
    j["stepIndex"] = static_cast<int>(stepIndex);
    j["action"] = action;
    j["currentNodeId"] = currentNodeId;
    j["currentNodeName"] = currentNodeName;
    j["currentNodeDesignation"] = currentNodeDesignation;
    j["message"] = message;
    j["depth"] = depth;
    j["pseudocodeLine"] = pseudocodeLine;

    auto visitedArr = JsonValue::array();
    for (const auto& id : visitedIds) visitedArr.push_back(id);
    j["visitedIds"] = visitedArr;

    auto queueArr = JsonValue::array();
    for (const auto& id : queueState) queueArr.push_back(id);
    j["queueState"] = queueArr;

    auto stackArr = JsonValue::array();
    for (const auto& id : stackState) stackArr.push_back(id);
    j["stackState"] = stackArr;

    auto stack2Arr = JsonValue::array();
    for (const auto& id : stack2State) stack2Arr.push_back(id);
    j["stack2State"] = stack2Arr;

    return j;
}

JsonValue AlgorithmTraceResult::toJson() const {
    auto j = JsonValue::object();
    j["algorithm"] = algorithm;
    j["status"] = status;
    j["query"] = query;
    j["totalSteps"] = static_cast<int>(totalSteps);

    auto orderArr = JsonValue::array();
    for (const auto& id : finalOrder) orderArr.push_back(id);
    j["finalOrder"] = orderArr;

    auto eventsArr = JsonValue::array();
    for (const auto& ev : events) eventsArr.push_back(ev.toJson());
    j["events"] = eventsArr;

    return j;
}

// ============================================================================
// 1. RECURSIVE PREORDER TRAVERSAL
// ============================================================================

void AlgorithmTraceGenerator::preorderTraceHelper(const Employee* node,
                                                  const OrganizationTree& tree,
                                                  std::vector<std::string>& callStack,
                                                  std::vector<std::string>& visited,
                                                  AlgorithmTraceResult& trace) {
    if (node == nullptr) return;

    // 1. CALL / PUSH activation frame onto call stack
    callStack.push_back(node->id);
    TraceEvent pushEv;
    pushEv.stepIndex = ++trace.totalSteps;
    pushEv.action = "CALL";
    pushEv.currentNodeId = node->id;
    pushEv.currentNodeName = node->name;
    pushEv.currentNodeDesignation = node->designation;
    pushEv.depth = tree.getDepth(node->id);
    pushEv.pseudocodeLine = 1;
    pushEv.message = "call preorder(" + node->name + " [" + node->id + "]): Program pushes activation frame onto the call stack.";
    pushEv.visitedIds = visited;
    pushEv.stackState = callStack;
    trace.events.push_back(pushEv);

    // 2. VISIT event (Root before children)
    visited.push_back(node->id);
    trace.finalOrder.push_back(node->id);

    TraceEvent visitEv;
    visitEv.stepIndex = ++trace.totalSteps;
    visitEv.action = "VISIT";
    visitEv.currentNodeId = node->id;
    visitEv.currentNodeName = node->name;
    visitEv.currentNodeDesignation = node->designation;
    visitEv.depth = tree.getDepth(node->id);
    visitEv.pseudocodeLine = 2;
    visitEv.message = "visit(" + node->name + " [" + node->id + "]): Preorder visits node BEFORE recursing on child subtrees.";
    visitEv.visitedIds = visited;
    visitEv.stackState = callStack;
    trace.events.push_back(visitEv);

    // 3. Recurse on children left-to-right
    for (const auto& child : node->children) {
        preorderTraceHelper(child.get(), tree, callStack, visited, trace);
    }

    // 4. RETURN / POP activation frame
    TraceEvent retEv;
    retEv.stepIndex = ++trace.totalSteps;
    retEv.action = "RETURN";
    retEv.currentNodeId = node->id;
    retEv.currentNodeName = node->name;
    retEv.currentNodeDesignation = node->designation;
    retEv.depth = tree.getDepth(node->id);
    retEv.pseudocodeLine = 4;
    retEv.message = "return from preorder(" + node->name + " [" + node->id + "]): Child subtrees complete; activation frame popped from call stack.";
    callStack.pop_back();
    retEv.visitedIds = visited;
    retEv.stackState = callStack;
    trace.events.push_back(retEv);
}

AlgorithmTraceResult AlgorithmTraceGenerator::generatePreorderRecursiveTrace(const OrganizationTree& tree) {
    AlgorithmTraceResult trace;
    trace.algorithm = "PREORDER_RECURSIVE";

    if (tree.isEmpty()) {
        trace.status = "EMPTY_TREE";
        TraceEvent ev;
        ev.stepIndex = 1;
        ev.action = "COMPLETE";
        ev.pseudocodeLine = 0;
        ev.message = "Tree is empty. Preorder traversal terminated.";
        trace.events.push_back(ev);
        trace.totalSteps = 1;
        return trace;
    }

    std::vector<std::string> callStack;
    std::vector<std::string> visited;
    preorderTraceHelper(tree.getRoot(), tree, callStack, visited, trace);

    trace.status = "SUCCESS";
    TraceEvent compEv;
    compEv.stepIndex = ++trace.totalSteps;
    compEv.action = "COMPLETE";
    compEv.pseudocodeLine = 5;
    compEv.currentNodeId = tree.getRoot()->id;
    compEv.message = "Recursive preorder traversal complete. Visited " + std::to_string(visited.size()) + " nodes. Auxiliary space O(H).";
    compEv.visitedIds = visited;
    trace.events.push_back(compEv);

    return trace;
}

// ============================================================================
// 2. ITERATIVE PREORDER TRAVERSAL (EXPLICIT STACK)
// ============================================================================

AlgorithmTraceResult AlgorithmTraceGenerator::generatePreorderIterativeTrace(const OrganizationTree& tree) {
    AlgorithmTraceResult trace;
    trace.algorithm = "PREORDER_ITERATIVE";

    if (tree.isEmpty()) {
        trace.status = "EMPTY_TREE";
        TraceEvent ev;
        ev.stepIndex = 1;
        ev.action = "COMPLETE";
        ev.pseudocodeLine = 0;
        ev.message = "Tree is empty. Preorder traversal terminated.";
        trace.events.push_back(ev);
        trace.totalSteps = 1;
        return trace;
    }

    std::vector<const Employee*> explicitStack;
    std::vector<std::string> stackIds;
    std::vector<std::string> visited;

    const Employee* root = tree.getRoot();
    explicitStack.push_back(root);
    stackIds.push_back(root->id);

    // Initial push of root
    TraceEvent initPush;
    initPush.stepIndex = ++trace.totalSteps;
    initPush.action = "PUSH_STACK";
    initPush.currentNodeId = root->id;
    initPush.currentNodeName = root->name;
    initPush.currentNodeDesignation = root->designation;
    initPush.depth = 0;
    initPush.pseudocodeLine = 1;
    initPush.message = "stack.push(" + root->name + " [" + root->id + "]): Push root node onto explicit LIFO stack.";
    initPush.visitedIds = visited;
    initPush.stackState = stackIds;
    trace.events.push_back(initPush);

    while (!explicitStack.empty()) {
        const Employee* curr = explicitStack.back();
        explicitStack.pop_back();
        stackIds.pop_back();

        // POP Event
        TraceEvent popEv;
        popEv.stepIndex = ++trace.totalSteps;
        popEv.action = "POP_STACK";
        popEv.currentNodeId = curr->id;
        popEv.currentNodeName = curr->name;
        popEv.currentNodeDesignation = curr->designation;
        popEv.depth = tree.getDepth(curr->id);
        popEv.pseudocodeLine = 2;
        popEv.message = "curr = stack.pop(): Popped " + curr->name + " (" + curr->id + ") from top of LIFO stack.";
        popEv.visitedIds = visited;
        popEv.stackState = stackIds;
        trace.events.push_back(popEv);

        // VISIT Event
        visited.push_back(curr->id);
        trace.finalOrder.push_back(curr->id);

        TraceEvent visitEv;
        visitEv.stepIndex = ++trace.totalSteps;
        visitEv.action = "VISIT";
        visitEv.currentNodeId = curr->id;
        visitEv.currentNodeName = curr->name;
        visitEv.currentNodeDesignation = curr->designation;
        visitEv.depth = tree.getDepth(curr->id);
        visitEv.pseudocodeLine = 3;
        visitEv.message = "visit(" + curr->name + " [" + curr->id + "]): Processed node in preorder sequence.";
        visitEv.visitedIds = visited;
        visitEv.stackState = stackIds;
        trace.events.push_back(visitEv);

        // PUSH children in REVERSE order (right-to-left) so leftmost is popped first!
        for (auto it = curr->children.rbegin(); it != curr->children.rend(); ++it) {
            const Employee* child = it->get();
            explicitStack.push_back(child);
            stackIds.push_back(child->id);

            TraceEvent pushChildEv;
            pushChildEv.stepIndex = ++trace.totalSteps;
            pushChildEv.action = "PUSH_STACK";
            pushChildEv.currentNodeId = child->id;
            pushChildEv.currentNodeName = child->name;
            pushChildEv.currentNodeDesignation = child->designation;
            pushChildEv.depth = tree.getDepth(child->id);
            pushChildEv.pseudocodeLine = 4;
            pushChildEv.message = "stack.push(" + child->name + " [" + child->id + "]): Pushed child in reverse order so leftmost child is on TOP of LIFO stack.";
            pushChildEv.visitedIds = visited;
            pushChildEv.stackState = stackIds;
            trace.events.push_back(pushChildEv);
        }
    }

    trace.status = "SUCCESS";
    TraceEvent compEv;
    compEv.stepIndex = ++trace.totalSteps;
    compEv.action = "COMPLETE";
    compEv.pseudocodeLine = 5;
    compEv.currentNodeId = root->id;
    compEv.message = "Iterative preorder traversal complete. Visited " + std::to_string(visited.size()) + " nodes. Explicit stack is empty.";
    compEv.visitedIds = visited;
    trace.events.push_back(compEv);

    return trace;
}

// ============================================================================
// 3. RECURSIVE POSTORDER TRAVERSAL
// ============================================================================

void AlgorithmTraceGenerator::postorderTraceHelper(const Employee* node,
                                                   const OrganizationTree& tree,
                                                   std::vector<std::string>& callStack,
                                                   std::vector<std::string>& visited,
                                                   AlgorithmTraceResult& trace) {
    if (node == nullptr) return;

    // 1. CALL / PUSH activation frame
    callStack.push_back(node->id);
    TraceEvent pushEv;
    pushEv.stepIndex = ++trace.totalSteps;
    pushEv.action = "CALL";
    pushEv.currentNodeId = node->id;
    pushEv.currentNodeName = node->name;
    pushEv.currentNodeDesignation = node->designation;
    pushEv.depth = tree.getDepth(node->id);
    pushEv.pseudocodeLine = 1;
    pushEv.message = "call postorder(" + node->name + " [" + node->id + "]): Pushed activation frame; traversing all child subtrees before visiting node.";
    pushEv.visitedIds = visited;
    pushEv.stackState = callStack;
    trace.events.push_back(pushEv);

    // 2. Recurse on all children first
    for (const auto& child : node->children) {
        postorderTraceHelper(child.get(), tree, callStack, visited, trace);
    }

    // 3. VISIT event (after all descendants processed)
    visited.push_back(node->id);
    trace.finalOrder.push_back(node->id);

    TraceEvent visitEv;
    visitEv.stepIndex = ++trace.totalSteps;
    visitEv.action = "VISIT";
    visitEv.currentNodeId = node->id;
    visitEv.currentNodeName = node->name;
    visitEv.currentNodeDesignation = node->designation;
    visitEv.depth = tree.getDepth(node->id);
    visitEv.pseudocodeLine = 3;
    visitEv.message = "visit(" + node->name + " [" + node->id + "]): Postorder visits node AFTER all subordinate subtrees return.";
    visitEv.visitedIds = visited;
    visitEv.stackState = callStack;
    trace.events.push_back(visitEv);

    // 4. RETURN / POP activation frame
    TraceEvent retEv;
    retEv.stepIndex = ++trace.totalSteps;
    retEv.action = "RETURN";
    retEv.currentNodeId = node->id;
    retEv.currentNodeName = node->name;
    retEv.currentNodeDesignation = node->designation;
    retEv.depth = tree.getDepth(node->id);
    retEv.pseudocodeLine = 4;
    retEv.message = "return from postorder(" + node->name + " [" + node->id + "]): Activation frame popped from call stack.";
    callStack.pop_back();
    retEv.visitedIds = visited;
    retEv.stackState = callStack;
    trace.events.push_back(retEv);
}

AlgorithmTraceResult AlgorithmTraceGenerator::generatePostorderRecursiveTrace(const OrganizationTree& tree) {
    AlgorithmTraceResult trace;
    trace.algorithm = "POSTORDER_RECURSIVE";

    if (tree.isEmpty()) {
        trace.status = "EMPTY_TREE";
        TraceEvent ev;
        ev.stepIndex = 1;
        ev.action = "COMPLETE";
        ev.pseudocodeLine = 0;
        ev.message = "Tree is empty. Postorder traversal terminated.";
        trace.events.push_back(ev);
        trace.totalSteps = 1;
        return trace;
    }

    std::vector<std::string> callStack;
    std::vector<std::string> visited;
    postorderTraceHelper(tree.getRoot(), tree, callStack, visited, trace);

    trace.status = "SUCCESS";
    TraceEvent compEv;
    compEv.stepIndex = ++trace.totalSteps;
    compEv.action = "COMPLETE";
    compEv.pseudocodeLine = 5;
    compEv.currentNodeId = tree.getRoot()->id;
    compEv.message = "Recursive postorder traversal complete. Visited " + std::to_string(visited.size()) + " nodes. Auxiliary space O(H).";
    compEv.visitedIds = visited;
    trace.events.push_back(compEv);

    return trace;
}

// ============================================================================
// 4. ITERATIVE POSTORDER TRAVERSAL (TWO STACKS)
// ============================================================================

AlgorithmTraceResult AlgorithmTraceGenerator::generatePostorderIterativeTrace(const OrganizationTree& tree) {
    AlgorithmTraceResult trace;
    trace.algorithm = "POSTORDER_ITERATIVE";

    if (tree.isEmpty()) {
        trace.status = "EMPTY_TREE";
        TraceEvent ev;
        ev.stepIndex = 1;
        ev.action = "COMPLETE";
        ev.pseudocodeLine = 0;
        ev.message = "Tree is empty. Postorder traversal terminated.";
        trace.events.push_back(ev);
        trace.totalSteps = 1;
        return trace;
    }

    std::vector<const Employee*> s1;
    std::vector<const Employee*> s2;
    std::vector<std::string> s1Ids;
    std::vector<std::string> s2Ids;
    std::vector<std::string> visited;

    const Employee* root = tree.getRoot();
    s1.push_back(root);
    s1Ids.push_back(root->id);

    // Initial push to Stack 1
    TraceEvent initS1;
    initS1.stepIndex = ++trace.totalSteps;
    initS1.action = "PUSH_STACK";
    initS1.currentNodeId = root->id;
    initS1.currentNodeName = root->name;
    initS1.currentNodeDesignation = root->designation;
    initS1.depth = 0;
    initS1.pseudocodeLine = 1;
    initS1.message = "stack1.push(" + root->name + " [" + root->id + "]): Phase 1 begins — Push root onto Stack 1.";
    initS1.visitedIds = visited;
    initS1.stackState = s1Ids;
    initS1.stack2State = s2Ids;
    trace.events.push_back(initS1);

    // Phase 1: Process Stack 1 -> push to Stack 2 and push children to Stack 1
    while (!s1.empty()) {
        const Employee* curr = s1.back();
        s1.pop_back();
        s1Ids.pop_back();

        s2.push_back(curr);
        s2Ids.push_back(curr->id);

        TraceEvent s1ToS2;
        s1ToS2.stepIndex = ++trace.totalSteps;
        s1ToS2.action = "TRANSFER_STACK";
        s1ToS2.currentNodeId = curr->id;
        s1ToS2.currentNodeName = curr->name;
        s1ToS2.currentNodeDesignation = curr->designation;
        s1ToS2.depth = tree.getDepth(curr->id);
        s1ToS2.pseudocodeLine = 3;
        s1ToS2.message = "curr = stack1.pop(); stack2.push(curr): Moved " + curr->name + " (" + curr->id + ") from Stack 1 to Stack 2.";
        s1ToS2.visitedIds = visited;
        s1ToS2.stackState = s1Ids;
        s1ToS2.stack2State = s2Ids;
        trace.events.push_back(s1ToS2);

        // Push children from left to right onto Stack 1
        for (const auto& child : curr->children) {
            s1.push_back(child.get());
            s1Ids.push_back(child->id);

            TraceEvent pushChildS1;
            pushChildS1.stepIndex = ++trace.totalSteps;
            pushChildS1.action = "PUSH_STACK";
            pushChildS1.currentNodeId = child->id;
            pushChildS1.currentNodeName = child->name;
            pushChildS1.currentNodeDesignation = child->designation;
            pushChildS1.depth = tree.getDepth(child->id);
            pushChildS1.pseudocodeLine = 4;
            pushChildS1.message = "stack1.push(" + child->name + " [" + child->id + "]): Pushed direct child onto Stack 1.";
            pushChildS1.visitedIds = visited;
            pushChildS1.stackState = s1Ids;
            pushChildS1.stack2State = s2Ids;
            trace.events.push_back(pushChildS1);
        }
    }

    // Phase 2: Pop Stack 2 to visit nodes in true postorder sequence
    TraceEvent phase2Ev;
    phase2Ev.stepIndex = ++trace.totalSteps;
    phase2Ev.action = "PHASE_TRANSITION";
    phase2Ev.currentNodeId = root->id;
    phase2Ev.currentNodeName = root->name;
    phase2Ev.currentNodeDesignation = root->designation;
    phase2Ev.depth = 0;
    phase2Ev.pseudocodeLine = 5;
    phase2Ev.message = "Phase 1 complete (Stack 1 is empty). Phase 2 begins: Pop Stack 2 to visit nodes in postorder.";
    phase2Ev.visitedIds = visited;
    phase2Ev.stackState = s1Ids;
    phase2Ev.stack2State = s2Ids;
    trace.events.push_back(phase2Ev);

    while (!s2.empty()) {
        const Employee* node = s2.back();
        s2.pop_back();
        s2Ids.pop_back();

        visited.push_back(node->id);
        trace.finalOrder.push_back(node->id);

        TraceEvent visitS2;
        visitS2.stepIndex = ++trace.totalSteps;
        visitS2.action = "VISIT";
        visitS2.currentNodeId = node->id;
        visitS2.currentNodeName = node->name;
        visitS2.currentNodeDesignation = node->designation;
        visitS2.depth = tree.getDepth(node->id);
        visitS2.pseudocodeLine = 6;
        visitS2.message = "visit(stack2.pop()): Visiting " + node->name + " (" + node->id + ") [Postorder: Children completed before parent].";
        visitS2.visitedIds = visited;
        visitS2.stackState = s1Ids;
        visitS2.stack2State = s2Ids;
        trace.events.push_back(visitS2);
    }

    trace.status = "SUCCESS";
    TraceEvent compEv;
    compEv.stepIndex = ++trace.totalSteps;
    compEv.action = "COMPLETE";
    compEv.pseudocodeLine = 7;
    compEv.currentNodeId = root->id;
    compEv.message = "Two-Stack iterative postorder complete. Visited " + std::to_string(visited.size()) + " nodes. Both stacks are empty.";
    compEv.visitedIds = visited;
    trace.events.push_back(compEv);

    return trace;
}

// ============================================================================
// 5. LEVEL-ORDER TRAVERSAL (FIFO QUEUE)
// ============================================================================

AlgorithmTraceResult AlgorithmTraceGenerator::generateLevelOrderTrace(const OrganizationTree& tree) {
    AlgorithmTraceResult trace;
    trace.algorithm = "LEVEL_ORDER";

    if (tree.isEmpty()) {
        trace.status = "EMPTY_TREE";
        TraceEvent ev;
        ev.stepIndex = 1;
        ev.action = "COMPLETE";
        ev.pseudocodeLine = 0;
        ev.message = "Tree is empty. Level-order traversal terminated.";
        trace.events.push_back(ev);
        trace.totalSteps = 1;
        return trace;
    }

    std::queue<const Employee*> q;
    std::vector<std::string> visited;

    const Employee* root = tree.getRoot();
    q.push(root);

    // Initial ENQUEUE Root
    TraceEvent initEnq;
    initEnq.stepIndex = ++trace.totalSteps;
    initEnq.action = "ENQUEUE";
    initEnq.currentNodeId = root->id;
    initEnq.currentNodeName = root->name;
    initEnq.currentNodeDesignation = root->designation;
    initEnq.depth = 0;
    initEnq.pseudocodeLine = 1;
    initEnq.queueState = extractQueueIds(q);
    initEnq.visitedIds = visited;
    initEnq.message = "queue.push(" + root->name + " [" + root->id + "]): Enqueued root node into FIFO queue at REAR.";
    trace.events.push_back(initEnq);

    while (!q.empty()) {
        const Employee* curr = q.front();

        // 1. DEQUEUE Event
        q.pop();
        TraceEvent deqEv;
        deqEv.stepIndex = ++trace.totalSteps;
        deqEv.action = "DEQUEUE";
        deqEv.currentNodeId = curr->id;
        deqEv.currentNodeName = curr->name;
        deqEv.currentNodeDesignation = curr->designation;
        deqEv.depth = tree.getDepth(curr->id);
        deqEv.pseudocodeLine = 2;
        deqEv.queueState = extractQueueIds(q);
        deqEv.visitedIds = visited;
        deqEv.message = "curr = queue.pop(): Dequeued " + curr->name + " (" + curr->id + ") from FRONT of FIFO queue.";
        trace.events.push_back(deqEv);

        // 2. VISIT Event
        visited.push_back(curr->id);
        trace.finalOrder.push_back(curr->id);

        TraceEvent visitEv;
        visitEv.stepIndex = ++trace.totalSteps;
        visitEv.action = "VISIT";
        visitEv.currentNodeId = curr->id;
        visitEv.currentNodeName = curr->name;
        visitEv.currentNodeDesignation = curr->designation;
        visitEv.depth = tree.getDepth(curr->id);
        visitEv.pseudocodeLine = 3;
        visitEv.queueState = extractQueueIds(q);
        visitEv.visitedIds = visited;
        visitEv.message = "visit(" + curr->name + " [" + curr->id + "]): Processing node at depth " + std::to_string(visitEv.depth) + ".";
        trace.events.push_back(visitEv);

        // 3. ENQUEUE Children from left to right
        for (const auto& child : curr->children) {
            q.push(child.get());
            TraceEvent enqChild;
            enqChild.stepIndex = ++trace.totalSteps;
            enqChild.action = "ENQUEUE";
            enqChild.currentNodeId = child->id;
            enqChild.currentNodeName = child->name;
            enqChild.currentNodeDesignation = child->designation;
            enqChild.depth = tree.getDepth(child->id);
            enqChild.pseudocodeLine = 4;
            enqChild.queueState = extractQueueIds(q);
            enqChild.visitedIds = visited;
            enqChild.message = "queue.push(" + child->name + " [" + child->id + "]): Enqueued child at REAR of FIFO queue.";
            trace.events.push_back(enqChild);
        }
    }

    trace.status = "SUCCESS";
    TraceEvent compEv;
    compEv.stepIndex = ++trace.totalSteps;
    compEv.action = "COMPLETE";
    compEv.pseudocodeLine = 5;
    compEv.message = "FIFO queue is empty. Level-order BFS traversal complete (" + std::to_string(visited.size()) + " nodes). Space O(W).";
    compEv.visitedIds = visited;
    trace.events.push_back(compEv);

    return trace;
}

// ============================================================================
// 6. DFS EMPLOYEE SEARCH TRAVERSAL
// ============================================================================

namespace {
    bool dfsSearchHelper(const Employee* node,
                         const OrganizationTree& tree,
                         const std::string& cleanQuery,
                         const std::string& lowerQuery,
                         std::vector<std::string>& callStack,
                         std::vector<std::string>& visited,
                         AlgorithmTraceResult& trace) {
        if (node == nullptr) return false;

        callStack.push_back(node->id);
        visited.push_back(node->id);
        trace.finalOrder.push_back(node->id);

        // EXAMINE step
        TraceEvent examEv;
        examEv.stepIndex = ++trace.totalSteps;
        examEv.action = "EXAMINE";
        examEv.currentNodeId = node->id;
        examEv.currentNodeName = node->name;
        examEv.currentNodeDesignation = node->designation;
        examEv.depth = tree.getDepth(node->id);
        examEv.pseudocodeLine = 2;
        examEv.visitedIds = visited;
        examEv.stackState = callStack;
        examEv.message = "DFS Search: Examining employee " + node->name + " (ID: " + node->id + ") against query '" + cleanQuery + "'.";
        trace.events.push_back(examEv);

        // Check if ID or Name matches
        bool isIdMatch = (node->id == cleanQuery);
        bool isNameMatch = (toLower(node->name) == lowerQuery || toLower(node->name).find(lowerQuery) != std::string::npos);

        if (isIdMatch || isNameMatch) {
            TraceEvent foundEv;
            foundEv.stepIndex = ++trace.totalSteps;
            foundEv.action = "FOUND";
            foundEv.currentNodeId = node->id;
            foundEv.currentNodeName = node->name;
            foundEv.currentNodeDesignation = node->designation;
            foundEv.depth = tree.getDepth(node->id);
            foundEv.pseudocodeLine = 3;
            foundEv.visitedIds = visited;
            foundEv.stackState = callStack;
            foundEv.message = "Target employee located: " + node->name + " (" + node->id + ") matches query '" + cleanQuery + "'!";
            trace.events.push_back(foundEv);
            return true;
        }

        // Recurse into children in DFS order
        for (const auto& child : node->children) {
            if (dfsSearchHelper(child.get(), tree, cleanQuery, lowerQuery, callStack, visited, trace)) {
                return true;
            }
        }

        // Backtrack
        callStack.pop_back();
        TraceEvent backEv;
        backEv.stepIndex = ++trace.totalSteps;
        backEv.action = "POP_STACK";
        backEv.currentNodeId = node->id;
        backEv.currentNodeName = node->name;
        backEv.currentNodeDesignation = node->designation;
        backEv.depth = tree.getDepth(node->id);
        backEv.pseudocodeLine = 5;
        backEv.visitedIds = visited;
        backEv.stackState = callStack;
        backEv.message = "Target not in subtree of " + node->name + " (" + node->id + "); backtracking to caller on stack.";
        trace.events.push_back(backEv);

        return false;
    }
}

AlgorithmTraceResult AlgorithmTraceGenerator::generateSearchTrace(const OrganizationTree& tree, const std::string& query) {
    AlgorithmTraceResult trace;
    trace.algorithm = "SEARCH";
    trace.query = query;

    std::string cleanQuery = trim(query);
    std::string lowerQuery = toLower(cleanQuery);

    if (tree.isEmpty()) {
        trace.status = "EMPTY_TREE";
        TraceEvent ev;
        ev.stepIndex = 1;
        ev.action = "NOT_FOUND";
        ev.pseudocodeLine = 0;
        ev.message = "Tree is empty. Search cannot find query '" + query + "'.";
        trace.events.push_back(ev);
        trace.totalSteps = 1;
        return trace;
    }

    std::vector<std::string> callStack;
    std::vector<std::string> visited;

    bool found = dfsSearchHelper(tree.getRoot(), tree, cleanQuery, lowerQuery, callStack, visited, trace);

    trace.status = found ? "SUCCESS" : "NOT_FOUND";
    TraceEvent endEv;
    endEv.stepIndex = ++trace.totalSteps;
    endEv.action = found ? "COMPLETE" : "NOT_FOUND";
    endEv.pseudocodeLine = 6;
    endEv.message = found ? "Search succeeded for '" + cleanQuery + "' after examining " + std::to_string(visited.size()) + " node(s)."
                          : "DFS search exhausted all " + std::to_string(visited.size()) + " node(s). Target '" + cleanQuery + "' not found.";
    endEv.visitedIds = visited;
    endEv.stackState = callStack;
    trace.events.push_back(endEv);

    return trace;
}
