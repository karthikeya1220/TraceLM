# ⚡ Quick Reference Card - LLM Inference Logging System

**Keep this open while coding. All commands and patterns you'll need.**

---

## 🚀 Essential Commands

### First-Time Setup
```bash
# Clone and initialize
git clone <repo-url>
cd llm-inference-logging
npm install

# Setup environments
cp .env.example .env.local
# Edit .env.local with your API keys

# Initialize database
cd apps/api
npx prisma migrate dev --name init
npx prisma studio  # View database in browser
```

### Day-to-Day Development
```bash
# Run all services in parallel
npm run dev

# Or run individually
npm run dev -w apps/web       # Frontend on 3002
npm run dev -w apps/api       # API on 3000
npm run dev -w apps/ingestion # Ingestion on 3001

# Build everything
npm run build

# Run tests
npm run test

# Check TypeScript
npx tsc --noEmit

# Clean up
npm run clean
```

### Docker Commands
```bash
# First time
docker-compose up --build

# Subsequent times
docker-compose up

# View logs
docker-compose logs -f api
docker-compose logs -f ingestion
docker-compose logs -f postgres

# Restart everything
docker-compose restart

# Stop everything
docker-compose down

# Reset database
docker-compose down -v
docker-compose up
```

### Database Commands
```bash
# View database in UI
npx prisma studio

# Create migration
npx prisma migrate dev --name <migration_name>

# Reset database (⚠️ deletes all data)
npx prisma migrate reset

# Check schema
npx prisma db execute

# Generate types
npx prisma generate
```

### Deployment
```bash
# Deploy frontend to Vercel
vercel --prod

# Check deployment status
vercel ls
vercel inspect <deployment-url>

# Deploy API to Render
# (Do through web UI at render.com)
```

---

## 📝 Key Code Patterns

### TypeScript Interface Pattern
```typescript
export interface MyInterface {
  id: string;
  name: string;
  createdAt: Date;
  metadata?: Record<string, unknown>;
}

export type MyType = "option1" | "option2";

export enum MyEnum {
  Success = "success",
  Error = "error"
}
```

### Express Route Pattern
```typescript
import { Router, Request, Response } from "express";

const router = Router();

router.post("/endpoint", async (req: Request, res: Response) => {
  try {
    // Validate
    if (!req.body.required_field) {
      return res.status(400).json({ error: "Missing field" });
    }
    
    // Process
    const result = await doSomething(req.body);
    
    // Return
    return res.status(200).json(result);
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
```

### React Hook Pattern
```typescript
"use client"; // For Next.js

import { useState, useEffect, useCallback } from "react";

export function MyComponent() {
  const [state, setState] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    // Setup
    return () => {
      // Cleanup
    };
  }, []);

  const handleClick = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchData();
      setState(result);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <div>
      {loading && <p>Loading...</p>}
      {error && <p>Error: {error.message}</p>}
      {state && <p>{state}</p>}
      <button onClick={handleClick}>Click me</button>
    </div>
  );
}
```

### Prisma Query Pattern
```typescript
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Create
const newConversation = await prisma.conversation.create({
  data: {
    title: "My Chat",
    userId: "user123"
  }
});

// Read
const conversation = await prisma.conversation.findUnique({
  where: { id: "conv123" },
  include: { messages: true }
});

// Update
const updated = await prisma.conversation.update({
  where: { id: "conv123" },
  data: { title: "New Title" }
});

// Delete
await prisma.conversation.delete({
  where: { id: "conv123" }
});

// Aggregate
const stats = await prisma.inferenceLog.aggregate({
  _sum: { totalTokens: true },
  _avg: { latencyMs: true }
});
```

### SDK Usage Pattern
```typescript
import { createLLMClient } from "@repo/sdk";

// Initialize
const client = createLLMClient({
  ingestionUrl: process.env.SDK_INGESTION_URL!,
  apiKeys: {
    openai: process.env.OPENAI_API_KEY!,
    anthropic: process.env.ANTHROPIC_API_KEY!,
  },
  timeout: 30000
});

client.setConversationId("conv123");

// Send message
const { response, metadata } = await client.sendMessage(
  "Hello, what's the weather?",
  { provider: "openai", model: "gpt-4" }
);

console.log(`Response: ${response}`);
console.log(`Latency: ${metadata.latency_ms}ms`);
console.log(`Tokens: ${metadata.total_tokens}`);
// Logs sent automatically to ingestion service
```

### Zod Validation Pattern
```typescript
import { z } from "zod";

export const InferenceLogSchema = z.object({
  model: z.string().min(1),
  provider: z.enum(["openai", "claude", "gemini"]),
  latency_ms: z.number().positive(),
  status: z.enum(["success", "error", "timeout"]),
  timestamp: z.string().datetime(),
  input_preview: z.string().optional(),
  output_preview: z.string().optional(),
});

export type InferenceLog = z.infer<typeof InferenceLogSchema>;

// Usage
const result = InferenceLogSchema.safeParse(data);
if (!result.success) {
  console.error(result.error);
} else {
  console.log(result.data);
}
```

---

## 🔧 Critical Files to Create

### Priority Order
1. **types.ts** - All TypeScript interfaces (foundation)
2. **schema.prisma** - Database schema (before migrations)
3. **index.ts** (API) - Express server (main entry)
4. **routes/chat.ts** - Chat endpoint
5. **client.ts** (SDK) - LLM client
6. **providers/openai.ts** - First provider
7. **page.tsx** (Frontend) - Chat UI
8. **dashboard/page.tsx** - Analytics
9. **docker-compose.yml** - Deployment

---

## 🐛 Debugging Quick Fixes

### Problem: "Cannot find module"
```typescript
// Check:
1. Import path is correct
2. File exists in exact location
3. File is exported from index.ts
4. tsconfig.json paths are set up
5. Run: npm install in workspace

// Fix:
cd apps/api
npm install
```

### Problem: CORS Error
```typescript
// In apps/api/src/index.ts:
import cors from "cors";

app.use(cors({
  origin: process.env.FRONTEND_URL || "*",
  credentials: true
}));
```

### Problem: Database Connection Failed
```bash
# Check connection string
echo $DATABASE_URL

# Try connecting
psql $DATABASE_URL

# Format should be:
# postgresql://user:password@host:5432/dbname

# In Docker, use service name:
# postgresql://postgres:postgres@postgres:5432/llm_logs
```

### Problem: TypeScript "any" Type Error
```typescript
// ❌ Wrong
const data: any = fetchData();

// ✅ Right
interface DataType {
  id: string;
  name: string;
}
const data: DataType = fetchData();

// Or use a generic
function getData<T>(url: string): Promise<T> {
  return fetch(url).then(r => r.json());
}
```

### Problem: Async/Await Not Working
```typescript
// Check 1: Is function async?
async function myFunction() {
  const result = await somePromise();
}

// Check 2: Did you forget return?
async function myFunction() {
  return await somePromise(); // ✅
}

// Check 3: Is Promise being awaited?
const result = await asyncFunction(); // ✅
const result = asyncFunction(); // ❌

// Check 4: Is error being caught?
try {
  const result = await asyncFunction();
} catch (error) {
  console.error(error);
}
```

### Problem: Hot Reload Not Working
```bash
# Restart dev server
npm run dev

# In Docker, check volumes
docker-compose logs api

# Make sure docker-compose.yml has:
volumes:
  - ./apps/api/src:/app/src
```

---

## 🔑 Environment Variables Checklist

Must be set for each environment:

```
[ ] OPENAI_API_KEY
[ ] ANTHROPIC_API_KEY (if using)
[ ] DATABASE_URL (PostgreSQL connection)
[ ] REDIS_URL (if using)
[ ] SDK_INGESTION_URL
[ ] API_PORT
[ ] INGESTION_PORT
[ ] NODE_ENV (development/production)
[ ] NEXT_PUBLIC_API_URL (for frontend)
```

Test them:
```bash
# Check env variables loaded
node -e "console.log(process.env.DATABASE_URL)"

# In Docker, check
docker-compose exec api env | grep DATABASE_URL
```

---

## 📊 Quick API Tests

### Test Chat Endpoint
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Hello",
    "conversationId": "test-1",
    "provider": "openai"
  }'
```

### Test Ingestion Endpoint
```bash
curl -X POST http://localhost:3001/ingest \
  -H "Content-Type: application/json" \
  -d '{
    "logs": [{
      "model": "gpt-4",
      "provider": "openai",
      "latency_ms": 1234,
      "prompt_tokens": 100,
      "completion_tokens": 50,
      "total_tokens": 150,
      "status": "success",
      "request_timestamp": "'$(date -u +%Y-%m-%dT%H:%M:%SZ)'",
      "response_timestamp": "'$(date -u +%Y-%m-%dT%H:%M:%SZ)'"
    }]
  }'
```

### Test Health Endpoints
```bash
curl http://localhost:3000/api/health
curl http://localhost:3001/health
curl http://localhost:3002  # Frontend
```

---

## 🧪 Testing Commands

### Unit Tests
```bash
# Run all tests
npm run test

# Watch mode
npm run test -- --watch

# Coverage report
npm run test -- --coverage

# Test specific file
npm run test -- myFile.test.ts
```

### Integration Testing
```bash
# Manual flow test
1. Start docker-compose up
2. Open http://localhost:3002
3. Send chat message
4. Check database: npx prisma studio
5. Check dashboard: http://localhost:3002/dashboard
```

---

## 📈 Performance Checklist

Before deployment:

```
[ ] npm run build succeeds (no errors)
[ ] npx tsc --noEmit passes (no TS errors)
[ ] npm run test passes (tests green)
[ ] Lighthouse score > 80
[ ] Bundle size < 500KB (frontend)
[ ] API responds < 500ms (empty chat)
[ ] Database indexes on:
    - conversation_id
    - created_at
    - provider, model
[ ] N+1 queries eliminated
[ ] Caching implemented (if needed)
```

---

## 🎯 Feature Completion Checklist

Keep this visible while developing:

**Core:**
- [ ] Chat sends message
- [ ] Chat receives response
- [ ] Messages stored in DB
- [ ] Conversation history shown
- [ ] Logs captured and sent
- [ ] Logs stored in database

**UI:**
- [ ] Dashboard shows metrics
- [ ] Charts display data
- [ ] Responsive design works
- [ ] Dark mode works
- [ ] Mobile friendly

**DevOps:**
- [ ] Docker builds
- [ ] docker-compose up works
- [ ] Health endpoints return 200
- [ ] Services communicate

**Code:**
- [ ] TypeScript strict passes
- [ ] No console warnings
- [ ] Error handling complete
- [ ] Comments on complex logic
- [ ] No unused imports

**Docs:**
- [ ] README exists
- [ ] Setup instructions clear
- [ ] Architecture explained
- [ ] API documented

---

## 🎓 Copilot Magic Words

Use these to get better responses:

```
"Create [file] that..."
"Implement [feature] by..."
"Fix this code that..."
"Refactor this to..."
"Why does [code] work this way?"
"What are best practices for..."
"Show me an example of..."
"Make this more efficient by..."
```

Good: Specific, with context, clear requirements
Bad: "Create component" (too vague)

---

## ⏱️ Time Estimates by Component

For Copilot-assisted development:

| Component | Est. Time | Difficulty |
|-----------|-----------|------------|
| Frontend UI | 2-3h | Medium |
| Chat API | 2-3h | Medium |
| SDK Wrapper | 2-3h | Hard |
| Database Schema | 1-2h | Medium |
| Ingestion Service | 1.5-2h | Medium |
| Analytics Dashboard | 2-3h | Medium |
| Docker Setup | 1-2h | Easy |
| Documentation | 1-2h | Easy |
| **Total** | **13-20h** | **Medium** |

---

## 🚨 Critical Mistakes to Avoid

1. ❌ Using `any` type in TypeScript
   ✅ Always define explicit types

2. ❌ Blocking SDK log sending
   ✅ Always async, never await in request path

3. ❌ No error handling in async functions
   ✅ Wrap in try/catch or .catch()

4. ❌ Hard-coded API keys in code
   ✅ Always use environment variables

5. ❌ No database indexes
   ✅ Index on frequently queried fields

6. ❌ Missing error boundaries in React
   ✅ Wrap sections in try/catch + error states

7. ❌ Not validating API inputs
   ✅ Use Zod or similar for all endpoints

8. ❌ Deploying without git commit
   ✅ Always commit working changes first

---

## 🏁 Final Checklist Before Submission

```
CODE:
[ ] npm run build succeeds
[ ] npm run test passes
[ ] npx tsc --noEmit passes
[ ] No console.error or warnings
[ ] All files have comments
[ ] No console.log left in production code

FEATURES:
[ ] Chat works end-to-end
[ ] Logs stored in database
[ ] Dashboard shows metrics
[ ] Docker setup works
[ ] All bonus features implemented

DOCUMENTATION:
[ ] README is comprehensive
[ ] Setup instructions work
[ ] Architecture documented
[ ] API endpoints documented
[ ] Examples provided

DEPLOYMENT:
[ ] Frontend deployed to Vercel
[ ] API deployed to Render
[ ] Database accessible
[ ] Live URLs work
[ ] Demo video or link ready

GIT:
[ ] No sensitive data in repo
[ ] Clean commit history
[ ] .gitignore configured
[ ] README in root
[ ] Public repository
```

---

## 📞 When Stuck - Decision Tree

```
Is it a TYPE error?
├─ YES → Check imports, use explicit types
└─ NO → Continue

Is it a DATABASE error?
├─ YES → Check connection, migrations, schema
└─ NO → Continue

Is it a CORS error?
├─ YES → Check CORS config in Express
└─ NO → Continue

Is it a CONNECTIVITY error?
├─ YES → Check ports, .env, docker-compose
└─ NO → Continue

Is it a REACT error?
├─ YES → Check hooks, state, re-renders
└─ NO → Continue

→ Ask Copilot with specific error message
```

---

## 🎬 Ready to Start?

1. **Print this reference** (or pin tab)
2. **Read the main guide** (LLM_INFERENCE_LOGGING_VIBE_GUIDE.md)
3. **Check timeline** (IMPLEMENTATION_TIMELINE.md)
4. **Use Copilot prompts** (COPILOT_PROMPTS.md)
5. **Follow daily checklist**
6. **Submit with confidence** ✨

Good luck! You've got this. 🚀

---

**Last updated:** May 2026
**For:** LLM Inference Logging System Assignment
**Via:** GitHub + Copilot Vibe-Coding
