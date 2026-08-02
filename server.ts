import express from "express";
import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

function registerRoutes(dir: string, prefix: string): void {
  const entries = readdirSync(dir);
  for (const entry of entries) {
    const full = path.join(dir, entry);
    const stat = statSync(full);

    if (stat.isDirectory()) {
      const segment = entry.startsWith("[") && entry.endsWith("]")
        ? `:${entry.slice(1, -1)}`
        : entry;
      registerRoutes(full, `${prefix}/${segment}`);
    } else if (entry.endsWith(".ts")) {
      const name = entry.slice(0, -3);
      const segment =
        name === "index"
          ? ""
          : name.startsWith("[") && name.endsWith("]")
            ? `/:${name.slice(1, -1)}`
            : `/${name}`;
      const routePath = `${prefix}${segment}`;
      const moduleUrl = pathToFileURL(full).href;

      app.all(`/api${routePath}`, async (req, res, next) => {
        try {
          const mod = await import(moduleUrl);
          if (typeof mod.default !== "function") {
            res.status(404).json({ error: "Handler not found." });
            return;
          }
          await mod.default(req, res);
        } catch (err) {
          next(err);
        }
      });
    }
  }
}

registerRoutes(path.join(__dirname, "api"), "");

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("API error:", err);
  res.status(500).json({ error: "Internal server error." });
});

const PORT = Number(process.env.API_PORT || 3001);
app.listen(PORT, () => {
  console.log(`Storytold API running on http://localhost:${PORT}`);
});
