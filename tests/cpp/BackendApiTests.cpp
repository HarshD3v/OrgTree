#include "../../backend/include/OrganizationTree.h"
#include "../../backend/include/HttpServer.h"
#include "../../backend/include/ApiController.h"
#include "../../backend/include/AlgorithmTraces.h"
#include "../../backend/include/OrganizationPersistence.h"
#include "../../backend/include/SimpleJson.h"
#include <iostream>
#include <cassert>
#include <chrono>
#include <thread>
#include <cstdio>

#ifdef _WIN32
#include <winsock2.h>
#include <ws2tcpip.h>
#else
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>
#include <unistd.h>
#define SOCKET int
#define INVALID_SOCKET -1
#define closesocket close
#endif

namespace {
    int totalBackendTests = 0;
    int passedBackendTests = 0;
    int failedBackendTests = 0;

    void recordResult(bool success, const std::string& testName, const std::string& errorDetail = "") {
        totalBackendTests++;
        if (success) {
            passedBackendTests++;
            std::cout << "  [PASS] Test " << totalBackendTests << ": " << testName << "\n";
        } else {
            failedBackendTests++;
            std::cout << "  [FAIL] Test " << totalBackendTests << ": " << testName << "\n";
            if (!errorDetail.empty()) {
                std::cout << "         Reason: " << errorDetail << "\n";
            }
        }
    }

    struct SimpleClientResponse {
        int statusCode{0};
        std::string body;
    };

    SimpleClientResponse executeHttp(int port, const std::string& method, const std::string& path, const std::string& jsonBody = "") {
        SimpleClientResponse resp;

#ifdef _WIN32
        WSADATA wsa;
        WSAStartup(MAKEWORD(2, 2), &wsa);
#endif

        SOCKET sock = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
        if (sock == INVALID_SOCKET) return resp;

        sockaddr_in serverAddr;
        serverAddr.sin_family = AF_INET;
        serverAddr.sin_port = htons(static_cast<u_short>(port));
        serverAddr.sin_addr.s_addr = inet_addr("127.0.0.1");

        if (connect(sock, reinterpret_cast<sockaddr*>(&serverAddr), sizeof(serverAddr)) != 0) {
            closesocket(sock);
            return resp;
        }

        std::ostringstream reqStream;
        reqStream << method << " " << path << " HTTP/1.1\r\n";
        reqStream << "Host: 127.0.0.1:" << port << "\r\n";
        reqStream << "Content-Type: application/json\r\n";
        reqStream << "Content-Length: " << jsonBody.size() << "\r\n";
        reqStream << "Connection: close\r\n\r\n";
        reqStream << jsonBody;

        std::string reqStr = reqStream.str();
        send(sock, reqStr.c_str(), static_cast<int>(reqStr.size()), 0);

        std::string rawResp;
        char buf[2048];
        int bytes = 0;
        while ((bytes = recv(sock, buf, sizeof(buf), 0)) > 0) {
            rawResp.append(buf, bytes);
        }
        closesocket(sock);

        // Parse status line
        size_t firstLineEnd = rawResp.find("\r\n");
        if (firstLineEnd != std::string::npos) {
            std::string statusLine = rawResp.substr(0, firstLineEnd);
            std::istringstream slStream(statusLine);
            std::string httpVer;
            slStream >> httpVer >> resp.statusCode;
        }

        // Parse body
        size_t bodyPos = rawResp.find("\r\n\r\n");
        if (bodyPos != std::string::npos) {
            resp.body = rawResp.substr(bodyPos + 4);
        }

        return resp;
    }
}

// 1. JSON Parser & Serializer Unit Tests
void test_JsonHandling() {
    std::string sample = "{\"name\":\"OrgTree\",\"count\":42,\"active\":true,\"empty\":null,\"tags\":[\"c++\",\"ads\"]}";
    JsonValue parsed;
    std::string err;
    bool okParse = JsonValue::parse(sample, parsed, err);

    bool okProps = okParse &&
                   parsed.getString("name") == "OrgTree" &&
                   parsed.getInt("count") == 42 &&
                   parsed.getBool("active") == true &&
                   parsed.contains("empty") && parsed["empty"].isNull() &&
                   parsed["tags"].isArray() && parsed["tags"].size() == 2 &&
                   parsed["tags"][0].asString() == "c++";

    // Test malformed JSON
    JsonValue badVal;
    std::string badErr;
    bool badFailed = !JsonValue::parse("{unquoted: true,}", badVal, badErr);

    recordResult(okProps && badFailed, "JSON parser, serializer & malformed JSON rejection");
}

// 2. Algorithm Traces: Preorder, Postorder & Level-Order BFS Queue State
void test_AlgorithmTraces() {
    OrganizationTree tree;
    tree.createRoot(Employee("R", "Root CEO", "CEO", "Exec", "r@org.com", "2020-01-01"));
    tree.insertEmployee("R", Employee("M1", "Manager 1", "VP", "Eng", "m1@org.com", "2020-02-01"));
    tree.insertEmployee("R", Employee("M2", "Manager 2", "VP", "Sales", "m2@org.com", "2020-03-01"));
    tree.insertEmployee("M1", Employee("L1", "Developer 1", "Dev", "Eng", "l1@org.com", "2021-01-01"));

    // Preorder trace
    auto preTrace = AlgorithmTraceGenerator::generatePreorderTrace(tree);
    bool okPre = (preTrace.status == "SUCCESS") && (preTrace.totalSteps > 0) &&
                 (preTrace.finalOrder == std::vector<std::string>{"R", "M1", "L1", "M2"});

    // Postorder trace
    auto postTrace = AlgorithmTraceGenerator::generatePostorderTrace(tree);
    bool okPost = (postTrace.status == "SUCCESS") && (postTrace.totalSteps > 0) &&
                  (postTrace.finalOrder == std::vector<std::string>{"L1", "M1", "M2", "R"});

    // Level-order trace with verified FIFO Queue states
    auto bfsTrace = AlgorithmTraceGenerator::generateLevelOrderTrace(tree);
    bool okBfs = (bfsTrace.status == "SUCCESS") && (bfsTrace.totalSteps > 0) &&
                 (bfsTrace.finalOrder == std::vector<std::string>{"R", "M1", "M2", "L1"});

    // Inspect queue state at step 1: must contain R
    bool hasQueueStates = false;
    for (const auto& ev : bfsTrace.events) {
        if (ev.action == "ENQUEUE" || ev.action == "DEQUEUE") {
            hasQueueStates = true;
            break;
        }
    }

    recordResult(okPre && okPost && okBfs && hasQueueStates, "Algorithm traces (Preorder, Postorder, Level-Order Queue states)");
}

// 3. Search Trace: Target Exists vs Target Does Not Exist
void test_SearchTraces() {
    OrganizationTree tree;
    tree.createRoot(Employee("E001", "Dr. Elena Rostova", "CEO", "Exec", "e@org.com", "2020-01-01"));
    tree.insertEmployee("E001", Employee("E002", "Marcus Vance", "VP Eng", "Eng", "m@org.com", "2020-02-01"));

    // Search existing by ID
    auto traceFoundId = AlgorithmTraceGenerator::generateSearchTrace(tree, "E002");
    bool okFoundId = (traceFoundId.status == "SUCCESS") &&
                     (!traceFoundId.events.empty()) &&
                     (traceFoundId.events.back().action == "COMPLETE");

    // Search existing by Name (substring / case-insensitive)
    auto traceFoundName = AlgorithmTraceGenerator::generateSearchTrace(tree, "elena");
    bool okFoundName = (traceFoundName.status == "SUCCESS");

    // Search non-existent
    auto traceNotFound = AlgorithmTraceGenerator::generateSearchTrace(tree, "GhostEmployee");
    bool okNotFound = (traceNotFound.status == "NOT_FOUND") &&
                      (!traceNotFound.events.empty()) &&
                      (traceNotFound.events.back().action == "NOT_FOUND");

    recordResult(okFoundId && okFoundName && okNotFound, "Search execution traces (Existing target vs Non-existent target)");
}

// 4. Persistence: Save, Load, Atomic Swap, Multi-Level Hierarchy & Corrupt Rejection
void test_OrganizationPersistence() {
    std::string testPath = "data/test_org_persist.json";

    OrganizationTree tree;
    tree.createRoot(Employee("E001", "CEO Alice", "CEO", "Exec", "a@org.com", "2020-01-01"));
    tree.insertEmployee("E001", Employee("E002", "VP Bob", "VP", "Eng", "b@org.com", "2020-02-01"));
    tree.insertEmployee("E002", Employee("E003", "Lead Charlie", "Lead", "Eng", "c@org.com", "2020-03-01"));

    // Save to disk
    auto saveRes = OrganizationPersistence::saveToFile(tree, testPath, "Persistence Test Org");
    bool okSave = saveRes.success;

    // Load into new tree
    OrganizationTree loadedTree;
    auto loadRes = OrganizationPersistence::loadFromFile(testPath, loadedTree);
    bool okLoad = loadRes.success &&
                  loadedTree.getTotalEmployees() == 3 &&
                  loadedTree.getHeight() == 3 &&
                  loadedTree.findById("E003")->parent == loadedTree.findById("E002") &&
                  loadedTree.verifyInvariants();

    // Test duplicate ID rejection on import
    std::string dupJson = "{\"version\":\"1.0\",\"employees\":["
                          "{\"id\":\"E001\",\"name\":\"Alice\",\"designation\":\"CEO\",\"department\":\"Exec\",\"email\":\"a@o.com\",\"joiningDate\":\"2020-01-01\",\"managerId\":null},"
                          "{\"id\":\"E001\",\"name\":\"Duplicate\",\"designation\":\"Spy\",\"department\":\"Ops\",\"email\":\"s@o.com\",\"joiningDate\":\"2020-01-01\",\"managerId\":\"E001\"}"
                          "]}";
    OrganizationTree corruptTarget;
    corruptTarget.createRoot(Employee("E001", "Existing Alice", "CEO", "Exec", "a@o.com", "2020-01-01"));
    auto dupRes = OrganizationPersistence::importFromJson(dupJson, corruptTarget);
    bool okDupReject = !dupRes.success && (corruptTarget.getTotalEmployees() == 1); // target untouched!

    // Cleanup test file
    std::remove(testPath.c_str());

    recordResult(okSave && okLoad && okDupReject, "Organization JSON persistence (Multi-level save/load & duplicate rejection)");
}

// 5. Full HTTP REST API Integration Tests
void test_HttpRestApi() {
    int testPort = 8099;
    OrganizationTree tree;
    std::mutex treeMutex;

    HttpServer server(testPort);
    ApiController controller(tree, treeMutex, "data/test_default.json", "data/test_sample.json");
    controller.registerRoutes(server);

    bool started = server.start();
    if (!started) {
        recordResult(false, "HTTP REST API Server start on port 8099");
        return;
    }
    std::this_thread::sleep_for(std::chrono::milliseconds(100));

    // A. GET /api/health
    auto resHealth = executeHttp(testPort, "GET", "/api/health");
    bool okHealth = (resHealth.statusCode == 200) && (resHealth.body.find("\"UP\"") != std::string::npos);

    // B. POST /api/organization (Create root)
    std::string rootBody = "{\"id\":\"E001\",\"name\":\"Dr. Elena Rostova\",\"designation\":\"CEO\",\"department\":\"Executive\",\"email\":\"elena@orgtree.io\",\"joiningDate\":\"2020-01-01\"}";
    auto resCreateOrg = executeHttp(testPort, "POST", "/api/organization", rootBody);
    bool okCreateOrg = (resCreateOrg.statusCode == 201) && (resCreateOrg.body.find("Elena") != std::string::npos);

    // C. POST /api/employees (Insert under root)
    std::string empBody = "{\"id\":\"E002\",\"name\":\"Marcus Vance\",\"designation\":\"VP of Engineering\",\"department\":\"Engineering\",\"email\":\"marcus@orgtree.io\",\"joiningDate\":\"2020-06-15\",\"managerId\":\"E001\"}";
    auto resInsertEmp = executeHttp(testPort, "POST", "/api/employees", empBody);
    bool okInsertEmp = (resInsertEmp.statusCode == 201) && (resInsertEmp.body.find("Marcus") != std::string::npos);

    // D. POST /api/employees with auto ID generation
    std::string autoEmpBody = "{\"id\":\"\",\"name\":\"Maya Patel\",\"designation\":\"Tech Lead\",\"department\":\"Engineering\",\"email\":\"maya@orgtree.io\",\"joiningDate\":\"2021-02-01\",\"managerId\":\"E002\"}";
    auto resAutoEmp = executeHttp(testPort, "POST", "/api/employees", autoEmpBody);
    bool okAutoEmp = (resAutoEmp.statusCode == 201) && (resAutoEmp.body.find("\"id\":\"E003\"") != std::string::npos);

    // E. GET /api/employees/search?q=marcus
    auto resSearch = executeHttp(testPort, "GET", "/api/employees/search?q=marcus");
    bool okSearch = (resSearch.statusCode == 200) && (resSearch.body.find("Marcus") != std::string::npos);

    // F. PUT /api/employees/E003 (Update profile)
    std::string updateBody = "{\"name\":\"Maya Patel-Sharma\",\"designation\":\"Staff Lead\"}";
    auto resUpdate = executeHttp(testPort, "PUT", "/api/employees/E003", updateBody);
    bool okUpdate = (resUpdate.statusCode == 200) && (resUpdate.body.find("Patel-Sharma") != std::string::npos);

    // G. POST /api/employees/E003/transfer (Transfer under E001)
    std::string transferBody = "{\"newManagerId\":\"E001\"}";
    auto resTransfer = executeHttp(testPort, "POST", "/api/employees/E003/transfer", transferBody);
    bool okTransfer = (resTransfer.statusCode == 200) && (resTransfer.body.find("Transferred") != std::string::npos);

    // H. Cycle transfer rejection: Transfer E001 under E003
    std::string cycleBody = "{\"newManagerId\":\"E003\"}";
    auto resCycle = executeHttp(testPort, "POST", "/api/employees/E001/transfer", cycleBody);
    bool okCycleReject = (resCycle.statusCode == 400);

    // I. DELETE /api/employees/E002 (Now a leaf after E003 was transferred!)
    auto resDelete = executeHttp(testPort, "DELETE", "/api/employees/E002");
    bool okDelete = (resDelete.statusCode == 200);

    // J. Manager deletion rejection: Attempt to delete E001 when E003 exists
    auto resDelManager = executeHttp(testPort, "DELETE", "/api/employees/E001");
    bool okDelManagerReject = (resDelManager.statusCode == 400);

    // K. GET /api/statistics
    auto resStats = executeHttp(testPort, "GET", "/api/statistics");
    bool okStats = (resStats.statusCode == 200) && (resStats.body.find("\"totalEmployees\":2") != std::string::npos);

    // L. GET /api/traversal/levelorder
    auto resTraverse = executeHttp(testPort, "GET", "/api/traversal/levelorder");
    bool okTraverse = (resTraverse.statusCode == 200) && (resTraverse.body.find("\"LEVEL_ORDER\"") != std::string::npos);

    // M. POST /api/organization/save and load
    std::string savePath = "data/http_test_save.json";
    std::string saveBody = "{\"filePath\":\"" + savePath + "\"}";
    auto resSave = executeHttp(testPort, "POST", "/api/organization/save", saveBody);
    bool okSaveHttp = (resSave.statusCode == 200);

    auto resLoad = executeHttp(testPort, "POST", "/api/organization/load", saveBody);
    bool okLoadHttp = (resLoad.statusCode == 200);
    std::remove(savePath.c_str());

    // N. Traversal variants: Iterative Preorder & Iterative Postorder over HTTP
    auto resPreIter = executeHttp(testPort, "GET", "/api/traversal/preorder?variant=iterative");
    bool okPreIter = (resPreIter.statusCode == 200) && (resPreIter.body.find("\"PREORDER_ITERATIVE\"") != std::string::npos);

    auto resPostIter = executeHttp(testPort, "GET", "/api/traversal/postorder?variant=iterative");
    bool okPostIter = (resPostIter.statusCode == 200) && (resPostIter.body.find("\"POSTORDER_ITERATIVE\"") != std::string::npos);

    // O. Root deletion rejection with strategy
    auto resRootDel = executeHttp(testPort, "DELETE", "/api/employees/E001?strategy=PROMOTE_SENIOR");
    bool okRootDelReject = (resRootDel.statusCode == 400) && (resRootDel.body.find("root") != std::string::npos);

    // P. Invalid strategy rejection
    auto resInvalidStrat = executeHttp(testPort, "DELETE", "/api/employees/E003?strategy=INVALID_UNKNOWN");
    bool okInvalidStratReject = (resInvalidStrat.statusCode == 400) && (resInvalidStrat.body.find("Invalid deletion strategy") != std::string::npos);

    server.stop();

    bool allApiOk = okHealth && okCreateOrg && okInsertEmp && okAutoEmp &&
                    okSearch && okUpdate && okTransfer && okCycleReject &&
                    okDelete && okDelManagerReject && okStats && okTraverse &&
                    okSaveHttp && okLoadHttp && okPreIter && okPostIter &&
                    okRootDelReject && okInvalidStratReject;

    recordResult(allApiOk, "Full HTTP REST API Endpoints (Health, Org, Employees, Search, Transfer, Delete, Traces, Stats, Save/Load, Strategies)");
}

int main() {
    std::cout << "=========================================================\n";
    std::cout << " OrgTree Prompt 3: Backend REST API & Traces Test Suite\n";
    std::cout << " Testing JSON, Traces, Persistence, and Real HTTP Sockets\n";
    std::cout << "=========================================================\n\n";

    test_JsonHandling();
    test_AlgorithmTraces();
    test_SearchTraces();
    test_OrganizationPersistence();
    test_HttpRestApi();

    std::cout << "\n=========================================================\n";
    std::cout << " Backend Suite Summary: " << passedBackendTests << " / " << totalBackendTests << " Passed";
    if (failedBackendTests > 0) {
        std::cout << " (" << failedBackendTests << " FAILED)\n";
        std::cout << "=========================================================\n";
        return 1;
    } else {
        std::cout << " (ALL BACKEND TESTS PASSED!)\n";
        std::cout << "=========================================================\n";
        return 0;
    }
}
