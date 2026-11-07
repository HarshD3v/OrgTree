#include "../include/SimpleJson.h"
#include <cctype>
#include <iomanip>
#include <sstream>
#include <cmath>

namespace {
    // Escape string for JSON
    void escapeString(const std::string& s, std::ostream& os) {
        os << '"';
        for (unsigned char c : s) {
            switch (c) {
                case '"':  os << "\\\""; break;
                case '\\': os << "\\\\"; break;
                case '\b': os << "\\b";  break;
                case '\f': os << "\\f";  break;
                case '\n': os << "\\n";  break;
                case '\r': os << "\\r";  break;
                case '\t': os << "\\t";  break;
                default:
                    if (c < 32) {
                        os << "\\u" << std::hex << std::setw(4) << std::setfill('0') << static_cast<int>(c);
                    } else {
                        os << c;
                    }
                    break;
            }
        }
        os << '"';
    }

    void dumpInternal(const JsonValue& v, std::ostream& os, int indent, int currentIndent) {
        bool pretty = (indent >= 0);
        std::string indStr = pretty ? std::string(currentIndent, ' ') : "";
        std::string nextIndStr = pretty ? std::string(currentIndent + indent, ' ') : "";

        switch (v.getType()) {
            case JsonValue::Type::Null:
                os << "null";
                break;
            case JsonValue::Type::Boolean:
                os << (v.asBool() ? "true" : "false");
                break;
            case JsonValue::Type::Number: {
                double d = v.asDouble();
                if (std::floor(d) == d && !std::isinf(d) && std::abs(d) < 1e15) {
                    os << static_cast<long long>(d);
                } else {
                    os << d;
                }
                break;
            }
            case JsonValue::Type::String:
                escapeString(v.asString(), os);
                break;
            case JsonValue::Type::Array: {
                const auto& arr = v.asArray();
                if (arr.empty()) {
                    os << "[]";
                    break;
                }
                os << "[";
                if (pretty) os << "\n";
                for (size_t i = 0; i < arr.size(); ++i) {
                    if (pretty) os << nextIndStr;
                    dumpInternal(arr[i], os, indent, currentIndent + indent);
                    if (i + 1 < arr.size()) os << ",";
                    if (pretty) os << "\n";
                }
                if (pretty) os << indStr;
                os << "]";
                break;
            }
            case JsonValue::Type::Object: {
                const auto& obj = v.asObject();
                if (obj.empty()) {
                    os << "{}";
                    break;
                }
                os << "{";
                if (pretty) os << "\n";
                size_t count = 0;
                for (auto it = obj.begin(); it != obj.end(); ++it, ++count) {
                    if (pretty) os << nextIndStr;
                    escapeString(it->first, os);
                    os << (pretty ? ": " : ":");
                    dumpInternal(it->second, os, indent, currentIndent + indent);
                    if (count + 1 < obj.size()) os << ",";
                    if (pretty) os << "\n";
                }
                if (pretty) os << indStr;
                os << "}";
                break;
            }
        }
    }

    class JsonParser {
    private:
        const std::string& src;
        size_t pos{0};
        std::string error;

        void skipWhitespace() {
            while (pos < src.size() && (src[pos] == ' ' || src[pos] == '\t' || src[pos] == '\n' || src[pos] == '\r')) {
                pos++;
            }
        }

        char peek() {
            skipWhitespace();
            if (pos >= src.size()) return '\0';
            return src[pos];
        }

        char get() {
            skipWhitespace();
            if (pos >= src.size()) return '\0';
            return src[pos++];
        }

        bool match(const std::string& lit) {
            skipWhitespace();
            if (pos + lit.size() <= src.size() && src.compare(pos, lit.size(), lit) == 0) {
                pos += lit.size();
                return true;
            }
            return false;
        }

        bool parseString(std::string& out) {
            skipWhitespace();
            if (pos >= src.size() || src[pos] != '"') {
                error = "Expected opening quote for string";
                return false;
            }
            pos++; // consume opening quote
            out.clear();
            while (pos < src.size()) {
                char c = src[pos++];
                if (c == '"') {
                    return true;
                }
                if (c == '\\') {
                    if (pos >= src.size()) {
                        error = "Unexpected end of escape sequence in string";
                        return false;
                    }
                    char esc = src[pos++];
                    switch (esc) {
                        case '"':  out.push_back('"');  break;
                        case '\\': out.push_back('\\'); break;
                        case '/':  out.push_back('/');  break;
                        case 'b':  out.push_back('\b'); break;
                        case 'f':  out.push_back('\f'); break;
                        case 'n':  out.push_back('\n'); break;
                        case 'r':  out.push_back('\r'); break;
                        case 't':  out.push_back('\t'); break;
                        case 'u': {
                            // Basic 4-digit hex unicode skip / convert
                            if (pos + 4 <= src.size()) {
                                std::string hex = src.substr(pos, 4);
                                pos += 4;
                                unsigned int codepoint = 0;
                                std::stringstream ss;
                                ss << std::hex << hex;
                                ss >> codepoint;
                                if (codepoint <= 0x7F) {
                                    out.push_back(static_cast<char>(codepoint));
                                } else {
                                    out.push_back('?');
                                }
                            } else {
                                error = "Incomplete unicode escape";
                                return false;
                            }
                            break;
                        }
                        default:
                            out.push_back(esc);
                            break;
                    }
                } else {
                    out.push_back(c);
                }
            }
            error = "Unterminated string literal";
            return false;
        }

        bool parseNumber(JsonValue& val) {
            skipWhitespace();
            size_t start = pos;
            if (pos < src.size() && (src[pos] == '-' || src[pos] == '+')) pos++;
            bool hasDigits = false;
            while (pos < src.size() && std::isdigit(static_cast<unsigned char>(src[pos]))) {
                hasDigits = true;
                pos++;
            }
            if (pos < src.size() && src[pos] == '.') {
                pos++;
                while (pos < src.size() && std::isdigit(static_cast<unsigned char>(src[pos]))) {
                    hasDigits = true;
                    pos++;
                }
            }
            if (pos < src.size() && (src[pos] == 'e' || src[pos] == 'E')) {
                pos++;
                if (pos < src.size() && (src[pos] == '+' || src[pos] == '-')) pos++;
                while (pos < src.size() && std::isdigit(static_cast<unsigned char>(src[pos]))) {
                    hasDigits = true;
                    pos++;
                }
            }
            if (!hasDigits) {
                error = "Malformed number";
                return false;
            }
            std::string numSub = src.substr(start, pos - start);
            try {
                double d = std::stod(numSub);
                val = JsonValue(d);
                return true;
            } catch (...) {
                error = "Number conversion failed for: " + numSub;
                return false;
            }
        }

        bool parseArray(JsonValue& val) {
            get(); // consume '['
            val = JsonValue::array();
            if (peek() == ']') {
                get();
                return true;
            }
            while (true) {
                JsonValue elem;
                if (!parseValue(elem)) return false;
                val.push_back(std::move(elem));
                char next = peek();
                if (next == ',') {
                    get(); // consume comma
                } else if (next == ']') {
                    get(); // consume ']'
                    return true;
                } else {
                    error = "Expected ',' or ']' in array";
                    return false;
                }
            }
        }

        bool parseObject(JsonValue& val) {
            get(); // consume '{'
            val = JsonValue::object();
            if (peek() == '}') {
                get();
                return true;
            }
            while (true) {
                if (peek() != '"') {
                    error = "Expected string key in object";
                    return false;
                }
                std::string key;
                if (!parseString(key)) return false;
                if (get() != ':') {
                    error = "Expected ':' after object key";
                    return false;
                }
                JsonValue subVal;
                if (!parseValue(subVal)) return false;
                val[key] = std::move(subVal);
                char next = peek();
                if (next == ',') {
                    get();
                } else if (next == '}') {
                    get();
                    return true;
                } else {
                    error = "Expected ',' or '}' in object";
                    return false;
                }
            }
        }

    public:
        JsonParser(const std::string& input) : src(input) {}

        bool parseValue(JsonValue& val) {
            skipWhitespace();
            char c = peek();
            if (c == '\0') {
                error = "Unexpected end of input";
                return false;
            }
            if (c == 'n') {
                if (match("null")) { val = JsonValue(nullptr); return true; }
                error = "Expected 'null'";
                return false;
            }
            if (c == 't') {
                if (match("true")) { val = JsonValue(true); return true; }
                error = "Expected 'true'";
                return false;
            }
            if (c == 'f') {
                if (match("false")) { val = JsonValue(false); return true; }
                error = "Expected 'false'";
                return false;
            }
            if (c == '"') {
                std::string s;
                if (parseString(s)) {
                    val = JsonValue(std::move(s));
                    return true;
                }
                return false;
            }
            if (c == '[') {
                return parseArray(val);
            }
            if (c == '{') {
                return parseObject(val);
            }
            if (c == '-' || c == '+' || std::isdigit(static_cast<unsigned char>(c))) {
                return parseNumber(val);
            }
            error = std::string("Unexpected token '") + c + "'";
            return false;
        }

        const std::string& getError() const { return error; }
    };
}

std::string JsonValue::serialize(int indent) const {
    std::ostringstream ss;
    dumpInternal(*this, ss, indent, 0);
    return ss.str();
}

bool JsonValue::parse(const std::string& jsonStr, JsonValue& outValue, std::string& errorMsg) {
    JsonParser parser(jsonStr);
    if (!parser.parseValue(outValue)) {
        errorMsg = parser.getError();
        return false;
    }
    return true;
}

