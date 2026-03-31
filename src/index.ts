import "./instrumentation.ts";
import express from "express";
import { logs, SeverityNumber } from "@opentelemetry/api-logs";
import { encode } from "./encode.ts";

const app = express();
const PORT = 3000;
const logger = logs.getLogger("url-shortener");

app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    const severity = res.statusCode >= 400 ? SeverityNumber.WARN : SeverityNumber.INFO;
    logger.emit({
      severityNumber: severity,
      body: `${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`,
      attributes: {
        "http.method": req.method,
        "http.route": req.route?.path ?? req.originalUrl,
        "http.status_code": res.statusCode,
        "http.duration_ms": duration,
      },
    });
  });
  next();
});

const db = new Map<string, string>();
let nextId = 1;

// Write path: create a short URL
app.post("/urls", (req, res) => {
  const { url, shortCode }: { url: string; shortCode?: string } = req.body;

  // Validate URL
  try {
    new URL(url);
  } catch {
    res.status(400).json({ error: "Invalid URL" });
    return;
  }

  // Custom short code path
  if (shortCode) {
    if (db.has(shortCode)) {
      res.status(409).json({ error: "Short code already taken" });
      return;
    }
    db.set(shortCode, url);
    res.status(201).json({ shortCode, shortUrl: `http://localhost:${PORT}/${shortCode}` });
    return;
  }

  // Generated short code path
  const code = encode(nextId++);
  db.set(code, url);
  res.status(201).json({ shortCode: code, shortUrl: `http://localhost:${PORT}/${code}` });
});

// Read path: redirect to the long URL
app.get("/:shortCode", (req, res) => {
  const longUrl = db.get(req.params.shortCode);
  if (!longUrl) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.redirect(longUrl);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
