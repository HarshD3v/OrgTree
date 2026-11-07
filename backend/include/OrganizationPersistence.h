#ifndef ORGANIZATION_PERSISTENCE_H
#define ORGANIZATION_PERSISTENCE_H

#include "OrganizationTree.h"
#include "SimpleJson.h"
#include <string>

/**
 * @brief Handles reliable, atomic JSON serialization, deserialization, export, and import.
 */
class OrganizationPersistence {
public:
    /**
     * @brief Serializes the live tree into a structured JSON string.
     */
    static std::string exportToJson(const OrganizationTree& tree, const std::string& organizationName = "OrgTree Organization");

    /**
     * @brief Atomically saves the live tree to disk using a temporary file.
     */
    static OperationResult saveToFile(const OrganizationTree& tree, const std::string& filePath, const std::string& organizationName = "OrgTree Organization");

    /**
     * @brief Reconstructs an OrganizationTree from a JSON string with comprehensive validation.
     * Does not mutate targetTree if validation fails.
     */
    static OperationResult importFromJson(const std::string& jsonString, OrganizationTree& targetTree);

    /**
     * @brief Loads an OrganizationTree from disk with atomic safety and validation.
     * Does not mutate targetTree if the file is missing, corrupt, or invalid.
     */
    static OperationResult loadFromFile(const std::string& filePath, OrganizationTree& targetTree);

    /**
     * @brief Creates a default sample tech startup hierarchy on disk if it doesn't already exist.
     */
    static void ensureSampleDataExists(const std::string& sampleFilePath);
};

#endif // ORGANIZATION_PERSISTENCE_H

