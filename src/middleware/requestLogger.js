// Loggar varje förfrågan när svaret är skickat, till exempel:
// GET /rooms → 200 (12 ms)
export function requestLogger(req, res, next) {
  const start = performance.now();

  res.on("finish", () => {
    const ms = Math.round(performance.now() - start);
    console.log(`${req.method} ${req.originalUrl} → ${res.statusCode} (${ms} ms)`);
  });

  next();
}
