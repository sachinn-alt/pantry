/**
 * Measures request execution time in milliseconds and sets X-Response-Time
 * immediately before Express writes the HTTP response headers.
 */
export function requestTiming(_req, res, next) {
  const startNs = process.hrtime.bigint();
  const originalWriteHead = res.writeHead.bind(res);

  res.writeHead = (...args) => {
    const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
    if (!res.headersSent) {
      res.setHeader('X-Response-Time', `${elapsedMs.toFixed(2)}ms`);
    }
    return originalWriteHead(...args);
  };

  next();
}
