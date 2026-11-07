#include "../include/ApiController.h"
#include "../include/AlgorithmTraces.h"
#include "../include/OrganizationPersistence.h"
#include <iostream>

ApiController::ApiController(OrganizationTree& sharedTree,
                             std::mutex& sharedMutex,
                             std::string defaultDataPath,
                             std::string sampleDataPath)
    : tree(sharedTree),
      treeMutex(sharedMutex),
      defaultStoragePath(std::move(defaultDataPath)),
      sampleStoragePath(std::move(sampleDataPath)) {}

JsonValue ApiController::formatEmployee(const Employee* emp, const OrganizationTree& treeRef) {
    if (emp == nullptr) return JsonValue(nullptr);

    auto j = JsonValue::object();
    j["id"] = emp->id;
    j["name"] = emp->name;
    j["designation"] = emp->designation;
    j["department"] = emp->department;
    j["email"] = emp->email;
    j["joiningDate"] = emp->joiningDate;
    j["isRoot"] = emp->isRoot();
    j["isManager"] = emp->isManager();
    j["isLeaf"] = emp->isLeaf();
    j["depth"] = treeRef.getDepth(emp->id);

    if (emp->parent != nullptr) {
        j["managerId"] = emp->parent->id;
        j["managerName"] = emp->parent->name;
    } else {
        j["managerId"] = JsonValue(nullptr);
        j["managerName"] = JsonValue(nullptr);
    }

    auto childrenArr = JsonValue::array();
    for (const auto& child : emp->children) {
        auto cSummary = JsonValue::object();
        cSummary["id"] = child->id;
        cSummary["name"] = child->name;
        cSummary["designation"] = child->designation;
        childrenArr.push_back(std::move(cSummary));
    }
    j["directReports"] = std::move(childrenArr);

    return j;
}

void ApiController::registerRoutes(HttpServer& server) {
    // 1. GET /api/health
    server.get("/api/health", [this](const HttpRequest&, HttpResponse& res) {
        std::lock_guard<std::mutex> lock(treeMutex);
        auto j = JsonValue::object();
        j["status"] = "UP";
        j["version"] = "1.0.0";
        j["compiler"] = "MSYS2 UCRT64 GCC 16.2.0 (C++17)";
        j["organizationActive"] = !tree.isEmpty();
        j["totalEmployees"] = static_cast<int>(tree.getTotalEmployees());
        res.setJson(j.serialize());
    });

    // 2. GET /api/organization
    server.get("/api/organization", [this](const HttpRequest&, HttpResponse& res) {
        std::lock_guard<std::mutex> lock(treeMutex);
        if (tree.isEmpty()) {
            auto j = JsonValue::object();
            j["empty"] = true;
            j["message"] = "Organization is empty. Initialize with a root employee.";
            j["totalEmployees"] = 0;
            res.setJson(j.serialize());
            return;
        }

        auto j = JsonValue::object();
        j["empty"] = false;
        j["rootId"] = tree.getRoot()->id;
        j["totalEmployees"] = static_cast<int>(tree.getTotalEmployees());

        TreeStatistics stats = tree.getStatistics();
        auto statsObj = JsonValue::object();
        statsObj["totalEmployees"] = static_cast<int>(stats.totalEmployees);
        statsObj["managerCount"] = static_cast<int>(stats.managerCount);
        statsObj["leafCount"] = static_cast<int>(stats.leafCount);
        statsObj["height"] = stats.height;
        j["statistics"] = statsObj;

        auto empList = JsonValue::array();
        for (const Employee* emp : tree.getLevelOrderTraversal()) {
            empList.push_back(formatEmployee(emp, tree));
        }
        j["employees"] = empList;

        res.setJson(j.serialize());
    });

    // 3. POST /api/organization
    server.post("/api/organization", [this](const HttpRequest& req, HttpResponse& res) {
        JsonValue bodyObj;
        std::string err;
        if (!JsonValue::parse(req.body, bodyObj, err) || !bodyObj.isObject()) {
            res.setError(400, "Invalid JSON body: " + err);
            return;
        }

        std::lock_guard<std::mutex> lock(treeMutex);
        bool forceReset = bodyObj.getBool("forceReset", false);
        if (forceReset) {
            tree.clear();
        }

        std::string id = bodyObj.getString("id");
        std::string name = bodyObj.getString("name");
        std::string designation = bodyObj.getString("designation");
        std::string department = bodyObj.getString("department");
        std::string email = bodyObj.getString("email");
        std::string joiningDate = bodyObj.getString("joiningDate");

        Employee rootEmp(id, name, designation, department, email, joiningDate);
        auto result = tree.createRoot(std::move(rootEmp));

        if (!result.success) {
            res.setError(400, result.message);
            return;
        }

        auto j = JsonValue::object();
        j["success"] = true;
        j["message"] = result.message;
        j["root"] = formatEmployee(tree.getRoot(), tree);
        res.setJson(j.serialize(), 201);
    });

    // 4. POST /api/organization/save
    server.post("/api/organization/save", [this](const HttpRequest& req, HttpResponse& res) {
        std::string path = defaultStoragePath;
        std::string orgName = "OrgTree Organization";

        if (!req.body.empty()) {
            JsonValue b;
            std::string parseErr;
            if (JsonValue::parse(req.body, b, parseErr) && b.isObject()) {
                if (b.contains("filePath") && !b.getString("filePath").empty()) {
                    path = b.getString("filePath");
                }
                if (b.contains("name") && !b.getString("name").empty()) {
                    orgName = b.getString("name");
                }
            }
        }

        std::lock_guard<std::mutex> lock(treeMutex);
        auto result = OrganizationPersistence::saveToFile(tree, path, orgName);
        if (!result.success) {
            res.setError(500, result.message);
            return;
        }

        auto j = JsonValue::object();
        j["success"] = true;
        j["message"] = result.message;
        j["filePath"] = path;
        j["totalEmployees"] = static_cast<int>(tree.getTotalEmployees());
        res.setJson(j.serialize());
    });

    // 5. POST /api/organization/load
    server.post("/api/organization/load", [this](const HttpRequest& req, HttpResponse& res) {
        std::string path = defaultStoragePath;

        if (!req.body.empty()) {
            JsonValue b;
            std::string parseErr;
            if (JsonValue::parse(req.body, b, parseErr) && b.isObject()) {
                if (b.contains("filePath") && !b.getString("filePath").empty()) {
                    path = b.getString("filePath");
                } else if (b.getBool("loadSample", false)) {
                    path = sampleStoragePath;
                }
            }
        }

        std::lock_guard<std::mutex> lock(treeMutex);
        auto result = OrganizationPersistence::loadFromFile(path, tree);
        if (!result.success) {
            res.setError(400, result.message);
            return;
        }

        auto j = JsonValue::object();
        j["success"] = true;
        j["message"] = result.message;
        j["filePath"] = path;
        j["totalEmployees"] = static_cast<int>(tree.getTotalEmployees());
        res.setJson(j.serialize());
    });

    // 6. GET /api/employees
    server.get("/api/employees", [this](const HttpRequest&, HttpResponse& res) {
        std::lock_guard<std::mutex> lock(treeMutex);
        auto arr = JsonValue::array();
        for (const Employee* emp : tree.getLevelOrderTraversal()) {
            arr.push_back(formatEmployee(emp, tree));
        }
        auto j = JsonValue::object();
        j["count"] = static_cast<int>(arr.size());
        j["employees"] = arr;
        res.setJson(j.serialize());
    });

    // 7. GET /api/employees/search?q=
    server.get("/api/employees/search", [this](const HttpRequest& req, HttpResponse& res) {
        std::string query;
        if (req.query.find("q") != req.query.end()) {
            query = req.query.at("q");
        }

        std::lock_guard<std::mutex> lock(treeMutex);
        auto trace = AlgorithmTraceGenerator::generateSearchTrace(tree, query);

        auto j = JsonValue::object();
        j["query"] = query;
        j["status"] = trace.status;
        j["trace"] = trace.toJson();

        auto matchesArr = JsonValue::array();
        Employee* byId = tree.findById(query);
        if (byId != nullptr) {
            matchesArr.push_back(formatEmployee(byId, tree));
        }

        for (Employee* byName : tree.findByName(query)) {
            if (byId == nullptr || byName->id != byId->id) {
                matchesArr.push_back(formatEmployee(byName, tree));
            }
        }

        j["matches"] = matchesArr;
        res.setJson(j.serialize());
    });

    // 8. GET /api/employees/:id
    server.get("/api/employees/:id", [this](const HttpRequest& req, HttpResponse& res) {
        std::string id = req.params.at("id");
        std::lock_guard<std::mutex> lock(treeMutex);
        Employee* emp = tree.findById(id);
        if (emp == nullptr) {
            res.setError(404, "Employee with ID '" + id + "' not found.");
            return;
        }

        res.setJson(formatEmployee(emp, tree).serialize());
    });

    // 9. POST /api/employees
    server.post("/api/employees", [this](const HttpRequest& req, HttpResponse& res) {
        JsonValue b;
        std::string err;
        if (!JsonValue::parse(req.body, b, err) || !b.isObject()) {
            res.setError(400, "Invalid JSON body: " + err);
            return;
        }

        std::string managerId = b.getString("managerId");
        if (managerId.empty()) {
            res.setError(400, "Missing required field 'managerId'. Non-root employees must specify a manager.");
            return;
        }

        std::string id = b.getString("id");
        std::string name = b.getString("name");
        std::string designation = b.getString("designation");
        std::string department = b.getString("department");
        std::string email = b.getString("email");
        std::string joiningDate = b.getString("joiningDate");

        Employee emp(id, name, designation, department, email, joiningDate);

        std::lock_guard<std::mutex> lock(treeMutex);
        std::string assignedId;
        auto result = tree.insertEmployee(managerId, std::move(emp), &assignedId);

        if (!result.success) {
            res.setError(400, result.message);
            return;
        }

        Employee* created = tree.findById(assignedId);
        auto j = JsonValue::object();
        j["success"] = true;
        j["message"] = result.message;
        j["employee"] = formatEmployee(created, tree);
        res.setJson(j.serialize(), 201);
    });

    // 10. PUT /api/employees/:id
    server.put("/api/employees/:id", [this](const HttpRequest& req, HttpResponse& res) {
        std::string id = req.params.at("id");

        JsonValue b;
        std::string err;
        if (!JsonValue::parse(req.body, b, err) || !b.isObject()) {
            res.setError(400, "Invalid JSON body: " + err);
            return;
        }

        std::lock_guard<std::mutex> lock(treeMutex);
        Employee* existing = tree.findById(id);
        if (existing == nullptr) {
            res.setError(404, "Employee with ID '" + id + "' not found.");
            return;
        }

        std::string name = b.getString("name", existing->name);
        std::string designation = b.getString("designation", existing->designation);
        std::string department = b.getString("department", existing->department);
        std::string email = b.getString("email", existing->email);
        std::string joiningDate = b.getString("joiningDate", existing->joiningDate);

        auto result = tree.updateEmployee(id, name, designation, department, email, joiningDate);
        if (!result.success) {
            res.setError(400, result.message);
            return;
        }

        auto j = JsonValue::object();
        j["success"] = true;
        j["message"] = result.message;
        j["employee"] = formatEmployee(existing, tree);
        res.setJson(j.serialize());
    });

    // 11. DELETE /api/employees/:id
    server.del("/api/employees/:id", [this](const HttpRequest& req, HttpResponse& res) {
        std::string id = req.params.at("id");

        std::string strategyStr = "";
        auto qIt = req.query.find("strategy");
        if (qIt != req.query.end()) {
            strategyStr = qIt->second;
        } else if (!req.body.empty()) {
            JsonValue b;
            std::string parseErr;
            if (JsonValue::parse(req.body, b, parseErr) && b.isObject() && b.contains("strategy")) {
                strategyStr = b.getString("strategy");
            }
        }

        // Clean and uppercase strategy string
        std::string upperStrat = strategyStr;
        for (char& c : upperStrat) c = static_cast<char>(std::toupper(static_cast<unsigned char>(c)));

        DeletionStrategy strategy = DeletionStrategy::LEAF_ONLY;
        if (upperStrat.empty() || upperStrat == "LEAF_ONLY" || upperStrat == "LEAF") {
            strategy = DeletionStrategy::LEAF_ONLY;
        } else if (upperStrat == "DELETE_SUBTREE" || upperStrat == "SUBTREE" || upperStrat == "CASCADE") {
            strategy = DeletionStrategy::DELETE_SUBTREE;
        } else if (upperStrat == "PROMOTE_SENIOR" || upperStrat == "PROMOTE" || upperStrat == "SUCCESSION") {
            strategy = DeletionStrategy::PROMOTE_SENIOR;
        } else {
            res.setError(400, "Invalid deletion strategy '" + strategyStr + "'. Supported strategies: LEAF_ONLY, DELETE_SUBTREE, PROMOTE_SENIOR.");
            return;
        }

        std::lock_guard<std::mutex> lock(treeMutex);
        auto result = tree.deleteEmployee(id, strategy);

        if (!result.success) {
            res.setError(400, result.message);
            return;
        }

        auto j = JsonValue::object();
        j["success"] = true;
        j["message"] = result.message;
        res.setJson(j.serialize());
    });

    // 12. POST /api/employees/:id/transfer
    server.post("/api/employees/:id/transfer", [this](const HttpRequest& req, HttpResponse& res) {
        std::string id = req.params.at("id");

        JsonValue b;
        std::string err;
        if (!JsonValue::parse(req.body, b, err) || !b.isObject()) {
            res.setError(400, "Invalid JSON body: " + err);
            return;
        }

        std::string newManagerId = b.getString("newManagerId");
        if (newManagerId.empty()) {
            res.setError(400, "Missing required field 'newManagerId'.");
            return;
        }

        std::lock_guard<std::mutex> lock(treeMutex);
        auto result = tree.transferEmployee(id, newManagerId);

        if (!result.success) {
            res.setError(400, result.message);
            return;
        }

        Employee* transferred = tree.findById(id);
        auto j = JsonValue::object();
        j["success"] = true;
        j["message"] = result.message;
        j["employee"] = formatEmployee(transferred, tree);
        res.setJson(j.serialize());
    });

    // 13. GET /api/traversal/preorder
    server.get("/api/traversal/preorder", [this](const HttpRequest& req, HttpResponse& res) {
        std::string variant = "";
        auto vIt = req.query.find("variant");
        if (vIt != req.query.end()) variant = vIt->second;

        std::lock_guard<std::mutex> lock(treeMutex);
        AlgorithmTraceResult trace;
        if (variant == "iterative") {
            trace = AlgorithmTraceGenerator::generatePreorderIterativeTrace(tree);
        } else {
            trace = AlgorithmTraceGenerator::generatePreorderRecursiveTrace(tree);
        }
        res.setJson(trace.toJson().serialize());
    });

    // 14. GET /api/traversal/postorder
    server.get("/api/traversal/postorder", [this](const HttpRequest& req, HttpResponse& res) {
        std::string variant = "";
        auto vIt = req.query.find("variant");
        if (vIt != req.query.end()) variant = vIt->second;

        std::lock_guard<std::mutex> lock(treeMutex);
        AlgorithmTraceResult trace;
        if (variant == "iterative") {
            trace = AlgorithmTraceGenerator::generatePostorderIterativeTrace(tree);
        } else {
            trace = AlgorithmTraceGenerator::generatePostorderRecursiveTrace(tree);
        }
        res.setJson(trace.toJson().serialize());
    });

    // 15. GET /api/traversal/levelorder
    server.get("/api/traversal/levelorder", [this](const HttpRequest&, HttpResponse& res) {
        std::lock_guard<std::mutex> lock(treeMutex);
        auto trace = AlgorithmTraceGenerator::generateLevelOrderTrace(tree);
        res.setJson(trace.toJson().serialize());
    });

    // 16. GET /api/statistics
    server.get("/api/statistics", [this](const HttpRequest&, HttpResponse& res) {
        std::lock_guard<std::mutex> lock(treeMutex);
        TreeStatistics stats = tree.getStatistics();
        auto j = JsonValue::object();
        j["totalEmployees"] = static_cast<int>(stats.totalEmployees);
        j["managerCount"] = static_cast<int>(stats.managerCount);
        j["leafCount"] = static_cast<int>(stats.leafCount);
        j["height"] = stats.height;
        res.setJson(j.serialize());
    });
}
