/**
 * Bind a test mock to a loopback port fetch() accepts.
 *
 * A random ephemeral pick can land on a port fetch refuses as unsafe (6566,
 * 6665-6669, 6679, 6697, 10080, ...): fetch then throws "bad port" with no
 * server involved, which turns into a flake across the whole suite. Walking up
 * from a base free of such ports keeps every mock reachable.
 *
 * Use each port only once per test process so fetch cannot pick an idle
 * socket from an earlier server listening on the same address.
 */
const attemptedPorts = new Set();

export function listenLocal(server, base = 20000) {
  return new Promise((resolve, reject) => {
    const tryPort = (candidate, left) => {
      while (attemptedPorts.has(candidate)) candidate++;
      attemptedPorts.add(candidate);
      const onError = (error) => {
        server.removeListener("listening", onListening);
        if (left > 0 && (error.code === "EADDRINUSE" || error.code === "EACCES")) {
          return tryPort(candidate + 1, left - 1);
        }
        reject(error);
      };
      const onListening = () => {
        server.removeListener("error", onError);
        resolve(server.address().port);
      };
      server.once("error", onError);
      server.once("listening", onListening);
      server.listen(candidate, "127.0.0.1");
    };
    tryPort(base, 200);
  });
}
