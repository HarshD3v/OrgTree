#ifndef EMPLOYEE_H
#define EMPLOYEE_H

#include <string>
#include <vector>
#include <memory>
#include <iostream>

/**
 * @brief Represents an individual employee node in the Rooted General Tree.
 * 
 * Ownership Model:
 * - Children are owned via std::vector<std::unique_ptr<Employee>>.
 * - Parent reference is a non-owning raw pointer (Employee*).
 * - Root node has parent == nullptr.
 */
struct Employee {
    std::string id;
    std::string name;
    std::string designation;
    std::string department;
    std::string email;
    std::string joiningDate;

    Employee* parent{nullptr};
    std::vector<std::unique_ptr<Employee>> children;

    // Constructors
    Employee() = default;

    Employee(std::string empId,
             std::string empName,
             std::string empDesignation,
             std::string empDepartment,
             std::string empEmail,
             std::string empJoiningDate,
             Employee* empParent = nullptr);

    // Disable copy construction and copy assignment (unique_ptr cannot be copied)
    Employee(const Employee&) = delete;
    Employee& operator=(const Employee&) = delete;

    // Enable move semantics
    Employee(Employee&&) noexcept = default;
    Employee& operator=(Employee&&) noexcept = default;

    ~Employee() = default;

    // Node classification helpers
    bool isRoot() const noexcept;
    bool isLeaf() const noexcept;
    bool isManager() const noexcept;
    size_t childCount() const noexcept;
};

#endif // EMPLOYEE_H

