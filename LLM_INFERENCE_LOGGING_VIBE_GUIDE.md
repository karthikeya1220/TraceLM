# 🚀 LLM Inference Logging System - GitHub + Copilot Vibe-Coding Guide

**Complete Implementation Roadmap for Rapid Development**

---

## 📋 Table of Contents
1. [Project Setup](#project-setup)
2. [Architecture Overview](#architecture-overview)
3. [Step-by-Step Implementation](#step-by-step-implementation)
4. [Copilot Prompts by Feature](#copilot-prompts-by-feature)
5. [Database Schema](#database-schema)
6. [Docker & Deployment](#docker--deployment)
7. [Quality Checklist](#quality-checklist)

---

## 🎯 Project Setup

### Initial Repository Structure

```bash
# Initialize monorepo
git init llm-inference-logging
cd llm-inference-logging

# Create folder structure
mkdir -p apps/{web,api,ingestion} packages/sdk docker

# Initialize git
git config user.email "you@example.com"
git config user.name "Your Name"
```

### Package.json Root (Monorepo)

```json
{
  "name": "llm-inference-logging",
  "version": "1.0.0",
  "private": true,
  "workspaces": [
    "apps/*",
    "packages/*"
  ],
  "scripts": {
    "dev": "turbo run dev --parallel",
    "build": "turbo run build",
    "test": "turbo run test",
    "docker:up": "docker-compose up -d",
    "docker:down": "docker-compose down"
  },
  "devDependencies": {
    "turbo": "^1.10.0",
    "typescript": "^5.0.0"
  }
}
```

### .env.example (Root)

```env
# OpenAI / Claude / Gemini API Keys (add all for multi-provider support)
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_API_KEY=...

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/llm_logs
REDIS_URL=redis://localhost:6379

# Services
API_PORT=3000
INGESTION_PORT=3001
FRONTEND_PORT=3002

# SDK Config
SDK_INGESTION_URL=http://localhost:3001/ingest
SDK_BATCH_TIMEOUT_MS=100
```

---

## 🏗️ Architecture Overview

### High-Level Flow

```
┌─────────────┐
│   Frontend  │ (Next.js + React)
│  (Chat UI)  │
└──────┬──────┘
       │ HTTP
       ▼
┌─────────────────────────────────┐
│    Chat API Server              │
│  (Express + TypeScript)          │
│  - Maintains conversation        │
│  - Wraps LLM SDK                │
│  - Serves frontend assets       │
└────────┬────────────────────────┘
         │
    ┌────┴─────────────────────────────────────────┐
    │                                              │
    ▼                                              ▼
┌──────────────────────┐                  ┌──────────────────┐
│   LLM SDK Wrapper    │                  │  Ingestion API   │
│  (packages/sdk)      │                  │  (apps/ingestion)│
│ - Intercepts calls   │──────────────→   │ - Validates logs │
│ - Captures metadata  │    Async POST    │ - Processes data │
│ - Measures latency   │    /ingest       │ - Stores in DB   │
│ - Handles streaming  │                  │                  │
└──────────────────────┘                  └────────┬─────────┘
         │                                        │
         └─→ OpenAI/Claude/Gemini APIs            │
                                                  ▼
                                           ┌──────────────┐
                                           │ PostgreSQL   │
                                           │ Database     │
                                           └──────────────┘
```

### Technology Stack

| Layer       | Technology                           |
|-------------|--------------------------------------|
| Frontend    | Next.js 14 + React 18 + TailwindCSS |
| API Server  | Express.js + TypeScript             |
| SDK         | TypeScript + Fetch API              |
| Ingestion   | Express.js + Zod validation        |
| Database    | PostgreSQL + Prisma ORM             |
| Caching     | Redis (optional, for sessions)      |
| Deployment  | Docker Compose + Vercel/Render      |
| Monitoring  | Dashboards (recharts)               |

---

## 🛠️ Step-by-Step Implementation

### PHASE 1: Foundation (Days 1-2)

#### Step 1.1: Create Frontend App (Next.js)

**Copilot Prompt:**
```
Create a Next.js 14 project with TypeScript configured. 
Include Tailwind CSS and shadcn/ui components. 
Directory: apps/web
```

**Manual Setup:**
```bash
cd apps
npx create-next-app@latest web --typescript --tailwind --shadcn-ui
```

**Key Files to Create with Copilot:**

#### `apps/web/app/layout.tsx`
```typescript
Prompt: "Create a root layout component for a chatbot app with:
- Header with logo
- Sidebar for conversation history
- Main content area
- Dark mode support with next-themes
Include TypeScript types."
```

#### `apps/web/app/page.tsx`
```typescript
Prompt: "Create the main chat page component with:
- Message list showing user and assistant messages
- Input field with send button
- Loading spinner during response
- Error boundary
- Hooks for managing conversation state"
```

#### `apps/web/components/ChatMessage.tsx`
```typescript
Prompt: "Create a ChatMessage component that displays:
- Message content with markdown support
- Sender (user/assistant) indication
- Timestamp
- Copy button for responses
Use react-markdown and highlight.js"
```

#### `apps/web/components/ChatInput.tsx`
```typescript
Prompt: "Create ChatInput component with:
- Textarea that grows with content
- Send button (disabled while loading)
- Cancel button (if streaming)
- Character count indicator
- Keyboard shortcuts (Enter to send, Shift+Enter for newline)"
```

---

#### Step 1.2: Create Chat API Server (Express.js)

**Copilot Prompt:**
```
Create an Express.js server with TypeScript in apps/api that:
- Serves the Next.js frontend as static assets
- Has a /api/chat endpoint for chat messages
- Maintains conversation history in memory (first iteration)
- Integrates the LLM SDK (not built yet)
- Includes proper error handling and logging
- Uses CORS for development
```

**Key Files:**

#### `apps/api/src/index.ts`
```typescript
Prompt: "Create the main Express server file with:
- Environment variable validation
- CORS setup
- Static file serving for Next.js build
- /api/health endpoint
- /api/chat POST endpoint
- Global error handler
- TypeScript strict mode"
```

#### `apps/api/src/routes/chat.ts`
```typescript
Prompt: "Create chat route handler that:
- Validates request body (message, conversationId)
- Calls LLM wrapper
- Returns streaming response
- Captures latency
- Handles errors gracefully
- Returns proper JSON responses"
```

#### `apps/api/src/types/index.ts`
```typescript
Prompt: "Create TypeScript interfaces for:
- ChatMessage (role, content, timestamp)
- ConversationState
- ChatRequest
- ChatResponse
- InferenceLog"
```

---

#### Step 1.3: Create LLM SDK (Lightweight Wrapper)

**Copilot Prompt:**
```
Create a lightweight TypeScript SDK in packages/sdk that:
- Supports multiple providers (OpenAI, Claude, Gemini)
- Has a unified interface for all providers
- Captures inference metadata automatically
- Sends logs to ingestion API asynchronously
- Doesn't block on log ingestion failures
- Exports a simple createLLMClient() function
```

**Key Files:**

#### `packages/sdk/src/types.ts`
```typescript
Prompt: "Create TypeScript types for:
- LLMProvider (enum: openai, claude, gemini, etc)
- InferenceMetadata (model, provider, latency, tokens, status, timestamps, session_id, input_preview, output_preview, error)
- LLMRequest and LLMResponse
- InferenceLog (for sending to ingestion API)"
```

#### `packages/sdk/src/providers/base.ts`
```typescript
Prompt: "Create abstract base class for LLM providers with:
- Abstract method callLLM(messages, model)
- Helper method captureMetadata()
- Helper method sendLogToIngestion()
- Constructor accepting API keys
- Error handling"
```

#### `packages/sdk/src/providers/openai.ts`
```typescript
Prompt: "Create OpenAI provider class that:
- Extends base provider
- Uses OpenAI API client
- Captures token usage from response
- Maps OpenAI response to standard format
- Handles streaming (if available)"
```

#### `packages/sdk/src/providers/anthropic.ts`
```typescript
Prompt: "Create Anthropic Claude provider that:
- Uses @anthropic-ai/sdk
- Captures token counts
- Handles streaming responses
- Maps to standard format
- Implements timeout handling"
```

#### `packages/sdk/src/client.ts`
```typescript
Prompt: "Create main SDK export with:
- createLLMClient(provider, config) function
- Wraps provider instance
- Auto-generates session_id and conversation_id
- sendChatMessage(message, conversationId) async function
- Handles async log sending in background
- Returns {response, metadata}"
```

#### `packages/sdk/src/logging.ts`
```typescript
Prompt: "Create async logger that:
- Queues inference logs
- Sends to ingestion API via POST
- Implements retry logic (3 attempts)
- Has exponential backoff
- Doesn't throw errors (fail silently)
- Sends in near real-time (100ms batches)"
```

---

### PHASE 2: Ingestion & Storage (Days 2-3)

#### Step 2.1: Database Schema (PostgreSQL)

**Copilot Prompt:**
```
Design a PostgreSQL schema for:
- conversations (id, created_at, updated_at, metadata)
- messages (id, conversation_id, role, content, created_at)
- inference_logs (id, conversation_id, model, provider, latency_ms, prompt_tokens, completion_tokens, total_tokens, status, error, timestamps, input_preview, output_preview)
- Create proper indexes for query optimization
- Add foreign keys and constraints
- Consider normalization
```

**Key Migration File:**

#### `apps/api/prisma/schema.prisma`
```typescript
Prompt: "Create Prisma schema with models for:
- Conversation (with relation to messages)
- Message (user/assistant with timestamps)
- InferenceLog (with inference metadata)
- Add indexes on conversation_id, created_at, status
- Add timestamps (createdAt, updatedAt)
- Add string enums for roles and statuses"
```

#### `apps/api/prisma/migrations/001_init.sql`
```sql
Prompt: "Generate raw SQL for:
- conversations table with indexes
- messages table with foreign key
- inference_logs table with all required columns
- Create composite indexes for common queries
- Add constraints"
```

---

#### Step 2.2: Create Ingestion Service

**Copilot Prompt:**
```
Create an Express.js ingestion service in apps/ingestion that:
- Listens on separate port (3001)
- Has POST /ingest endpoint
- Validates incoming logs with Zod
- Transforms provider-specific formats
- Stores in PostgreSQL
- Returns 202 Accepted immediately (async processing)
- Includes error handling
- Has health check endpoint
```

**Key Files:**

#### `apps/ingestion/src/index.ts`
```typescript
Prompt: "Create ingestion service entry point with:
- Express app setup
- Database connection (Prisma)
- POST /ingest endpoint
- POST /health endpoint
- Graceful shutdown
- Environment validation"
```

#### `apps/ingestion/src/schemas/log.ts`
```typescript
Prompt: "Create Zod schemas for:
- InferenceLogInput validation
- Ensure required fields: model, provider, latency, tokens, status
- Validate timestamps format
- Validate conversation_id format (UUID)
- Custom error messages"
```

#### `apps/ingestion/src/handlers/ingest.ts`
```typescript
Prompt: "Create ingest handler that:
- Validates incoming payload with Zod
- Extracts metadata
- Normalizes provider formats (openai tokens vs anthropic)
- Redacts PII (emails, phone numbers)
- Stores in database via Prisma
- Returns 202 Accepted
- Logs errors without failing the request"
```

#### `apps/ingestion/src/utils/pii-redaction.ts`
```typescript
Prompt: "Create PII redaction utility that:
- Redacts email addresses
- Redacts phone numbers
- Redacts credit card numbers
- Redacts API keys
- Preserves message integrity
- Returns redacted string"
```

---

### PHASE 3: Integration & Features (Days 3-4)

#### Step 3.1: Connect Everything

**In `apps/api/src/routes/chat.ts`:**

```typescript
Prompt: "Update chat handler to:
- Import SDK from packages/sdk
- Create LLM client on startup
- Call LLM via SDK
- Store message in DB (via Prisma)
- Store inference log (SDK sends async)
- Return message to frontend
- Handle streaming if available"
```

#### Step 3.2: Conversation History

```typescript
Prompt: "Create utilities for:
- Fetching conversation by ID with all messages
- Creating new conversation
- Appending message to conversation
- Fetching conversation list with pagination
- Include proper TypeScript types"
```

#### Step 3.3: Multi-Provider Support

```typescript
Prompt: "Extend SDK to support:
- Dynamic provider selection per request
- Configuration for each provider
- API key management per provider
- Unified error handling across providers
- Provider health checks"
```

---

### PHASE 4: Frontend Features (Days 4-5)

#### Step 4.1: Conversation History Sidebar

```typescript
Prompt: "Create sidebar component with:
- List of conversations with titles (from first message)
- Last message timestamp
- Delete conversation button
- New conversation button
- Selected state highlighting
- Infinite scroll for many conversations"
```

#### Step 4.2: Message Management

```typescript
Prompt: "Add features to chat:
- Cancel ongoing message generation
- Edit and resend previous messages
- Delete messages
- Copy message to clipboard
- React with emoji (optional bonus)"
```

#### Step 4.3: Streaming Display

```typescript
Prompt: "Implement streaming response display:
- Show tokens as they arrive
- Typing indicator
- Smooth animation
- Cancel button during streaming
- Handle connection errors"
```

---

### PHASE 5: Observability (Days 5-6)

#### Step 5.1: Create Analytics Dashboard

```typescript
Prompt: "Create a /dashboard page showing:
- Total messages count
- Total tokens used (chart over time)
- Average latency per provider
- Error rate by provider
- Model usage breakdown (pie chart)
- Latest conversations list
Use recharts for visualization"
```

**Key Components:**

#### `apps/web/app/dashboard/page.tsx`
```typescript
Prompt: "Create dashboard with:
- 4-5 metric cards (messages, tokens, latency, errors, uptime)
- Line chart for latency over time
- Bar chart for tokens by provider
- Pie chart for model usage
- Table of recent inferences
- Date range selector
- Real-time updates via polling"
```

#### `apps/web/components/MetricsCard.tsx`
```typescript
Prompt: "Create metric card showing:
- Title
- Current value (large)
- Change indicator (up/down)
- Percentage change
- Sparkline for trend
- Loading state"
```

#### Step 5.2: Analytics API Endpoints

```typescript
Prompt: "Create API endpoints in apps/api:
- GET /api/analytics/metrics (summary stats)
- GET /api/analytics/latency-by-provider
- GET /api/analytics/tokens-by-model
- GET /api/analytics/error-rate
- Accept date range query params
- Use database aggregation"
```

---

### PHASE 6: Deployment & Documentation (Days 6-7)

#### Step 6.1: Docker Setup

```dockerfile
Prompt: "Create Dockerfile for each service:
- apps/web (Next.js)
- apps/api (Express)
- apps/ingestion (Express)
- Use multi-stage builds
- Optimize for production
- Use proper Node.js base images"
```

#### Step 6.2: Docker Compose

```yaml
Prompt: "Create docker-compose.yml with:
- PostgreSQL service
- Redis service (for caching)
- API service (depends on postgres)
- Ingestion service
- Frontend service
- Volumes for data persistence
- Network configuration
- Environment variable setup"
```

#### Step 6.3: Documentation

```markdown
Prompt: "Create comprehensive README with:
- Setup instructions (both local and Docker)
- Architecture diagram explanation
- Schema design decisions
- Tradeoffs made (async logging, etc)
- How to add new providers
- Troubleshooting guide"
```

---

## 🤖 Copilot Prompts by Feature

### For EACH major file/feature, use these prompt patterns:

#### Pattern 1: File Creation
```
Create [file name] that [main responsibility] with:
- [Feature 1]
- [Feature 2]
- [Feature 3]
Use TypeScript/[language].
Include proper error handling.
Add JSDoc comments.
```

#### Pattern 2: Bug Fixing
```
Fix this [code section] that has issue: [problem description]
Requirements:
- [Requirement 1]
- [Requirement 2]
```

#### Pattern 3: Refactoring
```
Refactor this code to:
- [Improvement 1]
- [Improvement 2]
Maintain backward compatibility.
Keep TypeScript types strict.
```

#### Pattern 4: Integration
```
Connect [component A] with [component B] by:
- [Integration point 1]
- [Integration point 2]
Handle errors gracefully.
Make async where needed.
```

---

## 📊 Database Schema Design

### Conversations Table
```sql
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(255) NOT NULL,
  title VARCHAR(500),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Indexes
  INDEX idx_user_id (user_id),
  INDEX idx_created_at (created_at DESC)
);
```

### Messages Table
```sql
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Indexes
  INDEX idx_conversation_id (conversation_id),
  INDEX idx_created_at (created_at DESC)
);
```

### Inference Logs Table
```sql
CREATE TABLE inference_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  session_id VARCHAR(255),
  
  -- Model Info
  model VARCHAR(255) NOT NULL,
  provider VARCHAR(50) NOT NULL,
  
  -- Performance
  latency_ms INTEGER NOT NULL,
  
  -- Tokens
  prompt_tokens INTEGER,
  completion_tokens INTEGER,
  total_tokens INTEGER,
  
  -- Status
  status VARCHAR(20) CHECK (status IN ('success', 'error', 'timeout')),
  error_message TEXT,
  
  -- Data
  input_preview TEXT,
  output_preview TEXT,
  
  -- Timestamps
  request_timestamp TIMESTAMP NOT NULL,
  response_timestamp TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Indexes (most critical)
  INDEX idx_conversation_id (conversation_id),
  INDEX idx_provider_model (provider, model),
  INDEX idx_created_at (created_at DESC),
  INDEX idx_status (status),
  UNIQUE INDEX idx_session_id (session_id)
);
```

### Optimization Notes
- **Composite Index** for analytics: `(provider, created_at DESC)` for latency queries
- **Partitioning** (future): Partition inference_logs by month for scale
- **Archiving** (future): Move old logs to cold storage after 90 days

---

## 🐳 Docker & Deployment

### docker-compose.yml Structure

```yaml
Prompt: "Create docker-compose.yml with:
- PostgreSQL 15 with persistent volume
- Redis for session caching
- API service on port 3000
- Ingestion service on port 3001
- Frontend on port 3002
- Health checks for all services
- Proper networking between services"
```

### Deployment to Vercel/Render

```
Prompt: "Provide instructions for:
- Deploying Next.js frontend to Vercel
- Deploying Express API to Render
- Setting environment variables
- Database migration on deploy
- Monitoring and logs"
```

---

## ✅ Quality Checklist

Before submission, verify:

### Code Quality
- [ ] All TypeScript files compile with `tsconfig.json` strict mode
- [ ] No `any` types used
- [ ] All functions have JSDoc comments
- [ ] Error handling in all async functions
- [ ] Proper HTTP status codes

### Testing
- [ ] Unit tests for SDK wrapper
- [ ] Integration tests for chat flow
- [ ] Database schema tested with migrations
- [ ] API endpoints tested with Postman/curl
- [ ] Frontend components render correctly

### Performance
- [ ] SDK logging doesn't block chat (async)
- [ ] Database queries have proper indexes
- [ ] Frontend loads in <3 seconds
- [ ] Dashboard queries optimized
- [ ] Streaming responses work smoothly

### Security
- [ ] API keys not in git (use .env)
- [ ] PII redaction working
- [ ] CORS properly configured
- [ ] Input validation on all endpoints
- [ ] No SQL injection vulnerabilities

### Documentation
- [ ] README with setup instructions
- [ ] Architecture diagram
- [ ] Schema design decisions
- [ ] Tradeoffs explained
- [ ] Contributing guidelines

### Deployment
- [ ] Docker Compose works: `docker-compose up`
- [ ] All services start without errors
- [ ] Health endpoints working
- [ ] Database migrations run automatically
- [ ] Frontend connects to API correctly

---

## 🎯 Implementation Order (Prioritized)

**MVP (Minimum Viable Product):**
1. ✅ Chat UI (frontend)
2. ✅ API server with single provider (OpenAI/Claude)
3. ✅ SDK wrapper with basic logging
4. ✅ Ingestion service
5. ✅ PostgreSQL storage
6. ✅ Docker Compose

**Core Features:**
7. ✅ Conversation history
8. ✅ Multi-provider support
9. ✅ Streaming responses
10. ✅ Basic dashboard

**Polish:**
11. ✅ PII redaction
12. ✅ Error handling & retry logic
13. ✅ Comprehensive README
14. ✅ Production deployment

**Bonus:**
15. ✅ Advanced dashboard with charts
16. ✅ Kubernetes deployment
17. ✅ Event-based architecture

---

## 🚀 Quick Start Commands

```bash
# Clone and setup
git clone <repo>
cd llm-inference-logging
npm install

# Development with all services
npm run dev

# Docker mode (single command)
docker-compose up

# Build for production
npm run build

# Run tests
npm run test

# Deploy frontend
npm run deploy:web

# Deploy API
npm run deploy:api
```

---

## 🔑 Critical Success Factors

1. **Async Logging**: SDK MUST NOT block on log sending
2. **Schema Design**: Well-normalized tables with proper indexes
3. **Multi-Provider**: Abstraction layer for extensibility
4. **Error Handling**: Graceful degradation (logs fail, chat continues)
5. **Documentation**: Explain WHY you made design choices
6. **Clean Code**: Readable > clever
7. **Docker**: Must run with single `docker-compose up` command

---

## 📝 Architecture Notes Template

When writing your architecture notes, include:

```markdown
# Architecture Notes

## System Overview
[High-level description of how components interact]

## Inference Logging Flow
[Sequence of how a log gets from SDK to DB]

## Design Decisions

### Async Logging
Why: Prevents LLM latency from being inflated by log sending
How: Background queue with exponential backoff

### PostgreSQL vs MongoDB
Why: Analytics queries need aggregation and joins
Structure: Normalized schema for efficiency

### Separate Ingestion Service
Why: Clear separation of concerns
Benefit: Scales independently from chat API

### PII Redaction
Why: Privacy compliance and data protection
Where: In ingestion service before storage

## Failure Handling
- Chat failures: Return error to user, log attempt
- Log failures: Retry async, don't impact user
- Database failures: Circuit breaker pattern

## Scaling Considerations
1. **Read Scaling**: Add read replicas for analytics queries
2. **Write Scaling**: Implement log queue (Redis/RabbitMQ)
3. **API Scaling**: Horizontal with load balancer
4. **Database**: Partition inference_logs by date

## Future Improvements
- [ ] Message queue (Redis) for logs
- [ ] Advanced retry with dead letter queue
- [ ] Time-series DB (InfluxDB) for metrics
- [ ] Kubernetes deployment
- [ ] Distributed tracing (OpenTelemetry)
- [ ] Advanced role-based access control
- [ ] Real-time collaboration on chats
```

---

## 🎓 Learning Resources While Building

- **TypeScript**: Use strict mode, explore generics in SDK
- **Database**: Learn about indexes, query optimization
- **Express**: Middleware pattern, error handling
- **Next.js**: App router, server components, API routes
- **Docker**: Multi-stage builds, networking, volumes
- **Systems Design**: Think about scaling from day 1

---

## 📞 Support & Debugging Tips

### Copilot Won't Generate What You Want?
- Be more specific about requirements
- Show it an example of what you want
- Ask it to create a simpler version first
- Request it to "refactor for clarity"

### Common Issues While Building:
1. **Types not matching**: Check imports, use `as const` assertions
2. **CORS errors**: Configure properly in both API and ingestion
3. **Database connection**: Verify connection string, check ports
4. **Async issues**: Add `.catch()` or `try/catch`, avoid floating promises
5. **SDK not logging**: Check ingestion service is running, verify URL

### Debug Commands:
```bash
# Check API health
curl http://localhost:3000/api/health

# Check ingestion service
curl http://localhost:3001/health

# Test database connection
npx prisma db execute

# View logs
docker-compose logs -f api
docker-compose logs -f ingestion
```

---

## 📬 Final Submission Checklist

Before sending to work@ollive.ai:

- [ ] GitHub repo is public and well-organized
- [ ] README is comprehensive with setup instructions
- [ ] Architecture notes explain design decisions
- [ ] Docker Compose runs with single command
- [ ] All major features implemented
- [ ] Code is clean and well-commented
- [ ] No API keys in repository
- [ ] Demo link (Vercel/Render) or video walkthrough
- [ ] Bonus features attempted (at least 2-3)

---

**Good luck! This project is comprehensive but achievable with focused vibe-coding. Use Copilot as your pair programmer and focus on clean architecture over perfect features.** 🚀
