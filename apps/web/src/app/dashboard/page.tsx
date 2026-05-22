"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useAnalytics, LatencyDataPoint } from "../../hooks/useAnalytics";
import { useConversations } from "../../hooks/useConversations";
import { ConversationSidebar } from "../../components/ConversationSidebar";
import { 
  BarChart3, 
  Clock, 
  Cpu, 
  AlertTriangle, 
  MessageSquare, 
  Coins,
  Activity, 
  RefreshCw,
  ArrowLeft,
  Server
} from "lucide-react";
import Link from "next/link";

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Read and sync period from URL
  const queryPeriod = searchParams.get("period") || "24h";
  const [period, setPeriod] = useState<string>(queryPeriod);

  const {
    conversations,
    loading: conversationsLoading,
    fetchConversations,
    deleteConversation,
  } = useConversations();

  const {
    summary,
    latencyData,
    tokenData,
    loading: analyticsLoading,
    error: analyticsError,
    fetchAnalytics,
  } = useAnalytics();

  // Hover state for SVG chart tooltips
  const [hoveredPoint, setHoveredPoint] = useState<{
    x: number;
    y: number;
    timestamp: string;
    latency_ms: number;
    provider: string;
  } | null>(null);

  // Load sidebar conversations
  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Load analytics whenever period changes
  useEffect(() => {
    fetchAnalytics(period);
  }, [period, fetchAnalytics]);

  const handlePeriodChange = (newPeriod: string) => {
    setPeriod(newPeriod);
    router.push(`/dashboard?period=${newPeriod}`);
  };

  const handleSelectConversation = (id: string) => {
    router.push(`/?id=${id}`);
  };

  const handleNewConversation = () => {
    router.push("/");
  };

  const handleDeleteConversation = async (id: string) => {
    await deleteConversation(id);
  };

  // SVG Latency Chart Math
  const drawChart = () => {
    if (!latencyData || latencyData.length === 0) return null;

    const width = 650;
    const height = 300;
    const paddingX = 60;
    const paddingY = 40;
    const chartWidth = width - paddingX * 2;
    const chartHeight = height - paddingY * 2;

    // Group by provider
    const grouped: { [key: string]: LatencyDataPoint[] } = {};
    latencyData.forEach((pt) => {
      const prov = pt.provider || "unknown";
      if (!grouped[prov]) {
        grouped[prov] = [];
      }
      grouped[prov].push(pt);
    });

    const uniqueTimestamps = Array.from(new Set(latencyData.map((d) => d.timestamp))).sort();
    const latencies = latencyData.map((d) => d.latency_ms);
    const maxLat = Math.max(...latencies, 1000) * 1.1; // Add 10% buffer
    const minLat = 0;

    const getX = (timestamp: string) => {
      const index = uniqueTimestamps.indexOf(timestamp);
      if (uniqueTimestamps.length <= 1) return paddingX + chartWidth / 2;
      return paddingX + (index / (uniqueTimestamps.length - 1)) * chartWidth;
    };

    const getY = (val: number) => {
      return chartHeight + paddingY - ((val - minLat) / (maxLat - minLat)) * chartHeight;
    };

    // Colors mapping
    const colors: { [key: string]: { stroke: string; fill: string; glow: string } } = {
      openai: { stroke: "#10b981", fill: "#059669", glow: "rgba(16,185,129,0.15)" }, // Emerald
      claude: { stroke: "#f97316", fill: "#ea580c", glow: "rgba(249,115,22,0.15)" }, // Orange
      gemini: { stroke: "#6366f1", fill: "#4f46e5", glow: "rgba(99,102,241,0.15)" }, // Indigo
      unknown: { stroke: "#a1a1aa", fill: "#71717a", glow: "rgba(161,161,170,0.15)" }
    };

    // Grid lines Y values (5 horizontal grid lines)
    const gridYLines = [0, 0.25, 0.5, 0.75, 1];

    return (
      <div className="relative w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
          {/* SVG Definitions for gradients */}
          <defs>
            <linearGradient id="grad-openai" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.25"/>
              <stop offset="100%" stopColor="#10b981" stopOpacity="0"/>
            </linearGradient>
            <linearGradient id="grad-claude" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f97316" stopOpacity="0.25"/>
              <stop offset="100%" stopColor="#f97316" stopOpacity="0"/>
            </linearGradient>
            <linearGradient id="grad-gemini" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.25"/>
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0"/>
            </linearGradient>
            <linearGradient id="grad-unknown" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#a1a1aa" stopOpacity="0.25"/>
              <stop offset="100%" stopColor="#a1a1aa" stopOpacity="0"/>
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines */}
          {gridYLines.map((ratio, idx) => {
            const yVal = minLat + ratio * (maxLat - minLat);
            const yPos = getY(yVal);
            return (
              <g key={idx}>
                <line
                  x1={paddingX}
                  y1={yPos}
                  x2={width - paddingX}
                  y2={yPos}
                  stroke="#27272a"
                  strokeWidth={1}
                  strokeDasharray={idx === 0 ? "0" : "4 4"}
                />
                <text
                  x={paddingX - 10}
                  y={yPos + 4}
                  fill="#71717a"
                  fontSize={10}
                  textAnchor="end"
                  className="font-mono"
                >
                  {Math.round(yVal)}ms
                </text>
              </g>
            );
          })}

          {/* X Axis Timestamps Labels (Show max 5-6 to avoid overcrowding) */}
          {uniqueTimestamps.map((ts, idx) => {
            const step = Math.max(1, Math.floor(uniqueTimestamps.length / 5));
            if (idx % step !== 0 && idx !== uniqueTimestamps.length - 1) return null;
            const xPos = getX(ts);
            return (
              <text
                key={idx}
                x={xPos}
                y={height - paddingY + 20}
                fill="#71717a"
                fontSize={9}
                textAnchor="middle"
                className="font-mono"
              >
                {ts}
              </text>
            );
          })}

          {/* Line paths & points */}
          {Object.entries(grouped).map(([provider, pts]) => {
            const providerKey = colors[provider] ? provider : "unknown";
            const colorScheme = colors[providerKey];

            // Sort points by chronological order
            const sortedPts = [...pts].sort(
              (a, b) => uniqueTimestamps.indexOf(a.timestamp) - uniqueTimestamps.indexOf(b.timestamp)
            );

            if (sortedPts.length === 0) return null;

            // Generate Path
            const pathD = sortedPts.reduce((acc, pt, idx) => {
              const x = getX(pt.timestamp);
              const y = getY(pt.latency_ms);
              return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
            }, "");

            const firstX = getX(sortedPts[0].timestamp);
            const lastX = getX(sortedPts[sortedPts.length - 1].timestamp);
            const bottomY = chartHeight + paddingY;
            const areaD = `${pathD} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;

            return (
              <g key={provider}>
                {/* Glowing area fill under the line path */}
                <path
                  d={areaD}
                  fill={`url(#grad-${providerKey})`}
                  stroke="none"
                />
                {/* Under-glow line path (thicker and translucent) */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={colorScheme.stroke}
                  strokeWidth={4}
                  strokeOpacity={0.15}
                />
                {/* Primary line path */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={colorScheme.stroke}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Plot points */}
                {sortedPts.map((pt, idx) => {
                  const x = getX(pt.timestamp);
                  const y = getY(pt.latency_ms);
                  const isHovered = hoveredPoint && 
                    hoveredPoint.timestamp === pt.timestamp && 
                    hoveredPoint.provider === pt.provider;

                  return (
                    <circle
                      key={idx}
                      cx={x}
                      cy={y}
                      r={isHovered ? 6 : 4}
                      fill={colorScheme.stroke}
                      stroke="#09090b"
                      strokeWidth={1.5}
                      className="cursor-pointer transition-all duration-150"
                      onMouseEnter={(e) => {
                        const svgRect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                        const circleRect = e.currentTarget.getBoundingClientRect();
                        if (svgRect) {
                          setHoveredPoint({
                            x: circleRect.left - svgRect.left + circleRect.width / 2,
                            y: circleRect.top - svgRect.top - 45,
                            timestamp: pt.timestamp,
                            latency_ms: pt.latency_ms,
                            provider: pt.provider
                          });
                        }
                      }}
                      onMouseLeave={() => setHoveredPoint(null)}
                    />
                  );
                })}
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip */}
        {hoveredPoint && (
          <div
            className="absolute rounded-lg border border-zinc-800 bg-zinc-950/95 px-3 py-2 text-left shadow-xl pointer-events-none transition-all duration-75 text-xs z-20"
            style={{
              left: `${hoveredPoint.x}px`,
              top: `${hoveredPoint.y}px`,
              transform: "translateX(-50%)",
            }}
          >
            <div className="flex items-center gap-1.5 font-semibold text-zinc-200 capitalize">
              <span 
                className="h-2 w-2 rounded-full" 
                style={{
                  backgroundColor: 
                    hoveredPoint.provider === "openai" ? "#10b981" : 
                    hoveredPoint.provider === "claude" ? "#f97316" : 
                    hoveredPoint.provider === "gemini" ? "#6366f1" : "#a1a1aa"
                }}
              />
              {hoveredPoint.provider}
            </div>
            <div className="mt-1 text-zinc-400 font-mono">
              Latency: <span className="text-white font-bold">{hoveredPoint.latency_ms} ms</span>
            </div>
            <div className="text-[10px] text-zinc-500 font-mono mt-0.5">
              Time: {hoveredPoint.timestamp}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Compute stats details
  const getProviderColorClass = (provider: string) => {
    switch (provider.toLowerCase()) {
      case "openai":
        return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
      case "claude":
      case "anthropic":
        return "text-orange-400 bg-orange-500/10 border-orange-500/20";
      case "gemini":
      case "google":
        return "text-indigo-400 bg-indigo-500/10 border-indigo-500/20";
      default:
        return "text-zinc-400 bg-zinc-500/10 border-zinc-500/20";
    }
  };

  const getProviderProgressBg = (provider: string) => {
    switch (provider.toLowerCase()) {
      case "openai":
        return "bg-emerald-500";
      case "claude":
      case "anthropic":
        return "bg-orange-500";
      case "gemini":
      case "google":
        return "bg-indigo-500";
      default:
        return "bg-zinc-500";
    }
  };

  // Sum total tokens for distribution calculations
  const totalTokens = tokenData?.byProvider.reduce((sum, item) => sum + item.count, 0) || 0;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-transparent font-sans">
      {/* Sidebar Navigation */}
      <ConversationSidebar
        conversations={conversations}
        activeId={null} // No conversation is active on dashboard view
        onSelect={handleSelectConversation}
        onNew={handleNewConversation}
        onDelete={handleDeleteConversation}
        loading={conversationsLoading}
      />

      {/* Main Panel Content */}
      <div className="flex-1 overflow-y-auto bg-transparent p-8 scrollbar-thin scrollbar-thumb-zinc-900">
        
        {/* Header Controls */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-zinc-900 pb-6 mb-8">
          <div>
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700 hover:text-white transition-all shadow-sm"
                title="Back to Chat"
              >
                <ArrowLeft size={15} />
              </Link>
              <h1 className="text-xl font-bold tracking-tight text-zinc-100 flex items-center gap-2">
                <BarChart3 size={20} className="text-indigo-400" />
                TraceLM Analytics
              </h1>
            </div>
            <p className="text-xs text-zinc-500 mt-1 ml-11">
              Real-time inference profiling, latency diagnostics, and token consumption metrics.
            </p>
          </div>

          <div className="flex items-center gap-4 ml-11 md:ml-0">
            {/* Loading Indicator */}
            {analyticsLoading && (
              <span className="flex items-center gap-2 text-xs text-zinc-500 animate-pulse">
                <RefreshCw size={12} className="animate-spin text-indigo-400" />
                Syncing...
              </span>
            )}

            {/* Period Picker buttons */}
            <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900/30 p-1">
              {["24h", "7d", "30d"].map((p) => (
                <button
                  key={p}
                  onClick={() => handlePeriodChange(p)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold uppercase cursor-pointer transition-all duration-150
                    ${period === p
                      ? "bg-zinc-800 text-zinc-100 shadow-sm"
                      : "text-zinc-500 hover:text-zinc-300"
                    }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Warning banner when showing dummy statistics */}
        {analyticsError && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4 text-xs text-yellow-300 shadow-sm">
            <AlertTriangle className="h-4 w-4 shrink-0 text-yellow-500 mt-0.5" />
            <div>
              <span className="font-semibold">Local Connection Fallback:</span> Failed to retrieve live logs from backend API. Showing offline simulation metrics. Ensure the Express database server is active on port 3000.
            </div>
          </div>
        )}

        {/* 4-Column KPI Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          
          {/* KPI Card 1: Total Messages */}
          <div className="group relative rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-zinc-700/80 hover:shadow-xl glass-glow-indigo">
            <div className="absolute top-0 right-0 h-16 w-16 bg-indigo-500/5 rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Total Requests</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/15">
                <MessageSquare size={15} />
              </div>
            </div>
            <div className="text-2xl font-extrabold tracking-tight text-zinc-100">
              {summary ? summary.totalMessages.toLocaleString() : "—"}
            </div>
            <p className="text-[10px] text-zinc-500 mt-1.5 flex items-center gap-1.5 font-medium">
              <Activity size={10} className="text-indigo-400 animate-pulse" />
              Inference requests logged
            </p>
          </div>

          {/* KPI Card 2: Total Tokens */}
          <div className="group relative rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-zinc-700/80 hover:shadow-xl glass-glow-emerald">
            <div className="absolute top-0 right-0 h-16 w-16 bg-emerald-500/5 rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Total Tokens</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/15">
                <Coins size={15} />
              </div>
            </div>
            <div className="text-2xl font-extrabold tracking-tight text-zinc-100">
              {summary ? summary.totalTokens.toLocaleString() : "—"}
            </div>
            <p className="text-[10px] text-zinc-500 mt-1.5 flex items-center gap-1.5 font-medium">
              <Activity size={10} className="text-emerald-400 animate-pulse" />
              Aggregate tokens processed
            </p>
          </div>

          {/* KPI Card 3: Avg Latency */}
          <div className="group relative rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-zinc-700/80 hover:shadow-xl glass-glow-orange">
            <div className="absolute top-0 right-0 h-16 w-16 bg-orange-500/5 rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Avg Latency</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 border border-orange-500/15">
                <Clock size={15} />
              </div>
            </div>
            <div className="text-2xl font-extrabold tracking-tight text-zinc-100">
              {summary ? `${summary.averageLatency} ms` : "—"}
            </div>
            <p className="text-[10px] text-zinc-500 mt-1.5 flex items-center gap-1.5 font-medium">
              <Activity size={10} className="text-orange-400 animate-pulse" />
              Mean generation time
            </p>
          </div>

          {/* KPI Card 4: Error Rate */}
          <div className="group relative rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-zinc-700/80 hover:shadow-xl glass-glow-rose">
            <div className="absolute top-0 right-0 h-16 w-16 bg-rose-500/5 rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Error Rate</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/15">
                <AlertTriangle size={15} />
              </div>
            </div>
            <div className="text-2xl font-extrabold tracking-tight text-zinc-100">
              {summary ? `${summary.errorRate.toFixed(1)}%` : "—"}
            </div>
            <p className="text-[10px] text-zinc-500 mt-1.5 flex items-center gap-1.5 font-medium">
              <Activity size={10} className="text-rose-400 animate-pulse" />
              API execution failures
            </p>
          </div>
        </div>

        {/* Charts & Distributions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Latency progression Line Chart */}
          <div className="lg:col-span-2 rounded-2xl border border-zinc-800/80 bg-zinc-900/30 p-6 backdrop-blur-md flex flex-col">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-4 mb-6">
              <div>
                <h3 className="text-sm font-semibold text-zinc-200">Latency Progression</h3>
                <p className="text-[10px] text-zinc-500 mt-0.5">Response latency trend sorted chronologically.</p>
              </div>

              {/* Chart Legend */}
              <div className="flex items-center gap-3.5 text-[10px] font-medium text-zinc-400">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span>OpenAI</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-orange-500" />
                  <span>Claude</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-indigo-500" />
                  <span>Gemini</span>
                </div>
              </div>
            </div>

            <div className="flex-1 flex items-center justify-center min-h-[260px]">
              {latencyData && latencyData.length > 0 ? (
                drawChart()
              ) : (
                <div className="text-xs text-zinc-600 font-medium">No latency trends available for this period.</div>
              )}
            </div>
          </div>

          {/* Token Usage Distribution Bars */}
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/30 p-6 backdrop-blur-md flex flex-col">
            <div className="border-b border-zinc-900 pb-4 mb-6">
              <h3 className="text-sm font-semibold text-zinc-200">Tokens by Provider</h3>
              <p className="text-[10px] text-zinc-500 mt-0.5">Aggregate token volume split by LLM publisher.</p>
            </div>

            <div className="flex-1 flex flex-col justify-start gap-5">
              {tokenData && tokenData.byProvider.length > 0 ? (
                tokenData.byProvider.map((item) => {
                  const percentage = totalTokens > 0 ? (item.count / totalTokens) * 100 : 0;
                  return (
                    <div key={item.provider} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-zinc-300 capitalize flex items-center gap-2">
                          <span className={`h-1.5 w-1.5 rounded-full ${getProviderProgressBg(item.provider)}`} />
                          {item.provider}
                        </span>
                        <span className="text-zinc-500 font-mono">
                          <span className="text-zinc-200 font-bold">{item.count.toLocaleString()}</span> tokens ({percentage.toFixed(0)}%)
                        </span>
                      </div>
                      
                      {/* Custom styled glassmorphic progress bar */}
                      <div className="h-2.5 w-full rounded-full bg-zinc-900 border border-zinc-800/50 overflow-hidden p-[1px]">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${getProviderProgressBg(item.provider)}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex-1 flex items-center justify-center text-xs text-zinc-600 font-medium">
                  No token breakdown records.
                </div>
              )}

              {/* Models Breakdown List */}
              {tokenData && tokenData.byModel.length > 0 && (
                <div className="mt-4 pt-4 border-t border-zinc-900">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-3.5 flex items-center gap-1.5">
                    <Cpu size={12} className="text-zinc-400" />
                    Model Utilization
                  </h4>
                  <div className="flex flex-col gap-2.5">
                    {tokenData.byModel.map((item) => (
                      <div key={item.model} className="flex items-center justify-between text-xs bg-zinc-900/40 rounded-xl px-3 py-2.5 border border-zinc-900">
                        <span className="font-mono text-zinc-400 text-[11px] truncate max-w-[150px]">{item.model}</span>
                        <span className="font-mono text-zinc-300 font-bold shrink-0">{item.count.toLocaleString()} tokens</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Connected Environment Specs */}
        <div className="mt-8 rounded-2xl border border-zinc-900 bg-zinc-950 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400">
              <Server size={16} />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-zinc-300">Environment Node Specifications</h4>
              <p className="text-[10px] text-zinc-600 mt-0.5">Ingestion daemon: http://localhost:3001 • API routing: http://localhost:3000</p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start md:self-auto">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-mono text-zinc-500">TraceLM Node Active</span>
          </div>
        </div>

      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={
      <div className="flex h-screen w-screen items-center justify-center bg-zinc-950 text-zinc-500">
        <div className="animate-pulse">Loading Analytics Console...</div>
      </div>
    }>
      <DashboardContent />
    </Suspense>
  );
}
