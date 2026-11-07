#include "../include/OrganizationTree.h"
#include "../include/HttpServer.h"
#include "../include/ApiController.h"
#include "../include/OrganizationPersistence.h"
#include <iostream>
#include <csignal>
#include <atomic>
#include <string>

std::atomic<bool> serverShouldRun{true};

void handleSignal(int) {
    serverShouldRun = false;
}

int main(int argc, char* argv[]) {
    int port = 8080;
    std::string defaultDataPath = "data/org_default.json";
    std::string sampleDataPath = "data/sample_tech_startup.json";

    for (int i = 1; i < argc; ++i) {
        std::string arg = argv[i];
        if ((arg == "--port" || arg == "-p") && i + 1 < argc) {
            try {
                port = std::stoi(argv[++i]);
            } catch (...) {
                std::cerr << "Invalid port argument. Using default 8080." << std::endl;
            }
        }
    }

    std::signal(SIGINT, handleSignal);
    std::signal(SIGTERM, handleSignal);

    std::cout << "========================================================\n";
    std::cout << " OrgTree — C++ REST API Server & Algorithmic Engine\n";
    std::cout << " Compiler: MSYS2 UCRT64 GCC 16.2.0 (C++17)\n";
    std::cout << "========================================================\n\n";

    // 1. Ensure sample data is initialized
    OrganizationPersistence::ensureSampleDataExists(sampleDataPath);

    // 2. Initialize in-memory tree & load existing or sample data
    OrganizationTree tree;
    std::mutex treeMutex;

    auto loadRes = OrganizationPersistence::loadFromFile(defaultDataPath, tree);
    if (!loadRes.success) {
        std::cout << "[Storage] Default organization file not found or empty.\n";
        std::cout << "[Storage] Loading sample tech startup hierarchy from: " << sampleDataPath << "\n";
        auto sampleRes = OrganizationPersistence::loadFromFile(sampleDataPath, tree);
        if (sampleRes.success) {
            std::cout << "[Storage] Sample organization loaded successfully (" << tree.getTotalEmployees() << " employees).\n";
        }
    } else {
        std::cout << "[Storage] Default organization loaded successfully (" << tree.getTotalEmployees() << " employees).\n";
    }

    // 3. Initialize HTTP Server & Controller
    HttpServer server(port);
    ApiController controller(tree, treeMutex, defaultDataPath, sampleDataPath);
    controller.registerRoutes(server);

    std::cout << "\n[Server] Starting HTTP REST API Server on port " << port << "...\n";
    if (!server.start()) {
        std::cerr << "[Server ERROR] Failed to bind to port " << port << ". Exiting.\n";
        return 1;
    }

    std::cout << "[Server] Service is LIVE at http://localhost:" << port << "/\n\n";
    std::cout << "Available Endpoints:\n";
    std::cout << "  - GET    /api/health\n";
    std::cout << "  - GET    /api/organization\n";
    std::cout << "  - POST   /api/organization\n";
    std::cout << "  - POST   /api/organization/save\n";
    std::cout << "  - POST   /api/organization/load\n";
    std::cout << "  - GET    /api/employees\n";
    std::cout << "  - GET    /api/employees/:id\n";
    std::cout << "  - POST   /api/employees\n";
    std::cout << "  - PUT    /api/employees/:id\n";
    std::cout << "  - DELETE /api/employees/:id\n";
    std::cout << "  - POST   /api/employees/:id/transfer\n";
    std::cout << "  - GET    /api/employees/search?q=\n";
    std::cout << "  - GET    /api/traversal/preorder\n";
    std::cout << "  - GET    /api/traversal/postorder\n";
    std::cout << "  - GET    /api/traversal/levelorder\n";
    std::cout << "  - GET    /api/statistics\n\n";
    std::cout << "Press Ctrl+C or send termination signal to shutdown.\n";

    while (serverShouldRun.load()) {
        std::this_thread::sleep_for(std::chrono::milliseconds(200));
    }

    std::cout << "\n[Server] Stopping HTTP Server gracefully...\n";
    server.stop();
    std::cout << "[Server] Server stopped. Goodbye.\n";

    return 0;
}
