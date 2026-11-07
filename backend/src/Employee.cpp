#include "../include/Employee.h"
#include <utility>

Employee::Employee(std::string empId,
                   std::string empName,
                   std::string empDesignation,
                   std::string empDepartment,
                   std::string empEmail,
                   std::string empJoiningDate,
                   Employee* empParent)
    : id(std::move(empId)),
      name(std::move(empName)),
      designation(std::move(empDesignation)),
      department(std::move(empDepartment)),
      email(std::move(empEmail)),
      joiningDate(std::move(empJoiningDate)),
      parent(empParent) {}

bool Employee::isRoot() const noexcept {
    return parent == nullptr;
}

bool Employee::isLeaf() const noexcept {
    return children.empty();
}

bool Employee::isManager() const noexcept {
    return !children.empty();
}

size_t Employee::childCount() const noexcept {
    return children.size();
}

