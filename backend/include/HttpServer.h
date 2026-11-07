#ifndef HTTP_SERVER_H
#define HTTP_SERVER_H

#include <string>
#include <unordered_map>
#include <functional>
#include <vector>
#include <thread>
#include <atomic>
#include <mutex>

/**
 * @brief HTTP Request representation.
 */
struct HttpRequest {
    std::string method;
    std::string path;
    std::string rawQuery;
    std::string body;
    std::unordered_map<std::string, std::string> headers;
    std::unordered_map<std::string, std::string> query;
    std::unordered_map<std::string, std::string> params;

    std::string getHeader(const std::string& key, const std::string& def = "") const;
};

/**
 * @brief HTTP Response representation.
 */
struct HttpResponse {
    int statusCode{200};
    std::string statusText{"OK"};
    std::string contentType{"application/json"};
    std::string body;
    std::unordered_map<std::string, std::string> headers;

    void setStatus(int code, std::string text = "");
    void setJson(std::string jsonBody, int code = 200);
    void setError(int code, const std::string& errorMessage);
    std::string serialize() const;
};

using HttpHandler = std::function<void(const HttpRequest& req, HttpResponse& res)>;

struct Route {
    std::string method;
    std::string pathPattern;
    std::vector<std::string> pathSegments;
    HttpHandler handler;
};

/**
 * @brief Lightweight, multi-threaded C++ HTTP/1.1 REST Server.
 * Backed by native WinSock2 on Windows with zero external framework dependencies.
 */
class HttpServer {
private:
    int port{8080};
    std::atomic<bool> running{false};
    std::thread listenerThread;
    uintptr_t serverSocket{static_cast<uintptr_t>(~0)}; // INVALID_SOCKET
    std::vector<Route> routes;
    std::mutex routesMutex;

    void listenLoop();
    void handleClient(uintptr_t clientSocket);
    bool matchRoute(const Route& route, const std::string& method, const std::string& path, std::unordered_map<std::string, std::string>& outParams) const;

public:
    explicit HttpServer(int listenPort = 8080);
    ~HttpServer();

    // Route registration
    void get(const std::string& path, HttpHandler handler);
    void post(const std::string& path, HttpHandler handler);
    void put(const std::string& path, HttpHandler handler);
    void del(const std::string& path, HttpHandler handler);

    // Lifecycle
    bool start();
    void stop();
    bool isRunning() const noexcept { return running.load(); }
    int getPort() const noexcept { return port; }
};

#endif // HTTP_SERVER_H
