/**
 * A local mock server: stops accepting on close(), and leaves no keep-alive
 * socket behind, so the next test's mock on the same port never inherits a
 * connection from this one.
 *
 * Why: the suites put every mock on one port per test, and a client pool (fetch)
 * keeps an idle keep-alive socket after the last response. Under node:test that
 * socket can still be picked for the next request — sometimes served by the
 * new listener, sometimes vanishing as ECONNRESET — which showed up as a
 * missing billing request in one test and a "fetch failed" in another. Telling
 * clients not to keep the socket makes each test's server independent.
 */
import http from "node:http";

/**
 * Mirror of http.createServer that marks every response `Connection: close`
 * and tracks its sockets, so {@link stopServer} can also drop the ones already
 * idle.
 */
export function createMockServer(handler) {
  const sockets = new Set();
  const server = http.createServer((req, res) => {
    res.setHeader("connection", "close");
    handler(req, res);
  });
  server.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
  });
  server.destroySockets = () => {
    for (const socket of sockets) socket.destroy();
    sockets.clear();
  };
  return server;
}

/** Close a mock and drop whatever sockets are still open on it. */
export function stopServer(server) {
  if (typeof server.destroySockets === "function") server.destroySockets();
  return new Promise((resolve) => server.close(() => resolve()));
}
