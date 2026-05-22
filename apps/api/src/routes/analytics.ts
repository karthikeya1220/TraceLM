import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const router = Router();

// Helper to determine starting timestamp based on period
function getSinceDate(period: string): Date {
  const since = new Date();
  if (period === "7d") {
    since.setDate(since.getDate() - 7);
  } else if (period === "30d") {
    since.setDate(since.getDate() - 30);
  } else {
    // Default to 24h
    since.setHours(since.getHours() - 24);
  }
  return since;
}

// GET /api/analytics/summary
router.get("/summary", async (req, res) => {
  try {
    const period = (req.query.period as string) || "24h";
    const since = getSinceDate(period);

    // Get message count
    const totalMessages = await prisma.message.count({
      where: {
        createdAt: { gte: since },
      },
    });

    // Get aggregated log metrics
    const logAggregates = await prisma.inferenceLog.aggregate({
      where: {
        createdAt: { gte: since },
      },
      _sum: {
        totalTokens: true,
      },
      _avg: {
        latencyMs: true,
      },
      _count: {
        id: true,
      },
    });

    const totalRequests = logAggregates._count.id || 0;
    const totalTokens = logAggregates._sum.totalTokens || 0;
    const averageLatency = logAggregates._avg.latencyMs || 0;

    // Calculate error rate
    const errorCount = await prisma.inferenceLog.count({
      where: {
        createdAt: { gte: since },
        status: { not: "success" },
      },
    });
    const errorRate = totalRequests > 0 ? (errorCount / totalRequests) * 100 : 0;

    // Get unique providers list
    const providerGroups = await prisma.inferenceLog.groupBy({
      by: ["provider"],
      where: {
        createdAt: { gte: since },
      },
    });
    const uniqueProviders = providerGroups.map((g) => g.provider);

    res.json({
      totalMessages,
      totalTokens,
      averageLatency: parseFloat(averageLatency.toFixed(2)),
      errorRate: parseFloat(errorRate.toFixed(2)),
      uniqueProviders,
    });
  } catch (error) {
    console.error("[API] Analytics summary query error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/analytics/latency
router.get("/latency", async (req, res) => {
  try {
    const period = (req.query.period as string) || "24h";
    const since = getSinceDate(period);

    const logs = await prisma.inferenceLog.findMany({
      where: {
        createdAt: { gte: since },
      },
      orderBy: {
        createdAt: "asc",
      },
      select: {
        createdAt: true,
        latencyMs: true,
        provider: true,
      },
      take: 200, // safety limit to prevent slow loads
    });

    const latencyData = logs.map((log) => ({
      timestamp: log.createdAt.toISOString(),
      latency_ms: log.latencyMs,
      provider: log.provider,
    }));

    res.json(latencyData);
  } catch (error) {
    console.error("[API] Analytics latency query error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/analytics/tokens
router.get("/tokens", async (req, res) => {
  try {
    const period = (req.query.period as string) || "24h";
    const since = getSinceDate(period);

    // Group total tokens by model
    const byModelRaw = await prisma.inferenceLog.groupBy({
      by: ["model"],
      where: {
        createdAt: { gte: since },
      },
      _sum: {
        totalTokens: true,
      },
    });

    // Group total tokens by provider
    const byProviderRaw = await prisma.inferenceLog.groupBy({
      by: ["provider"],
      where: {
        createdAt: { gte: since },
      },
      _sum: {
        totalTokens: true,
      },
    });

    const byModel = byModelRaw
      .map((item) => ({
        model: item.model,
        count: item._sum.totalTokens || 0,
      }))
      .sort((a, b) => b.count - a.count);

    const byProvider = byProviderRaw
      .map((item) => ({
        provider: item.provider,
        count: item._sum.totalTokens || 0,
      }))
      .sort((a, b) => b.count - a.count);

    res.json({
      byModel,
      byProvider,
    });
  } catch (error) {
    console.error("[API] Analytics tokens query error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
