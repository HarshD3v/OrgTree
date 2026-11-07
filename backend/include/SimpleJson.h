#ifndef SIMPLE_JSON_H
#define SIMPLE_JSON_H

#include <string>
#include <vector>
#include <map>
#include <memory>
#include <sstream>

/**
 * @brief Lightweight, robust, self-contained JSON value representation, parser, and serializer.
 * 
 * Compliant with RFC 8259 JSON standards.
 * Supports Null, Boolean, Number (double/int64), String, Array, and Object.
 */
class JsonValue {
public:
    enum class Type {
        Null,
        Boolean,
        Number,
        String,
        Array,
        Object
    };

private:
    Type type{Type::Null};
    bool boolVal{false};
    double numVal{0.0};
    std::string strVal;
    std::vector<JsonValue> arrVal;
    std::map<std::string, JsonValue> objVal;

public:
    // Constructors
    JsonValue() : type(Type::Null) {}
    JsonValue(std::nullptr_t) : type(Type::Null) {}
    JsonValue(bool b) : type(Type::Boolean), boolVal(b) {}
    JsonValue(int n) : type(Type::Number), numVal(static_cast<double>(n)) {}
    JsonValue(long long n) : type(Type::Number), numVal(static_cast<double>(n)) {}
    JsonValue(size_t n) : type(Type::Number), numVal(static_cast<double>(n)) {}
    JsonValue(double d) : type(Type::Number), numVal(d) {}
    JsonValue(const char* s) : type(Type::String), strVal(s ? s : "") {}
    JsonValue(std::string s) : type(Type::String), strVal(std::move(s)) {}
    JsonValue(std::vector<JsonValue> arr) : type(Type::Array), arrVal(std::move(arr)) {}
    JsonValue(std::map<std::string, JsonValue> obj) : type(Type::Object), objVal(std::move(obj)) {}

    // Factory methods
    static JsonValue array() { return JsonValue(std::vector<JsonValue>{}); }
    static JsonValue object() { return JsonValue(std::map<std::string, JsonValue>{}); }

    // Type queries
    Type getType() const noexcept { return type; }
    bool isNull() const noexcept { return type == Type::Null; }
    bool isBool() const noexcept { return type == Type::Boolean; }
    bool isNumber() const noexcept { return type == Type::Number; }
    bool isString() const noexcept { return type == Type::String; }
    bool isArray() const noexcept { return type == Type::Array; }
    bool isObject() const noexcept { return type == Type::Object; }

    // Value accessors
    bool asBool(bool def = false) const noexcept { return isBool() ? boolVal : def; }
    int asInt(int def = 0) const noexcept { return isNumber() ? static_cast<int>(numVal) : def; }
    size_t asSizeT(size_t def = 0) const noexcept { return isNumber() ? static_cast<size_t>(numVal) : def; }
    double asDouble(double def = 0.0) const noexcept { return isNumber() ? numVal : def; }
    const std::string& asString(const std::string& def = "") const noexcept {
        return isString() ? strVal : def;
    }

    // Array operations
    const std::vector<JsonValue>& asArray() const { return arrVal; }
    std::vector<JsonValue>& asArray() { return arrVal; }
    void push_back(JsonValue val) {
        if (!isArray()) { type = Type::Array; arrVal.clear(); }
        arrVal.push_back(std::move(val));
    }
    size_t size() const noexcept {
        if (isArray()) return arrVal.size();
        if (isObject()) return objVal.size();
        return 0;
    }

    // Object operations
    const std::map<std::string, JsonValue>& asObject() const { return objVal; }
    std::map<std::string, JsonValue>& asObject() { return objVal; }
    bool contains(const std::string& key) const noexcept {
        return isObject() && objVal.find(key) != objVal.end();
    }
    JsonValue& operator[](const std::string& key) {
        if (!isObject()) { type = Type::Object; objVal.clear(); }
        return objVal[key];
    }
    const JsonValue& operator[](const std::string& key) const {
        static const JsonValue nullVal;
        if (!isObject()) return nullVal;
        auto it = objVal.find(key);
        return it != objVal.end() ? it->second : nullVal;
    }
    const JsonValue& operator[](size_t index) const {
        static const JsonValue nullVal;
        if (!isArray() || index >= arrVal.size()) return nullVal;
        return arrVal[index];
    }
    JsonValue& operator[](size_t index) {
        if (!isArray()) { type = Type::Array; arrVal.clear(); }
        if (index >= arrVal.size()) arrVal.resize(index + 1);
        return arrVal[index];
    }

    std::string getString(const std::string& key, const std::string& def = "") const {
        if (!contains(key)) return def;
        return (*this)[key].asString(def);
    }
    int getInt(const std::string& key, int def = 0) const {
        if (!contains(key)) return def;
        return (*this)[key].asInt(def);
    }
    bool getBool(const std::string& key, bool def = false) const {
        if (!contains(key)) return def;
        return (*this)[key].asBool(def);
    }

    // Serialization & Parsing
    std::string serialize(int indent = -1) const;
    static bool parse(const std::string& jsonStr, JsonValue& outValue, std::string& errorMsg);
};

#endif // SIMPLE_JSON_H

