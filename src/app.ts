import express from "express";
import usersRouter from "./routes/users";
import plansRouter from "./routes/plans";

const app = express();

app.use(express.json());

// Health check
app.get("/health", (_req, res) => {
  res.json({ success: true, message: "WhatsReal Mobile API is running" });
});

// Routes
app.use("/api/users", usersRouter);
app.use("/api/plans", plansRouter);

// 404 fallback
app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

export default app;
