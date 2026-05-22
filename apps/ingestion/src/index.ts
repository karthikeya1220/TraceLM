import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { handleIngest } from "./handlers/ingest";

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "ingestion" });
});

// Ingestion endpoint
app.post("/ingest", handleIngest);

const server = app.listen(port, () => {
  console.log(`[Ingestion] Service running on port ${port}`);
});

// Graceful shutdown
const shutdown = () => {
  console.log("[Ingestion] Shutting down gracefully...");
  server.close(() => {
    console.log("[Ingestion] Service closed.");
    process.exit(0);
  });
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
