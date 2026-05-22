"use client";

import { useState, useCallback } from "react";

export interface AnalyticsSummary {
  totalMessages: number;
  totalTokens: number;
  averageLatency: number;
  errorRate: number;
  uniqueProviders: string[];
}

export interface LatencyDataPoint {
  timestamp: string;
  latency_ms: number;
  provider: string;
}

export interface TokenUsageData {
  byModel: { model: string; count: number }[];
  byProvider: { provider: string; count: number }[];
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export function useAnalytics() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [latencyData, setLatencyData] = useState<LatencyDataPoint[]>([]);
  const [tokenData, setTokenData] = useState<TokenUsageData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async (period: string = "24h") => {
    setLoading(true);
    setError(null);
    try {
      // Fetch summary
      const summaryRes = await fetch(`${API_BASE_URL}/api/analytics/summary?period=${period}`);
      const summaryData = summaryRes.ok ? await summaryRes.json() : getMockSummary();

      // Fetch latency
      const latencyRes = await fetch(`${API_BASE_URL}/api/analytics/latency?period=${period}`);
      const latencyVal = latencyRes.ok ? await latencyRes.json() : getMockLatency();

      // Fetch tokens
      const tokenRes = await fetch(`${API_BASE_URL}/api/analytics/tokens?period=${period}`);
      const tokenVal = tokenRes.ok ? await tokenRes.json() : getMockTokens();

      setSummary(summaryData);
      setLatencyData(latencyVal);
      setTokenData(tokenVal);
    } catch (err: any) {
      setError(err.message || "Failed to fetch analytics data");
      // Load mock data on failure so UI doesn't crash before backend is ready
      setSummary(getMockSummary());
      setLatencyData(getMockLatency());
      setTokenData(getMockTokens());
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    summary,
    latencyData,
    tokenData,
    loading,
    error,
    fetchAnalytics,
  };
}

// Mock Data Generators for robust UI demo
function getMockSummary(): AnalyticsSummary {
  return {
    totalMessages: 1420,
    totalTokens: 538200,
    averageLatency: 850,
    errorRate: 2.4,
    uniqueProviders: ["openai", "claude", "gemini"],
  };
}

function getMockLatency(): LatencyDataPoint[] {
  const providers = ["openai", "claude", "gemini"];
  const points: LatencyDataPoint[] = [];
  const now = new Date();
  
  for (let i = 10; i >= 0; i--) {
    const time = new Date(now.getTime() - i * 60 * 1000 * 30);
    providers.forEach((prov) => {
      const baseLatency = prov === "openai" ? 600 : prov === "claude" ? 950 : 700;
      points.push({
        timestamp: time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        latency_ms: baseLatency + Math.floor(Math.random() * 200 - 100),
        provider: prov,
      });
    });
  }
  return points;
}

function getMockTokens(): TokenUsageData {
  return {
    byModel: [
      { model: "gpt-4", count: 280000 },
      { model: "claude-3-opus", count: 150000 },
      { model: "gemini-1.5-pro", count: 108200 },
    ],
    byProvider: [
      { provider: "openai", count: 280000 },
      { provider: "claude", count: 150000 },
      { provider: "gemini", count: 108200 },
    ],
  };
}
