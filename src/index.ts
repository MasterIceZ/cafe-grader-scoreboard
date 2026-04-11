import "dotenv/config";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import express, { type Express, type Request, type Response } from "express";
import { env } from "./env.js";
import { fetchScores, invalidateSession } from "./auth.js";

const app: Express = express();

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, "..", "public");

let cachedScores: unknown = null;
let lastFetchTime: Date | null = null;
let fetchError: string | null = null;
let isFetching = false;

async function refresh(): Promise<void> {
  if (isFetching) return;
  isFetching = true;
  try {
    cachedScores = await fetchScores();
    lastFetchTime = new Date();
    fetchError = null;
    console.log(`Refreshed at ${lastFetchTime.toISOString()}`);
  } catch (err) {
    fetchError = (err as Error).message;
    invalidateSession();
    console.error("Refresh failed:", fetchError);
  } finally {
    isFetching = false;
  }
}

app.get("/api/scores", async (req: Request, res: Response) => {
  if (!cachedScores && !isFetching) await refresh();
  if (!cachedScores) {
    res.status(503).json({ error: fetchError ?? "Not ready" });
    return;
  }
  res.json({
    scores: cachedScores,
    lastFetchTime: lastFetchTime?.toISOString(),
    refreshInterval: env.REFRESH_INTERVAL,
  });
});

app.post("/api/refresh", (_req: Request, res: Response) => {
  void refresh();
  res.json({ ok: true });
});

app.get("/problem/:problemId", (_req: Request, res: Response) => {
  res.sendFile(join(publicDir, "index.html"));
});

app.use(express.static(publicDir));

app.listen(env.PORT, () => {
  console.log(`Scoreboard at http://localhost:${env.PORT}`);
  void refresh();
  setInterval(() => void refresh(), env.REFRESH_INTERVAL * 1000);
});
