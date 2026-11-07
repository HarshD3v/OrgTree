#include "../include/HttpServer.h"
#include <iostream>
#include <sstream>
#include <algorithm>
#include <cctype>

#ifdef _WIN32
#include <winsock2.h>
#include <ws2tcpip.h>
#ifdef _MSC_VER
#pragma comment(lib, "ws2_32.lib")
#endif
#else
#include <sys/socket.h>
#include <netinet/in.h>
#include <unistd.h>
#define SOCKET int
#define INVALID_SOCKET -1
#define SOCKET_ERROR -1
#define closesocket close
#endif

namespace {
    std::vector<std::string> splitPath(const std::string& path) {
        std::vector<std::string> segments;
        std::stringstream ss(path);
        std::string item;
        while (std::getline(ss, item, '/')) {
            if (!item.empty()) {
                segments.push_back(item);
            }
        }
        return segments;
    }

    std::string toLower(std::string s) {
        std::transform(s.begin(), s.end(), s.begin(), [](unsigned char c) { return std::tolower(c); });
        return s;
    }

    std::string urlDecode(const std::string& in) {
        std::string out;
        out.reserve(in.size());
        for (size_t i = 0; i < in.size(); ++i) {
            if (in[i] == '%') {
                if (i + 2 < in.size()) {
                    int val = 0;
                    std::stringstream ss;
                    ss << std::hex << in.substr(i + 1, 2);
                    ss >> val;
                    out += static_cast<char>(val);
                    i += 2;
                }
            } else if (in[i] == '+') {
                out += ' ';
            } else {
                out += in[i];
            }
        }
        return out;
    }
}

std::string HttpRequest::getHeader(const std::string& key, const std::string& def) const {
    std::string k = toLower(key);
    auto it = headers.find(k);
    if (it != headers.end()) return it->second;
    return def;
}

void HttpResponse::setStatus(int code, std::string text) {
    statusCode = code;
    if (text.empty()) {
        switch (code) {
            case 200: statusText = "OK"; break;
            case 201: statusText = "Created"; break;
            case 204: statusText = "No Content"; break;
            case 400: statusText = "Bad Request"; break;
            case 404: statusText = "Not Found"; break;
            case 409: statusText = "Conflict"; break;
            case 500: statusText = "Internal Server Error"; break;
            default:  statusText = "Response"; break;
        }
    } else {
        statusText = std::move(text);
    }
}

void HttpResponse::setJson(std::string jsonBody, int code) {
    setStatus(code);
    contentType = "application/json";
    body = std::move(jsonBody);
}

void HttpResponse::setError(int code, const std::string& errorMessage) {
    setStatus(code);
    contentType = "application/json";
    body = "{\"error\":true,\"statusCode\":" + std::to_string(code) +
           ",\"message\":\"" + errorMessage + "\"}";
}

std::string HttpResponse::serialize() const {
    std::ostringstream ss;
    ss << "HTTP/1.1 " << statusCode << " " << statusText << "\r\n";
    ss << "Content-Type: " << contentType << "\r\n";
    ss << "Content-Length: " << body.size() << "\r\n";
    ss << "Access-Control-Allow-Origin: *\r\n";
    ss << "Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS\r\n";
    ss << "Access-Control-Allow-Headers: Content-Type, Authorization, Accept\r\n";
    ss << "Connection: close\r\n";

    for (const auto& h : headers) {
        ss << h.first << ": " << h.second << "\r\n";
    }

    ss << "\r\n" << body;
    return ss.str();
}

HttpServer::HttpServer(int listenPort) : port(listenPort) {}

HttpServer::~HttpServer() {
    stop();
}

void HttpServer::get(const std::string& path, HttpHandler handler) {
    std::lock_guard<std::mutex> lock(routesMutex);
    routes.push_back({"GET", path, splitPath(path), std::move(handler)});
}

void HttpServer::post(const std::string& path, HttpHandler handler) {
    std::lock_guard<std::mutex> lock(routesMutex);
    routes.push_back({"POST", path, splitPath(path), std::move(handler)});
}

void HttpServer::put(const std::string& path, HttpHandler handler) {
    std::lock_guard<std::mutex> lock(routesMutex);
    routes.push_back({"PUT", path, splitPath(path), std::move(handler)});
}

void HttpServer::del(const std::string& path, HttpHandler handler) {
    std::lock_guard<std::mutex> lock(routesMutex);
    routes.push_back({"DELETE", path, splitPath(path), std::move(handler)});
}

bool HttpServer::matchRoute(const Route& route, const std::string& method, const std::string& path, std::unordered_map<std::string, std::string>& outParams) const {
    if (route.method != method) return false;

    auto reqSegments = splitPath(path);
    if (reqSegments.size() != route.pathSegments.size()) return false;

    outParams.clear();
    for (size_t i = 0; i < route.pathSegments.size(); ++i) {
        const std::string& rSeg = route.pathSegments[i];
        const std::string& qSeg = reqSegments[i];

        if (!rSeg.empty() && rSeg[0] == ':') {
            outParams[rSeg.substr(1)] = urlDecode(qSeg);
        } else if (rSeg != qSeg) {
            return false;
        }
    }
    return true;
}

bool HttpServer::start() {
    if (running.load()) return true;

#ifdef _WIN32
    WSADATA wsaData;
    if (WSAStartup(MAKEWORD(2, 2), &wsaData) != 0) {
        std::cerr << "WSAStartup failed." << std::endl;
        return false;
    }
#endif

    SOCKET sock = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
    if (sock == INVALID_SOCKET) {
        std::cerr << "Failed to create socket." << std::endl;
#ifdef _WIN32
        WSACleanup();
#endif
        return false;
    }

    // Set SO_REUSEADDR
    int opt = 1;
    setsockopt(sock, SOL_SOCKET, SO_REUSEADDR, reinterpret_cast<const char*>(&opt), sizeof(opt));

    sockaddr_in addr;
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = htonl(INADDR_ANY);
    addr.sin_port = htons(static_cast<u_short>(port));

    if (bind(sock, reinterpret_cast<sockaddr*>(&addr), sizeof(addr)) == SOCKET_ERROR) {
        std::cerr << "Bind failed on port " << port << std::endl;
        closesocket(sock);
#ifdef _WIN32
        WSACleanup();
#endif
        return false;
    }

    if (listen(sock, SOMAXCONN) == SOCKET_ERROR) {
        std::cerr << "Listen failed on port " << port << std::endl;
        closesocket(sock);
#ifdef _WIN32
        WSACleanup();
#endif
        return false;
    }

    serverSocket = static_cast<uintptr_t>(sock);
    running = true;

    listenerThread = std::thread(&HttpServer::listenLoop, this);
    return true;
}

void HttpServer::stop() {
    if (!running.exchange(false)) return;

    if (serverSocket != static_cast<uintptr_t>(~0)) {
        closesocket(static_cast<SOCKET>(serverSocket));
        serverSocket = static_cast<uintptr_t>(~0);
    }

    if (listenerThread.joinable()) {
        listenerThread.join();
    }

#ifdef _WIN32
    WSACleanup();
#endif
}

void HttpServer::listenLoop() {
    while (running.load()) {
        sockaddr_in clientAddr;
        int clientLen = sizeof(clientAddr);
        SOCKET clientSock = accept(static_cast<SOCKET>(serverSocket), reinterpret_cast<sockaddr*>(&clientAddr), &clientLen);

        if (clientSock == INVALID_SOCKET) {
            if (!running.load()) break;
            continue;
        }

        std::thread([this, clientSock]() {
            handleClient(static_cast<uintptr_t>(clientSock));
        }).detach();
    }
}

void HttpServer::handleClient(uintptr_t clientSockVal) {
    SOCKET clientSock = static_cast<SOCKET>(clientSockVal);

    std::string rawData;
    char buffer[4096];
    int bytesRead = 0;
    bool headersComplete = false;
    size_t contentLength = 0;
    size_t headerEndPos = std::string::npos;

    // Read initial data (headers)
    while ((bytesRead = recv(clientSock, buffer, sizeof(buffer), 0)) > 0) {
        rawData.append(buffer, bytesRead);
        headerEndPos = rawData.find("\r\n\r\n");
        if (headerEndPos != std::string::npos) {
            headersComplete = true;
            break;
        }
    }

    if (!headersComplete) {
        closesocket(clientSock);
        return;
    }

    // Parse request line and headers
    std::string headerPart = rawData.substr(0, headerEndPos);
    std::string initialBody = rawData.substr(headerEndPos + 4);

    std::istringstream stream(headerPart);
    std::string requestLine;
    if (!std::getline(stream, requestLine)) {
        closesocket(clientSock);
        return;
    }

    if (!requestLine.empty() && requestLine.back() == '\r') requestLine.pop_back();

    std::istringstream reqLineStream(requestLine);
    HttpRequest req;
    std::string rawUrl;
    reqLineStream >> req.method >> rawUrl;

    // Split URL and Query
    size_t qmark = rawUrl.find('?');
    if (qmark != std::string::npos) {
        req.path = rawUrl.substr(0, qmark);
        req.rawQuery = rawUrl.substr(qmark + 1);

        // Parse query params
        std::stringstream qs(req.rawQuery);
        std::string pair;
        while (std::getline(qs, pair, '&')) {
            size_t eq = pair.find('=');
            if (eq != std::string::npos) {
                std::string k = urlDecode(pair.substr(0, eq));
                std::string v = urlDecode(pair.substr(eq + 1));
                req.query[k] = v;
            } else if (!pair.empty()) {
                req.query[urlDecode(pair)] = "";
            }
        }
    } else {
        req.path = rawUrl;
    }

    // Parse headers
    std::string line;
    while (std::getline(stream, line)) {
        if (!line.empty() && line.back() == '\r') line.pop_back();
        size_t colon = line.find(':');
        if (colon != std::string::npos) {
            std::string key = toLower(line.substr(0, colon));
            std::string val = line.substr(colon + 1);
            size_t start = val.find_first_not_of(" \t");
            if (start != std::string::npos) val = val.substr(start);
            req.headers[key] = val;
            if (key == "content-length") {
                try { contentLength = std::stoull(val); } catch (...) {}
            }
        }
    }

    // Read remaining body if required
    req.body = initialBody;
    while (req.body.size() < contentLength) {
        bytesRead = recv(clientSock, buffer, sizeof(buffer), 0);
        if (bytesRead <= 0) break;
        req.body.append(buffer, bytesRead);
    }

    HttpResponse res;

    // Handle OPTIONS Preflight for CORS
    if (req.method == "OPTIONS") {
        res.setStatus(204, "No Content");
        res.body = "";
    } else {
        // Match route
        bool matched = false;
        HttpHandler matchedHandler;
        std::unordered_map<std::string, std::string> routeParams;

        {
            std::lock_guard<std::mutex> lock(routesMutex);
            for (const auto& route : routes) {
                if (matchRoute(route, req.method, req.path, routeParams)) {
                    matched = true;
                    matchedHandler = route.handler;
                    req.params = std::move(routeParams);
                    break;
                }
            }
        }

        if (matched) {
            try {
                matchedHandler(req, res);
            } catch (const std::exception& e) {
                res.setError(500, std::string("Internal Server Exception: ") + e.what());
            } catch (...) {
                res.setError(500, "Unknown Server Exception occurred.");
            }
        } else {
            res.setError(404, "Endpoint not found: " + req.method + " " + req.path);
        }
    }

    std::string responseBytes = res.serialize();
    send(clientSock, responseBytes.c_str(), static_cast<int>(responseBytes.size()), 0);
    closesocket(clientSock);
}
