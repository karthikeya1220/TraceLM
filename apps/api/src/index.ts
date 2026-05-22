import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import chatRouter from "./routes/chat";
import analyticsRouter from "./routes/analytics";

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Health Check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "api" });
});

// Route Handlers
app.use("/api", chatRouter);
app.use("/api/analytics", analyticsRouter);

const server = app.listen(port, () => {
  console.log(`[API] Server running on port ${port}`);
});

// Graceful Shutdown
const shutdown = () => {
  console.log("[API] Shutting down gracefully...");
  server.close(() => {
    console.log("[API] Server closed.");
    process.exit(0);
  });
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
