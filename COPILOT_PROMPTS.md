# 🎯 Copy-Paste Copilot Prompts for LLM Inference Logging System

**Use these prompts with GitHub Copilot for rapid development**

---

## 📦 PHASE 1: Project Setup & Frontend

### Prompt 1.1: Initialize Project Structure
```
Create the complete folder structure for a monorepo LLM inference logging system.

Directory structure:
- apps/web (Next.js frontend)
- apps/api (Express API server)
- apps/ingestion (Express ingestion service)
- packages/sdk (LLM SDK wrapper)
- docker/ (Docker configs)
- .github/workflows (CI/CD)

Create the following files:
1. Root package.json with workspaces
2. .gitignore for Node.js projects
3. .env.example with all required variables
4. README.md with project overview
5. tsconfig.json for shared TypeScript config

Make sure:
- Monorepo uses workspaces
- TypeScript is configured strictly
- All necessary dev dependencies are listed
```

---

### Prompt 1.2: Next.js Frontend Setup
```
I'm creating a chatbot frontend in apps/web using Next.js 14 with TypeScript and Tailwind CSS.

Create the following files:

1. app/layout.tsx
   - Root layout with Tailwind CSS
   - Dark mode support using next-themes
   - Include header, sidebar, and main content structure
   - Navigation between chat and dashboard

2. app/page.tsx (Chat Page)
   - Main chat interface
   - List of messages in a scrollable container
   - Input area at bottom
   - Loading state while waiting for response
   - Error boundary

3. app/dashboard/page.tsx (Analytics Dashboard)
   - Grid of metric cards
   - Charts showing latency, tokens, error rate
   - Recent conversations list

4. app/conversations/page.tsx
   - List of all conversations
   - Resume conversation functionality
   - Delete conversation with confirmation

Requirements:
- Use React hooks (useState, useEffect, useCallback)
- TypeScript strict mode
- Proper error handling
- Loading states
- Responsive design for mobile
```

---

### Prompt 1.3: Chat UI Components
```
Create React components for the chat interface in apps/web/components:

1. ChatMessage.tsx
   - Display single message (user or assistant)
   - Show role (User/Assistant) visually
   - Timestamp
   - Copy to clipboard button
   - Support for markdown content
   - Code syntax highlighting

2. ChatInput.tsx
   - Textarea that auto-expands with content
   - Send button
   - Cancel button (visible during streaming)
   - Character count
   - Keyboard shortcuts: Enter to send, Shift+Enter for newline
   - Loading state while message is being sent
   - Error message display

3. MessageList.tsx
   - Scrollable container
   - Auto-scroll to latest message
   - Loading indicator at bottom
   - Empty state when no messages

4. ConversationSidebar.tsx
   - List of conversations with titles
   - Last message timestamp
   - Active conversation highlighting
   - New conversation button
   - Delete conversation button with confirmation
   - Search/filter conversations

Requirements:
- All components use TypeScript with strict types
- Proper event handlers (onClick, onChange, onKeyDown)
- Responsive design
- Accessibility (ARIA labels, keyboard navigation)
- Loading and error states
```

---

### Prompt 1.4: Frontend API Hooks
```
Create custom React hooks in apps/web/hooks for API communication:

1. useChat.ts
   - Manages chat state (messages, loading, error)
   - Has sendMessage() function
   - Has cancel() function for streaming
   - Maintains conversation ID
   - Handles API errors gracefully
   - Returns {messages, loading, error, sendMessage, cancel}

2. useConversations.ts
   - Fetches list of conversations
   - Has functions: getConversation(), createConversation(), deleteConversation()
   - Handles loading and error states
   - Returns {conversations, loading, error, ...functions}

3. useAnalytics.ts
   - Fetches dashboard metrics
   - Polls for real-time updates
   - Supports date range filtering
   - Returns {metrics, loading, error}

Requirements:
- Use TypeScript
- Handle errors properly
- Include retry logic
- Proper cleanup in useEffect
- Memoize callbacks with useCallback
```

---

## 🔧 PHASE 2: Backend API Server

### Prompt 2.1: Express API Server Setup
```
Create an Express.js server in apps/api with TypeScript.

The server should:

1. Main file: src/index.ts
   - Express app initialization
   - Environment validation (PORT, DATABASE_URL, LLM API keys)
   - CORS configuration for development
   - Static file serving for Next.js frontend (from ../web/.next)
   - Global error handler middleware
   - Graceful shutdown handling
   - Request logging middleware

2. Key endpoints to setup:
   - GET /api/health (returns {status: "ok", timestamp: Date})
   - POST /api/chat/new (start new conversation)
   - GET /api/chat/:conversationId (get conversation with messages)
   - POST /api/chat/:conversationId/message (send message)
   - GET /api/conversations (list all conversations)
   - DELETE /api/chat/:conversationId

3. Configuration:
   - Load from .env file
   - Validate on startup
   - Use TypeScript strict mode
   - Proper typing for Express req/res

4. Error handling:
   - Catch all errors
   - Return proper HTTP status codes
   - Log errors with timestamps
   - Don't expose stack traces in production
```

---

### Prompt 2.2: Chat Routes Handler
```
Create the chat routes handler in apps/api/src/routes/chat.ts:

This handler should:

1. POST /api/chat/new
   - Create new conversation in database
   - Return conversation ID
   - Handle database errors

2. POST /api/chat/:conversationId/message
   - Accept JSON body: {message: string, provider?: string}
   - Validate message is not empty
   - Fetch conversation from database
   - Build message history from conversation
   - Call LLM SDK wrapper (from packages/sdk)
   - Store user message in database
   - Store assistant response in database
   - Handle streaming responses (if available)
   - Return {response: string, metadata: {latency, tokens, model}}
   - If error: return error message but don't throw

3. GET /api/chat/:conversationId
   - Fetch conversation with all messages
   - Return with proper structure
   - Include metadata

Requirements:
- All async operations
- Proper error handling
- Input validation
- TypeScript strict types
- Request timeout handling (30s)
```

---

### Prompt 2.3: LLM SDK Integration
```
In apps/api/src/services/llm.ts, create the LLM service that:

1. Initialize LLM client on server startup
2. getAvailableModels() - returns list of models by provider
3. callLLM(messages, options) that:
   - Takes array of {role, content} messages
   - Accepts optional {provider, model}
   - Uses SDK from packages/sdk
   - Returns {response: string, metadata: {latency, tokens, model, provider}}
   - Times the API call
   - Handles errors gracefully
   - Supports streaming (optional)

4. The SDK should be initialized with:
   - API keys from environment
   - Ingestion URL (for logging)
   - Session ID

Requirements:
- Error handling with specific error types
- Support multiple providers dynamically
- Non-blocking logging to ingestion service
- Timeout after 30 seconds
```

---

## 📚 PHASE 3: LLM SDK Wrapper

### Prompt 3.1: SDK Types
```
Create types for the LLM SDK in packages/sdk/src/types.ts:

1. LLMProvider enum
   - openai
   - claude
   - gemini
   - deepseek
   - grok

2. LLMRole type (union: "user" | "assistant" | "system")

3. ChatMessage interface
   - role: LLMRole
   - content: string

4. LLMRequest interface
   - model: string
   - messages: ChatMessage[]
   - temperature?: number
   - max_tokens?: number

5. LLMResponse interface
   - content: string
   - stop_reason?: string
   - usage: {
       prompt_tokens: number
       completion_tokens: number
       total_tokens: number
     }

6. InferenceMetadata interface
   - model: string
   - provider: LLMProvider
   - latency_ms: number
   - prompt_tokens: number
   - completion_tokens: number
   - total_tokens: number
   - status: "success" | "error" | "timeout"
   - error?: string
   - request_timestamp: Date
   - response_timestamp: Date
   - session_id: string
   - conversation_id: string
   - input_preview: string (first 100 chars)
   - output_preview: string (first 100 chars)

7. SDKConfig interface
   - ingestionUrl: string
   - apiKeys: Record<LLMProvider, string>
   - timeout?: number

Requirements:
- Use TypeScript strict mode
- Export all types from index.ts
```

---

### Prompt 3.2: Base Provider Class
```
Create abstract base class in packages/sdk/src/providers/base.ts:

AbstractLLMProvider should:

1. Constructor
   - Accept apiKey: string
   - Store provider type

2. Abstract method: callLLM(request: LLMRequest): Promise<LLMResponse>
   - Each provider implements differently

3. Helper method: captureMetadata()
   - Creates InferenceMetadata object
   - Calculates latency
   - Captures timestamps
   - Handles token counting

4. Helper method: sendLogAsync()
   - Queues log for ingestion
   - Doesn't throw errors
   - Doesn't block on send
   - Implements retry logic

5. Method: handleError(error: Error)
   - Standardizes error format
   - Extracts error message
   - Returns InferenceMetadata with error status

Requirements:
- All methods have proper TypeScript types
- Async operations properly handled
- Error handling without throwing
```

---

### Prompt 3.3: OpenAI Provider
```
Create OpenAI provider in packages/sdk/src/providers/openai.ts:

OpenAIProvider should:

1. Extend AbstractLLMProvider
2. Import and use @openai/sdk
3. Constructor
   - Accept OpenAI API key
   - Initialize OpenAI client

4. Implement callLLM()
   - Convert ChatMessage[] to OpenAI format
   - Call openai.chat.completions.create()
   - Extract usage data
   - Map response to LLMResponse format
   - Handle streaming if available

5. Handle OpenAI-specific token counting
6. Handle errors (rate limits, auth, etc)

Example structure:
```typescript
import OpenAI from 'openai';
import { AbstractLLMProvider } from './base';

export class OpenAIProvider extends AbstractLLMProvider {
  private client: OpenAI;
  
  constructor(apiKey: string) {
    super('openai', apiKey);
    this.client = new OpenAI({ apiKey });
  }
  
  async callLLM(request): Promise<LLMResponse> {
    // Implementation
  }
}
```

Requirements:
- Type-safe
- Proper error handling
- Token usage accurate
- Supports multiple models
```

---

### Prompt 3.4: Claude Provider
```
Create Anthropic Claude provider in packages/sdk/src/providers/anthropic.ts:

AnthropicProvider should:

1. Extend AbstractLLMProvider
2. Import and use @anthropic-ai/sdk
3. Constructor
   - Accept Anthropic API key
   - Initialize Anthropic client

4. Implement callLLM()
   - Convert ChatMessage[] to Claude format
   - Call client.messages.create()
   - Extract usage metrics
   - Map response to LLMResponse format

5. Handle Claude-specific features:
   - Token counting from response
   - Stop reasons
   - System prompt handling

6. Error handling for Claude-specific errors

Requirements:
- Type-safe with strict types
- Accurate token counting
- Support streaming responses
- Handle timeouts
```

---

### Prompt 3.5: Main SDK Client
```
Create main SDK export in packages/sdk/src/client.ts:

This should export:

1. Function: createLLMClient(config: SDKConfig)
   - Initialize providers based on config
   - Return LLMClient instance

2. Class: LLMClient
   - Properties:
     * sessionId: string (auto-generated UUID)
     * conversationId: string
     * providers: Map<LLMProvider, AbstractLLMProvider>

   - Methods:
     * setConversationId(id: string)
     * async sendMessage(message: string, options?: {provider?, model?})
       Returns: {response: string, metadata: InferenceMetadata}
     * setProvider(provider: LLMProvider)
     * getAvailableModels(): Model[]

   - Constructor handles:
     * Validate config
     * Initialize all providers
     * Generate session ID

Requirements:
- All methods are async
- Proper error handling
- Non-blocking logging
- TypeScript strict mode
- JSDoc comments
```

---

### Prompt 3.6: Async Logging Module
```
Create logging system in packages/sdk/src/logging.ts:

LogQueue class should:

1. Constructor
   - Accept ingestionUrl: string
   - Initialize queue
   - Start background worker

2. Method: queueLog(metadata: InferenceMetadata)
   - Add to queue
   - Trigger send if batch size reached
   - Or timeout (100ms)

3. Method: sendBatch()
   - Send all queued logs to ingestion API
   - POST to {ingestionUrl}/ingest
   - Implement retry logic (max 3 attempts)
   - Exponential backoff (100ms, 200ms, 400ms)
   - Catch and log errors (don't throw)

4. Error handling:
   - Network errors: retry
   - Validation errors: log and discard
   - Timeout: don't block

5. Graceful shutdown:
   - Flush remaining logs before exit

Example request body:
```json
{
  "logs": [
    {
      "model": "gpt-4",
      "provider": "openai",
      "latency_ms": 1234,
      "prompt_tokens": 100,
      "completion_tokens": 50,
      ...
    }
  ]
}
```

Requirements:
- Non-blocking
- Doesn't throw errors
- Implements retry logic
- Proper TypeScript types
```

---

## 🗄️ PHASE 4: Database & Ingestion

### Prompt 4.1: Prisma Schema
```
Create Prisma schema in apps/api/prisma/schema.prisma:

Configure:
1. Provider: postgresql
2. Datasource: DATABASE_URL from env

Create models:

1. Conversation
   - id: String @id @default(cuid())
   - userId: String
   - title: String?
   - metadata: Json?
   - createdAt: DateTime @default(now())
   - updatedAt: DateTime @updatedAt
   - messages: Message[] (relation)
   - inferenceLogs: InferenceLog[] (relation)
   - Indexes: userId, createdAt

2. Message
   - id: String @id @default(cuid())
   - conversationId: String
   - conversation: Conversation (relation)
   - role: String (user/assistant)
   - content: String
   - createdAt: DateTime @default(now())
   - Indexes: conversationId, createdAt

3. InferenceLog
   - id: String @id @default(cuid())
   - conversationId: String
   - conversation: Conversation (relation)
   - sessionId: String @unique
   - model: String
   - provider: String
   - latencyMs: Int
   - promptTokens: Int?
   - completionTokens: Int?
   - totalTokens: Int?
   - status: String (success/error/timeout)
   - errorMessage: String?
   - inputPreview: String?
   - outputPreview: String?
   - requestTimestamp: DateTime
   - responseTimestamp: DateTime
   - createdAt: DateTime @default(now())
   - Indexes: conversationId, provider, status, createdAt
   - Composite: (provider, model, createdAt)

4. User (optional, for multi-user support)
   - id: String @id
   - email: String @unique
   - createdAt: DateTime

Requirements:
- Proper relations with cascading deletes
- Good index strategy
- DateTime fields for all timestamps
```

---

### Prompt 4.2: Ingestion Service Setup
```
Create Express ingestion service in apps/ingestion/src/index.ts:

This service should:

1. Initialize Express app
2. Setup middleware:
   - JSON body parser
   - CORS (allow all origins for now)
   - Request logging
   
3. Endpoints:
   - GET /health (returns {status: "ok"})
   - POST /ingest (main endpoint)
   - GET /metrics (optional - logs received, processed, failed counts)

4. Environment validation:
   - INGESTION_PORT
   - DATABASE_URL
   - SDK_BATCH_SIZE (default 10)

5. Global error handler
6. Graceful shutdown

Configuration:
- Listen on process.env.INGESTION_PORT (default 3001)
- Log all requests
- Return 202 Accepted immediately for /ingest
- Process logs asynchronously

Requirements:
- TypeScript strict mode
- Proper error handling
- Health checks
- Clean structure
```

---

### Prompt 4.3: Ingestion Handler
```
Create ingestion handler in apps/ingestion/src/handlers/ingest.ts:

POST /ingest handler should:

1. Validate incoming payload using Zod schema:
   - Check logs array exists
   - Each log has: model, provider, latency_ms, status, tokens
   - Validate timestamps are ISO format
   - Validate UUID format for conversation_id

2. For each log:
   - Redact PII using redaction utility
   - Normalize provider formats (openai tokens → token_counts)
   - Validate token counts make sense
   - Extract metadata (min/max latency, token ranges)

3. Database operations:
   - Use Prisma to create InferenceLog records
   - Batch insert if possible
   - Handle unique constraint on sessionId
   - Handle foreign key constraints gracefully

4. Error handling:
   - Return 202 Accepted immediately
   - Log errors without blocking response
   - Don't expose internal errors to client
   - Implement dead letter queue for failed logs

5. Monitoring:
   - Track logs received/processed/failed
   - Log processing time
   - Alert on high failure rate

Requirements:
- Non-blocking (async processing)
- Validates all inputs
- Handles errors gracefully
- Returns immediately (202)
```

---

### Prompt 4.4: PII Redaction Utility
```
Create PII redaction utility in apps/ingestion/src/utils/pii-redaction.ts:

Functions needed:

1. redactPII(text: string): string
   - Redact email addresses (user@domain.com → user@[REDACTED])
   - Redact phone numbers (123-456-7890 → [PHONE])
   - Redact credit cards (1234-5678-9012-3456 → [CARD])
   - Redact API keys (sk-... → sk-[REDACTED])
   - Preserve message structure and length

2. redactLog(log: InferenceLog): InferenceLog
   - Apply redactPII to inputPreview
   - Apply redactPII to outputPreview
   - Return modified log

3. shouldRedact(text: string): boolean
   - Check if text contains PII patterns
   - Use regex patterns

Example redactions:
- "Contact: john@email.com" → "Contact: john@[REDACTED]"
- "Phone: 555-1234" → "Phone: [PHONE]"

Requirements:
- Use regex patterns carefully
- Don't over-redact (preserve actual content)
- Handle edge cases
- Add tests
```

---

## 📊 PHASE 5: Analytics & Dashboard

### Prompt 5.1: Analytics API Endpoints
```
Create analytics endpoints in apps/api/src/routes/analytics.ts:

Endpoints needed:

1. GET /api/analytics/summary
   - Return {
       totalMessages: number,
       totalTokens: number,
       averageLatency: number,
       errorRate: number,
       uniqueProviders: string[],
       period: "24h" | "7d" | "30d"
     }
   - Accept query param: ?period=24h

2. GET /api/analytics/latency
   - Return array of {timestamp, latency_ms, provider}
   - Group by 5-minute intervals
   - Accept date range: ?from=2024-01-01&to=2024-01-31

3. GET /api/analytics/tokens
   - Return {
       byModel: [{model, count}],
       byProvider: [{provider, count}],
       trend: [{date, count}]
     }

4. GET /api/analytics/errors
   - Return {
       errorRate: number,
       byProvider: [{provider, count}],
       recentErrors: [{timestamp, error, provider}]
     }

5. GET /api/analytics/conversations
   - Return recent conversations with message counts
   - Pagination with limit/offset

Implementation:
- Use Prisma aggregation for queries
- Add database indexes for performance
- Cache results (5-minute TTL)
- Handle date range filtering

Requirements:
- Efficient database queries
- Proper error handling
- TypeScript strict types
```

---

### Prompt 5.2: Dashboard React Components
```
Create dashboard components in apps/web/components/dashboard/:

1. MetricCard.tsx
   - Display metric with:
     * Large number (e.g., "1,234")
     * Title (e.g., "Total Messages")
     * Change indicator (e.g., "+12% from yesterday")
     * Sparkline chart (optional)
   - Loading state
   - Props: {title, value, change, sparklineData?}

2. LatencyChart.tsx
   - Line chart of latency over time
   - Use recharts library
   - X-axis: time, Y-axis: latency (ms)
   - Show average line
   - Tooltip with exact values
   - Legend for multiple providers

3. TokensChart.tsx
   - Horizontal bar chart of tokens by model
   - Or stacked bar chart by provider
   - Use recharts
   - Interactive legend

4. ErrorRateChart.tsx
   - Pie chart of error rate vs success
   - Or bar chart of errors by provider
   - Color-coded (red for errors)

5. RecentConversations.tsx
   - Table of recent conversations
   - Columns: timestamp, title, messages, tokens, avg latency
   - Clickable rows to view details
   - Pagination

Requirements:
- All components use TypeScript
- Loading states
- Error boundaries
- Responsive design
- Use recharts for charts
```

---

### Prompt 5.3: Dashboard Page Layout
```
Create dashboard page in apps/web/app/dashboard/page.tsx:

Layout should include:

1. Top bar
   - Title "Analytics Dashboard"
   - Date range selector (Last 24h, 7d, 30d)
   - Refresh button

2. Metrics row
   - 4-5 MetricCard components showing:
     * Total Messages (24h)
     * Total Tokens Used (24h)
     * Average Latency
     * Error Rate
     * Unique Users/Sessions

3. Charts section (2-3 rows)
   - Row 1: LatencyChart (full width)
   - Row 2: TokensChart (left) + ErrorRateChart (right)
   - Row 3: RecentConversations (full width)

4. Features:
   - Date range filtering
   - Auto-refresh every 30 seconds
   - Loading states for all sections
   - Error handling

Data fetching:
- Use useAnalytics hook
- Call GET /api/analytics/* endpoints
- Handle loading/error states

Requirements:
- Responsive grid layout
- Professional styling
- Charts render smoothly
- TypeScript strict types
```

---

## 🐳 PHASE 6: Docker & Deployment

### Prompt 6.1: Dockerfile for Each Service
```
Create Dockerfile for each service:

1. apps/web/Dockerfile (Next.js)
   - Use node:18-alpine as builder
   - Install dependencies
   - Build Next.js app
   - Use node:18-alpine as runtime
   - Copy build output
   - Expose port 3000
   - CMD: ["npm", "run", "start"]

2. apps/api/Dockerfile (Express)
   - Use node:18-alpine as builder
   - Install dependencies
   - Build TypeScript
   - Use node:18-alpine as runtime
   - Copy build output
   - Expose port 3000
   - Run database migrations
   - CMD: ["node", "dist/index.js"]

3. apps/ingestion/Dockerfile (Express)
   - Similar to API but on different port
   - Expose port 3001

Requirements:
- Multi-stage builds for optimization
- .dockerignore to exclude unnecessary files
- Non-root user for security
- Health checks
- Proper working directory setup
```

---

### Prompt 6.2: Docker Compose Configuration
```
Create docker-compose.yml at project root:

Services:

1. postgres
   - Image: postgres:15-alpine
   - Ports: 5432:5432
   - Environment: POSTGRES_PASSWORD, POSTGRES_USER, POSTGRES_DB
   - Volumes: postgres_data:/var/lib/postgresql/data
   - Health check every 10s

2. redis
   - Image: redis:7-alpine
   - Ports: 6379:6379
   - Volumes: redis_data:/data
   - Health check

3. api
   - Build: ./apps/api
   - Ports: 3000:3000
   - Environment: DATABASE_URL, NODE_ENV=development
   - Depends on: postgres
   - Volumes: ./apps/api/src:/app/src (for hot reload)
   - Command: npm run dev

4. ingestion
   - Build: ./apps/ingestion
   - Ports: 3001:3001
   - Environment: DATABASE_URL, INGESTION_PORT=3001
   - Depends on: postgres
   - Volumes: ./apps/ingestion/src:/app/src

5. web
   - Build: ./apps/web
   - Ports: 3002:3000
   - Environment: NEXT_PUBLIC_API_URL=http://localhost:3000
   - Depends on: api
   - Volumes: ./apps/web/src:/app/src (for hot reload)
   - Command: npm run dev

Volumes:
- postgres_data
- redis_data

Networks:
- Default network for all services

Requirements:
- All services start with: docker-compose up
- Services can communicate by service name
- Proper dependency ordering
- Health checks for all services
```

---

### Prompt 6.3: Environment Files
```
Create .env.example in project root:

Content:
```env
# Application
NODE_ENV=development
LOG_LEVEL=debug

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_ANALYTICS_ENABLED=true

# API Server
API_PORT=3000
API_HOST=0.0.0.0

# Ingestion Service
INGESTION_PORT=3001
INGESTION_HOST=0.0.0.0

# Database
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/llm_logs
DB_POOL_SIZE=10

# Redis
REDIS_URL=redis://redis:6379

# LLM Providers
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_API_KEY=...

# SDK Configuration
SDK_INGESTION_URL=http://ingestion:3001/ingest
SDK_BATCH_TIMEOUT_MS=100
SDK_DEFAULT_PROVIDER=openai
SDK_DEFAULT_MODEL=gpt-4

# Deployment
VERCEL_URL=
RENDER_URL=
```

Also create:
- .env.local (development, not in git)
- .env.test (for testing)
- .env.production (for deployment)
```

---

## 📝 PHASE 7: Documentation

### Prompt 7.1: README Template
```
Create comprehensive README.md for your repository:

Sections:

1. Project Overview
   - 2-3 sentence description
   - Key features list
   - Technology stack overview

2. Quick Start
   - Prerequisites (Node 18+, Docker, etc)
   - Clone and setup (git clone, npm install)
   - Local development: npm run dev
   - Docker setup: docker-compose up

3. Architecture
   - System diagram (ASCII or link to image)
   - Component descriptions
   - Data flow explanation
   - Technology choices

4. Project Structure
   - File tree explanation
   - What each folder contains

5. Database Schema
   - Table descriptions
   - Key relationships
   - Indexing strategy

6. API Documentation
   - Endpoints list with examples
   - Request/response formats
   - Error codes

7. SDK Usage
   - Installation
   - Example code
   - API reference

8. Development Guide
   - How to add new LLM provider
   - How to add new metric to dashboard
   - Testing guide
   - Code style guidelines

9. Deployment
   - Vercel for frontend
   - Render for API
   - Database setup
   - Environment variables

10. Troubleshooting
    - Common issues and solutions
    - Debug commands
    - Logs locations

11. Future Improvements
    - Planned features
    - Scaling considerations
    - Performance optimizations

12. Contributing
    - PR process
    - Code review

13. License

Requirements:
- Clear and well-organized
- Code examples for each major feature
- Deployment instructions
- Troubleshooting tips
```

---

### Prompt 7.2: Architecture Notes Document
```
Create ARCHITECTURE.md explaining design decisions:

1. System Overview
   - High-level architecture
   - Component interactions
   - Data flow from user to database

2. Inference Logging Flow
   - Step-by-step how a message becomes a log
   - SDK interceptor flow
   - Async logging mechanism
   - Ingestion processing

3. Design Decisions

   a. Async Logging
      Problem: Logging shouldn't add latency to chat
      Solution: Queue logs in background
      Trade-off: Logs may arrive out of order
      Benefit: Chat is fast

   b. PostgreSQL Choice
      Problem: Need complex queries for analytics
      Solution: Use relational database
      Trade-off: Not ideal for unstructured logs
      Benefit: Aggregation queries are efficient

   c. Separate Ingestion Service
      Problem: Logging adds complexity to chat API
      Solution: Separate service
      Trade-off: Extra operational complexity
      Benefit: Scales independently, clear separation

   d. PII Redaction
      Problem: Privacy compliance
      Solution: Redact before storage
      Trade-off: Cannot recover original data
      Benefit: GDPR/privacy compliant

   e. Multi-Provider Support
      Problem: Different LLM APIs have different formats
      Solution: Abstraction layer with provider adapters
      Trade-off: More code complexity
      Benefit: Easy to add new providers

4. Failure Handling
   - Chat API failures: Return error to user
   - Ingestion failures: Retry async, don't block
   - Database failures: Circuit breaker pattern
   - Network failures: Exponential backoff

5. Scaling Considerations
   - Current: Single instance works for 1000s req/day
   - Next step: Add read replicas for analytics
   - Beyond: Message queue for logs (Redis/RabbitMQ)
   - Future: Distributed database with sharding

6. Security Considerations
   - API keys in environment variables
   - PII redaction before storage
   - CORS configured properly
   - Input validation on all endpoints

7. Monitoring & Observability
   - Key metrics to track
   - Log aggregation strategy
   - Alerting thresholds
   - Dashboard metrics

8. Future Improvements (in priority order)
   - [ ] Implement Redis queue for logs
   - [ ] Add dead letter queue
   - [ ] Distributed tracing with OpenTelemetry
   - [ ] Time-series DB for metrics
   - [ ] Advanced RBAC
   - [ ] Real-time collaboration
   - [ ] Kubernetes deployment

9. Testing Strategy
   - Unit tests for SDK
   - Integration tests for API
   - Database migration tests
   - Load testing for scaling

Requirements:
- Explain WHY decisions were made
- Include trade-offs
- Discuss scalability
- Address failure modes
```

---

## ✅ Pre-Submission Checklist

### Prompt: Generate Verification Script
```
Create scripts/verify-submission.sh that checks:

1. Code Quality
   - [ ] npm run build succeeds
   - [ ] npx tsc --noEmit passes (no TS errors)
   - [ ] All files have JSDoc comments

2. Tests
   - [ ] npm run test passes
   - [ ] Coverage > 70%

3. Documentation
   - [ ] README exists and is comprehensive
   - [ ] ARCHITECTURE.md exists
   - [ ] API endpoints documented
   - [ ] Setup instructions complete

4. Docker
   - [ ] docker-compose build succeeds
   - [ ] docker-compose up works
   - [ ] All services start correctly
   - [ ] Health endpoints return 200

5. Security
   - [ ] No API keys in git (check .gitignore)
   - [ ] Environment variables properly used
   - [ ] Input validation on all endpoints

6. Features
   - [ ] Chat functionality works
   - [ ] Multi-turn conversation works
   - [ ] Messages stored in database
   - [ ] Logs sent to ingestion service
   - [ ] Dashboard loads and shows metrics

7. Code Organization
   - [ ] Clean project structure
   - [ ] TypeScript strict mode
   - [ ] Proper error handling
   - [ ] No unused code or imports

Output checklist to file and optionally run automated checks.
```

---

## 🎯 Bonus Feature Prompts

### Prompt: Streaming Response Implementation
```
Implement streaming responses for the chat:

1. Backend (apps/api/src/routes/chat.ts)
   - Detect if SDK supports streaming
   - Use res.setHeader for Server-Sent Events
   - Stream tokens as they arrive
   - Send metadata at end

2. Frontend (apps/web/components/ChatInput.tsx)
   - Add cancel button for streaming
   - Show typing indicator
   - Append tokens in real-time
   - Smooth animation

3. SDK (packages/sdk/src/providers/*)
   - Support streaming for OpenAI and Claude
   - Return readable stream
   - Capture latency correctly

Requirements:
- Smooth streaming animation
- Cancel button works
- Metadata captured accurately
- Error handling for stream interruption
```

---

### Prompt: Multi-Provider Dashboard
```
Create provider comparison dashboard:

1. New route: GET /api/analytics/providers/comparison
   - Compare metrics across providers
   - Latency, accuracy, cost, uptime

2. New page: apps/web/app/providers/page.tsx
   - Table comparing providers
   - Latency heatmap
   - Model availability grid
   - Cost calculator

3. Settings page
   - Select default provider
   - Model preferences
   - Cost budget limits

Requirements:
- Real data from inference_logs
- Responsive table
- Visual comparisons
```

---

### Prompt: Kubernetes Deployment
```
Create Kubernetes manifests in k8s/ directory:

1. k8s/postgres-deployment.yaml
2. k8s/redis-deployment.yaml
3. k8s/api-deployment.yaml
4. k8s/ingestion-deployment.yaml
5. k8s/web-deployment.yaml
6. k8s/services.yaml (ClusterIP and LoadBalancer)
7. k8s/configmap.yaml (environment variables)
8. k8s/secrets.yaml (sensitive values)
9. k8s/ingress.yaml (routing)

Include:
- Resource limits and requests
- Health probes
- Autoscaling rules
- Persistent volumes for database

Requirements:
- Deployable with: kubectl apply -f k8s/
- All manifests properly formatted
- Proper service discovery
```

---

## 📞 Troubleshooting with Copilot

If Copilot won't generate what you want, try these approaches:

### Approach 1: Refine the Request
```
Wrong: "Create a dashboard"
Right: "Create a React component at apps/web/components/MetricsCard.tsx that displays a single metric with title, large number, percentage change, and a mini chart. Use TypeScript and accept props {title, value, change, sparklineData}. Include loading state."
```

### Approach 2: Show an Example
```
"I need a component like this example:
[paste existing similar code]

Now create a similar component for [your use case].
Make sure to:
- Use the same pattern
- Change X to Y
- Add Z functionality"
```

### Approach 3: Start Simple
```
"Create a basic version of [thing] first:
- Just the core functionality
- Minimal error handling
- TypeScript types

Then we'll enhance it."
```

### Approach 4: Ask for Explanation
```
"Explain how you would architect [component].
What decisions would you make?
How would you handle [edge case]?"
```

---

## 🎓 Key Learning Points

While implementing with Copilot, you'll learn:

1. **TypeScript**: Strict mode, generics, types
2. **Database Design**: Normalization, indexes, queries
3. **Express.js**: Middleware, routing, error handling
4. **React/Next.js**: Hooks, server components, data fetching
5. **System Design**: Async patterns, failure handling, scaling
6. **DevOps**: Docker, environment management, deployment
7. **API Design**: RESTful practices, status codes, error responses

Focus on understanding WHY each decision was made, not just copying code.

---

Good luck! Use these prompts as starting points and iterate from there. 🚀
