#ifndef API_CONTROLLER_H
#define API_CONTROLLER_H

#include "OrganizationTree.h"
#include "HttpServer.h"
#include "SimpleJson.h"
#include <mutex>
#include <string>

/**
 * @brief Controller that binds OrganizationTree and algorithm services to HTTP REST routes.
 */
class ApiController {
private:
    OrganizationTree& tree;
    std::mutex& treeMutex;
    std::string defaultStoragePath;
    std::string sampleStoragePath;

    // Helper JSON formatters
    static JsonValue formatEmployee(const Employee* emp, const OrganizationTree& tree);

public:
    ApiController(OrganizationTree& sharedTree,
                  std::mutex& sharedMutex,
                  std::string defaultDataPath = "data/org_default.json",
                  std::string sampleDataPath = "data/sample_tech_startup.json");

    void registerRoutes(HttpServer& server);
};

#endif // API_CONTROLLER_H
