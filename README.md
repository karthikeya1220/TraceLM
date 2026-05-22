# 🛰️ TraceLM: Enterprise LLM Inference Logging & Profiling Console

TraceLM is a premium, monorepo-based LLM observability and logging pipeline. It features an out-of-band asynchronous logging SDK, a PII-redacting ingestion daemon, a core streaming API gateway, and a responsive dark-mode, glassmorphic analytics dashboard.

---

## 🏗️ Monorepo Architecture

The workspace is organized as an npm-workspaces monorepo:

```mermaid
graph TD
    User([End User]) -->|Interacts| Web[Next.js App: apps/web]
    Web -->|Chat & SSE Stream| API[Express API Gateway: apps/api]
    API -->|LLM SDK Wrapper| SDK[Client SDK: packages/sdk]
    SDK -->|Direct Chat API| OpenAI[OpenAI API]
    SDK -->|Direct Chat API| Anthropic[Anthropic Claude API]
    SDK -->|Async Batch Log Queue| Ingest[Ingestion Daemon: apps/ingestion]
    Ingest -->|Censors PII| Redact[PII Redactor Middleware]
    Redact -->|Persists Traces| Postgres[(PostgreSQL Database)]
    API -->|Aggregates & Metrics| Postgres
```

### Components

1. **`apps/web` (Next.js 16 / React 19 Frontend)**:
   - High-contrast, dark zinc-950 theme with glassmorphic cards and glowing status signals.
   - Interactive, zero-dependency responsive SVG line charts profiling model latency.
   - Real-time SSE token stream chat console with parameter-based conversation routing.
2. **`apps/api` (Express Gateway & Chat Service)**:
   - Handles session histories and connects frontend events to LLM provider streams.
   - Exposes database aggregator endpoints for the analytics page.
3. **`apps/ingestion` (PII-Redacting Ingestion Service)**:
   - Receives out-of-band JSON trace payloads on a high-throughput endpoint.
   - Sanitizes sensitive parameters (PII) before storage.
4. **`packages/sdk` (LLM Logging Wrapper)**:
   - Client wrapper around standard LLM clients (OpenAI, Anthropic).
   - Features a background batch queue with automatic retry mechanisms and exponential backoff.

---

## 🛠️ Database Schema

The database runs on PostgreSQL, structured with the following Prisma models:

### 1. `Conversation` (`conversations`)
- Tracks unique chat sessions.
- Fields: `id` (UUID), `title` (optional), `createdAt`, `updatedAt`.

### 2. `Message` (`messages`)
- Stores message bubbles (user input vs assistant response context).
- Fields: `id` (UUID), `conversationId` (FK), `role` (`"user"` | `"assistant"`), `content`, `createdAt`.
- Index: `@@index([conversationId])`.

### 3. `InferenceLog` (`inference_logs`)
- Stores detailed profiling records of LLM execution.
- Fields: `id` (UUID), `conversationId` (FK), `sessionId` (Unique log ID), `model`, `provider`, `latencyMs`, `promptTokens`, `completionTokens`, `totalTokens`, `status`, `errorMessage`, `inputPreview`, `outputPreview`, `requestTimestamp`, `responseTimestamp`, `createdAt`.
- Indices: 
  - `@@index([conversationId])`
  - `@@index([provider, model])`
  - `@@index([createdAt(sort: Desc)])` (Optimized for time-window filters)
  - `@@index([status])` (Optimized for error rate queries)

---

## ⚙️ Environment Configuration

Copy `.env.example` to `.env` at the root and fill in the required keys:

```bash
# Application Environment
NODE_ENV=development
LOG_LEVEL=debug

# Frontend configuration (Next.js)
NEXT_PUBLIC_API_URL=http://localhost:3000

# API Server configuration (Express)
API_PORT=3000

# Ingestion Service configuration (Express)
INGESTION_PORT=3001

# Database Connection (PostgreSQL)
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/tracelm?schema=public

# LLM Provider API Keys
OPENAI_API_KEY=your-key
ANTHROPIC_API_KEY=your-key

# SDK Configuration
SDK_INGESTION_URL=http://localhost:3001/ingest
SDK_BATCH_TIMEOUT_MS=100
```

---

## 🚀 Quick Start Guide

### Local Development Setup

1. **Install workspace dependencies**:
   ```bash
   npm install
   ```
2. **Start the database services**:
   You can spin up local PostgreSQL and Redis containers using docker-compose:
   ```bash
   docker-compose up db redis -d
   ```
3. **Execute database migrations**:
   Apply the schema changes using Prisma:
   ```bash
   npx prisma db push --schema=apps/api/prisma/schema.prisma
   ```
4. **Boot all workspaces in dev mode**:
   Launch the Next.js client, API gateway, and Ingestion daemon simultaneously:
   ```bash
   npm run dev
   ```
   - **Frontend Console**: `http://localhost:3002` (Proxied container port)
   - **API Server**: `http://localhost:3000`
   - **Ingestion Daemon**: `http://localhost:3001`

---

### E2E Docker Compose Orchestration

To run the entire ecosystem (Web UI, API server, Ingestion daemon, PostgreSQL, and Redis) in production-mode containers:

```bash
docker-compose up --build
```

The system health-checks will ensure PostgreSQL initializes and migrations run before starting the dependent nodes.

---

## 📡 API Endpoints Specifications

### 1. Ingestion Daemon

#### `POST /ingest`
Submits raw trace logs to the background queue.
- **Request Body**:
  ```json
  {
    "sessionId": "UUID-string",
    "conversationId": "UUID-string",
    "model": "gpt-4",
    "provider": "openai",
    "latencyMs": 850,
    "promptTokens": 150,
    "completionTokens": 200,
    "totalTokens": 350,
    "status": "success",
    "inputPreview": "User prompt including email: contact@domain.com",
    "outputPreview": "Model completion output text.",
    "requestTimestamp": "2026-05-22T08:00:00Z",
    "responseTimestamp": "2026-05-22T08:00:00.850Z"
  }
  ```
- **Response**: `202 Accepted`

---

### 2. Core API Gateway

#### `POST /api/chat/:id/message`
Submits a message and triggers inference. Supports standard JSON responses or real-time streaming.
- **Request Body**:
  ```json
  {
    "message": "Write a python function",
    "provider": "openai",
    "model": "gpt-4",
    "stream": true
  }
  ```
- **Stream Format (SSE)**:
  - Outputs chunks: `data: {"token": "def "}`
  - Finishes: `data: [DONE]`

#### `GET /api/analytics/summary?period=24h`
Retrieves aggregated statistics for the requested time frame (`24h`, `7d`, `30d`).
- **Response**:
  ```json
  {
    "totalMessages": 42,
    "totalTokens": 14850,
    "averageLatency": 1240.5,
    "errorRate": 2.4,
    "uniqueProviders": ["openai", "claude"]
  }
  ```

#### `GET /api/analytics/latency?period=24h`
Fetches chronological series of latency logs for graphing.
- **Response**:
  ```json
  [
    {
      "timestamp": "2026-05-22T08:00:00.000Z",
      "latency_ms": 940,
      "provider": "openai"
    }
  ]
  ```

---

## 🛡️ PII Redaction Rules

Before writing trace records to the database, the Ingestion Daemon filters inputs and outputs through the redaction middleware. The following patterns are censored automatically:

| Sensitive Target | Replacement Token | Match Patterns / Regex |
|:---|:---|:---|
| **Emails** | `[REDACTED_EMAIL]` | Matches RFC 5322 standard formats |
| **Phone Numbers** | `[REDACTED_PHONE]` | Captures US, international, and space-spaced dialing digits |
| **Credit Cards** | `[REDACTED_CREDIT_CARD]` | Detects 13-to-16 digit contiguous card clusters |
| **Secrets & Keys** | `[REDACTED_SECRET]` | Censors strings matching `sk-`, `bearer `, passwords, and private parameters |

---

## 📦 SDK Integration

Incorporate `@repo/sdk` into any JavaScript or TypeScript server to log inference:

```typescript
import { createLLMClient } from "@repo/sdk";

// Initialize client
const llmClient = createLLMClient({
  ingestionUrl: "http://localhost:3001/ingest",
  apiKeys: {
    openai: process.env.OPENAI_API_KEY,
    anthropic: process.env.ANTHROPIC_API_KEY
  }
});

// Run a chat completion (SDK logs metadata, prompt size, and latency out-of-band)
const result = await llmClient.sendMessage(
  [{ role: "user", content: "Hello TraceLM!" }],
  {
    provider: "openai",
    model: "gpt-4",
    conversationId: "my-session-uuid"
  }
);

console.log(result.response);
```

### SDK Queue Parameters
- **Timeout**: Enqueues and flushes logs within a default `100ms` window to prevent request blockers.
- **Retries**: Automatically attempts delivery up to `3` times.
- **Exponential Backoff**: Adapts timeouts using a standard factor of 2.
