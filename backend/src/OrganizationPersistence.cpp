#include "../include/OrganizationPersistence.h"
#include <fstream>
#include <sstream>
#include <unordered_set>
#include <chrono>
#include <ctime>
#include <iomanip>

#ifdef _WIN32
#include <windows.h>
#else
#include <cstdio>
#endif

namespace {
    std::string getCurrentIsoTimestamp() {
        auto now = std::chrono::system_clock::now();
        std::time_t tt = std::chrono::system_clock::to_time_t(now);
        std::tm tmBuf;
#ifdef _WIN32
        gmtime_s(&tmBuf, &tt);
#else
        gmtime_r(&tt, &tmBuf);
#endif
        char buf[32];
        std::strftime(buf, sizeof(buf), "%Y-%m-%dT%H:%M:%SZ", &tmBuf);
        return std::string(buf);
    }
}

std::string OrganizationPersistence::exportToJson(const OrganizationTree& tree, const std::string& organizationName) {
    auto rootObj = JsonValue::object();
    rootObj["version"] = "1.0";
    rootObj["name"] = organizationName;
    rootObj["savedAt"] = getCurrentIsoTimestamp();

    if (tree.isEmpty()) {
        rootObj["rootId"] = JsonValue(nullptr);
        rootObj["totalEmployees"] = 0;
        rootObj["employees"] = JsonValue::array();
        return rootObj.serialize(2);
    }

    rootObj["rootId"] = tree.getRoot()->id;
    rootObj["totalEmployees"] = static_cast<int>(tree.getTotalEmployees());

    auto empArr = JsonValue::array();
    std::vector<const Employee*> nodes = tree.getLevelOrderTraversal();

    for (const Employee* emp : nodes) {
        auto eObj = JsonValue::object();
        eObj["id"] = emp->id;
        eObj["name"] = emp->name;
        eObj["designation"] = emp->designation;
        eObj["department"] = emp->department;
        eObj["email"] = emp->email;
        eObj["joiningDate"] = emp->joiningDate;

        if (emp->parent != nullptr) {
            eObj["managerId"] = emp->parent->id;
        } else {
            eObj["managerId"] = JsonValue(nullptr);
        }

        empArr.push_back(std::move(eObj));
    }

    rootObj["employees"] = std::move(empArr);
    return rootObj.serialize(2);
}

OperationResult OrganizationPersistence::saveToFile(const OrganizationTree& tree, const std::string& filePath, const std::string& organizationName) {
    std::string jsonStr = exportToJson(tree, organizationName);
    std::string tmpPath = filePath + ".tmp";

    // 1. Write to temporary file
    {
        std::ofstream ofs(tmpPath, std::ios::out | std::ios::trunc);
        if (!ofs.is_open()) {
            return OperationResult::Fail("Unable to open temporary file for writing: " + tmpPath);
        }
        ofs << jsonStr;
        if (!ofs.good()) {
            return OperationResult::Fail("I/O error while writing to temporary file: " + tmpPath);
        }
        ofs.flush();
    }

    // 2. Atomically replace target file
#ifdef _WIN32
    if (!MoveFileExA(tmpPath.c_str(), filePath.c_str(), MOVEFILE_REPLACE_EXISTING)) {
        // Fallback: Delete target if exists, then move
        DeleteFileA(filePath.c_str());
        if (!MoveFileA(tmpPath.c_str(), filePath.c_str())) {
            return OperationResult::Fail("Failed to atomically replace target file: " + filePath);
        }
    }
#else
    if (std::rename(tmpPath.c_str(), filePath.c_str()) != 0) {
        return OperationResult::Fail("Failed to atomically replace target file: " + filePath);
    }
#endif

    return OperationResult::Ok("Organization saved successfully to " + filePath);
}

OperationResult OrganizationPersistence::importFromJson(const std::string& jsonString, OrganizationTree& targetTree) {
    JsonValue rootObj;
    std::string parseError;
    if (!JsonValue::parse(jsonString, rootObj, parseError)) {
        return OperationResult::Fail("Malformed JSON: " + parseError);
    }

    if (!rootObj.isObject()) {
        return OperationResult::Fail("Root of JSON document must be an object.");
    }

    if (!rootObj.contains("employees") || !rootObj["employees"].isArray()) {
        return OperationResult::Fail("Missing or invalid 'employees' array in JSON document.");
    }

    const auto& empArr = rootObj["employees"].asArray();
    if (empArr.empty()) {
        // Empty organization import
        targetTree.clear();
        return OperationResult::Ok("Empty organization loaded successfully.");
    }

    OrganizationTree tempTree;
    std::unordered_set<std::string> seenIds;
    bool rootFound = false;

    for (size_t i = 0; i < empArr.size(); ++i) {
        const auto& item = empArr[i];
        if (!item.isObject()) {
            return OperationResult::Fail("Employee element at index " + std::to_string(i) + " is not an object.");
        }

        std::string id = item.getString("id");
        std::string name = item.getString("name");
        std::string designation = item.getString("designation");
        std::string department = item.getString("department");
        std::string email = item.getString("email");
        std::string joiningDate = item.getString("joiningDate");

        if (id.empty()) {
            return OperationResult::Fail("Employee at index " + std::to_string(i) + " is missing required field 'id'.");
        }

        if (seenIds.find(id) != seenIds.end()) {
            return OperationResult::Fail("Duplicate employee ID '" + id + "' rejected during import.");
        }
        seenIds.insert(id);

        Employee emp(id, name, designation, department, email, joiningDate);
        std::string validationError;
        if (!OrganizationTree::validateEmployeeData(emp, validationError)) {
            return OperationResult::Fail("Invalid data for employee '" + id + "': " + validationError);
        }

        bool isRootNode = false;
        if (!item.contains("managerId") || item["managerId"].isNull() || item["managerId"].asString().empty()) {
            isRootNode = true;
        }

        if (isRootNode) {
            if (rootFound) {
                return OperationResult::Fail("Invalid hierarchy: Multiple root employees detected (both '" +
                                             tempTree.getRoot()->id + "' and '" + id + "' specify null manager).");
            }
            auto res = tempTree.createRoot(std::move(emp));
            if (!res.success) {
                return OperationResult::Fail("Failed to create root: " + res.message);
            }
            rootFound = true;
        } else {
            std::string managerId = item.getString("managerId");
            auto res = tempTree.insertEmployee(managerId, std::move(emp));
            if (!res.success) {
                return OperationResult::Fail("Failed to insert employee '" + id + "' under manager '" + managerId + "': " + res.message);
            }
        }
    }

    if (!rootFound) {
        return OperationResult::Fail("Invalid organization: No root employee defined in data.");
    }

    if (!tempTree.verifyInvariants()) {
        return OperationResult::Fail("Tree invariant check failed on reconstructed hierarchy.");
    }

    // Atomically swap reconstructed tree into target
    targetTree = std::move(tempTree);
    return OperationResult::Ok("Organization imported successfully (" + std::to_string(targetTree.getTotalEmployees()) + " employees).");
}

OperationResult OrganizationPersistence::loadFromFile(const std::string& filePath, OrganizationTree& targetTree) {
    std::ifstream ifs(filePath, std::ios::in);
    if (!ifs.is_open()) {
        return OperationResult::Fail("Unable to open file for reading: " + filePath);
    }

    std::stringstream buffer;
    buffer << ifs.rdbuf();
    if (ifs.bad()) {
        return OperationResult::Fail("I/O error reading from file: " + filePath);
    }

    return importFromJson(buffer.str(), targetTree);
}

void OrganizationPersistence::ensureSampleDataExists(const std::string& sampleFilePath) {
    std::ifstream check(sampleFilePath);
    if (check.good()) return; // File already exists

    OrganizationTree sampleTree;
    sampleTree.createRoot(Employee("E001", "Dr. Elena Rostova", "Chief Executive Officer", "Executive", "elena@orgtree.io", "2019-03-01"));
    sampleTree.insertEmployee("E001", Employee("E002", "Marcus Vance", "VP of Engineering", "Engineering", "marcus@orgtree.io", "2019-06-15"));
    sampleTree.insertEmployee("E001", Employee("E003", "Sarah Lin", "VP of Product", "Product", "sarah@orgtree.io", "2020-01-10"));
    sampleTree.insertEmployee("E001", Employee("E004", "Devon Cole", "VP of People Operations", "Human Resources", "devon@orgtree.io", "2020-04-01"));
    sampleTree.insertEmployee("E002", Employee("E005", "Alex Mercer", "Staff Backend Architect", "Engineering", "alex@orgtree.io", "2020-08-01"));
    sampleTree.insertEmployee("E002", Employee("E006", "Maya Patel", "Frontend Engineering Lead", "Engineering", "maya@orgtree.io", "2021-02-15"));
    sampleTree.insertEmployee("E006", Employee("E007", "Leo Chen", "Senior UI/UX Engineer", "Engineering", "leo@orgtree.io", "2021-09-01"));
    sampleTree.insertEmployee("E006", Employee("E008", "Zoe Adams", "Junior Frontend Developer", "Engineering", "zoe@orgtree.io", "2022-03-15"));

    saveToFile(sampleTree, sampleFilePath, "Tech Startup Sample Organization");
}

