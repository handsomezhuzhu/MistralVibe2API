import http from "node:http";

/** Keep mock responses out of the client's keep-alive pool. */
export function createMockServer(handler) {
  return http.createServer((req, res) => {
    res.setHeader("connection", "close");
    handler(req, res);
  });
}

/** Stop accepting connections before closing any sockets left by a test. */
export function stopServer(server) {
  return new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections?.();
  });
}
