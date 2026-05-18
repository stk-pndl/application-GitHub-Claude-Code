import cors from "cors";
import express from "express";
import { authRouter } from "./routes/auth.js";
import { mixesRouter } from "./routes/mixes.js";
import { ordersRouter } from "./routes/orders.js";
import { projectsRouter } from "./routes/projects.js";
import { scheduleRouter } from "./routes/schedule.js";
import { trucksRouter } from "./routes/trucks.js";

const app = express();
const PORT = Number(process.env.PORT ?? 4000);

app.use(
  cors({ origin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173" }),
);
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRouter);
app.use("/api/projects", projectsRouter);
app.use("/api/mixes", mixesRouter);
app.use("/api/trucks", trucksRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/schedule", scheduleRouter);

// Centralised error handler.
app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _next: express.NextFunction,
  ) => {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  },
);

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});
