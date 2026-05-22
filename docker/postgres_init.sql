-- Enable pgcrypto for gen_random_uuid() if not enabled
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create conversations table
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255),
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create messages table
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "conversationId" UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role VARCHAR(50) NOT NULL,
  content TEXT NOT NULL,
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create inference_logs table
CREATE TABLE IF NOT EXISTS inference_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "conversationId" UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  "sessionId" VARCHAR(255) UNIQUE NOT NULL,
  model VARCHAR(100) NOT NULL,
  provider VARCHAR(50) NOT NULL,
  "latencyMs" INTEGER NOT NULL,
  "promptTokens" INTEGER NOT NULL,
  "completionTokens" INTEGER NOT NULL,
  "totalTokens" INTEGER NOT NULL,
  status VARCHAR(50) NOT NULL,
  "errorMessage" TEXT,
  "inputPreview" TEXT,
  "outputPreview" TEXT,
  "requestTimestamp" TIMESTAMP WITH TIME ZONE NOT NULL,
  "responseTimestamp" TIMESTAMP WITH TIME ZONE NOT NULL,
  "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance & analytical querying
CREATE INDEX IF NOT EXISTS "idx_messages_conversationId" ON messages("conversationId");
CREATE INDEX IF NOT EXISTS "idx_inference_logs_conversationId" ON inference_logs("conversationId");
CREATE INDEX IF NOT EXISTS "idx_inference_logs_provider_model" ON inference_logs(provider, model);
CREATE INDEX IF NOT EXISTS "idx_inference_logs_createdAt_desc" ON inference_logs("createdAt" DESC);
CREATE INDEX IF NOT EXISTS "idx_inference_logs_status" ON inference_logs(status);
