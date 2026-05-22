import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { createLLMClient } from "@repo/sdk";

const prisma = new PrismaClient();
const router = Router();

// Instantiate LLM Client
const llmClient = createLLMClient({
  ingestionUrl: process.env.INGESTION_URL || "http://localhost:3001/ingest",
  apiKeys: {
    openai: process.env.OPENAI_API_KEY,
    anthropic: process.env.ANTHROPIC_API_KEY,
  },
});

// GET /api/conversations
router.get("/conversations", async (req, res) => {
  try {
    const conversations = await prisma.conversation.findMany({
      orderBy: {
        updatedAt: "desc",
      },
    });
    res.json({ conversations });
  } catch (error) {
    console.error("[API] Failed to get conversations:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/chat/new
router.post("/chat/new", async (req, res) => {
  try {
    const { title } = req.body;
    const conversation = await prisma.conversation.create({
      data: {
        title: title || "Untitled Chat",
      },
    });
    res.status(201).json({ conversationId: conversation.id });
  } catch (error) {
    console.error("[API] Failed to create conversation:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/chat/:id
router.get("/chat/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        messages: {
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });

    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    res.json(conversation);
  } catch (error) {
    console.error("[API] Failed to retrieve conversation:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/chat/:id
router.delete("/chat/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.conversation.delete({
      where: { id },
    });
    res.json({ success: true });
  } catch (error) {
    console.error("[API] Failed to delete conversation:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/chat/:id/message
router.post("/chat/:id/message", async (req, res) => {
  try {
    const { id } = req.params;
    const { message, provider = "openai", model, stream = false } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    // 1. Ensure conversation exists
    let conversation = await prisma.conversation.findUnique({
      where: { id },
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          id,
          title: message.substring(0, 30) + "...",
        },
      });
    } else {
      if (conversation.title === "Untitled Chat" || !conversation.title) {
        await prisma.conversation.update({
          where: { id },
          data: { title: message.substring(0, 30) + "..." },
        });
      }
    }

    // 2. Save user message to database
    await prisma.message.create({
      data: {
        conversationId: id,
        role: "user",
        content: message,
      },
    });

    // 3. Fetch past messages for context
    const previousMessages = await prisma.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: "asc" },
    });

    const llmMessages = previousMessages.map((msg) => ({
      role: msg.role as "user" | "assistant" | "system",
      content: msg.content,
    }));

    const providerType = provider === "anthropic" ? "anthropic" : "openai";

    if (stream) {
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      try {
        const streamResponse = await llmClient.sendMessageStream(llmMessages, {
          provider: providerType,
          model,
          conversationId: id,
        });

        let assistantResponse = "";
        let isAborted = false;

        req.on("close", () => {
          isAborted = true;
        });

        for await (const chunk of streamResponse.stream) {
          if (isAborted) break;
          assistantResponse += chunk;
          res.write(`data: ${JSON.stringify({ token: chunk })}\n\n`);
        }

        if (!isAborted) {
          res.write("data: [DONE]\n\n");
          res.end();

          // Save assistant message to database
          await prisma.message.create({
            data: {
              conversationId: id,
              role: "assistant",
              content: assistantResponse,
            },
          });

          // Touch updated timestamp
          await prisma.conversation.update({
            where: { id },
            data: { updatedAt: new Date() },
          });
        }
      } catch (err: any) {
        console.error("[API] LLM Stream error:", err);
        res.write(`data: ${JSON.stringify({ error: err.message || "Inference failed" })}\n\n`);
        res.end();
      }
    } else {
      try {
        const result = await llmClient.sendMessage(llmMessages, {
          provider: providerType,
          model,
          conversationId: id,
        });

        await prisma.message.create({
          data: {
            conversationId: id,
            role: "assistant",
            content: result.response,
          },
        });

        await prisma.conversation.update({
          where: { id },
          data: { updatedAt: new Date() },
        });

        res.json({ response: result.response });
      } catch (err: any) {
        console.error("[API] LLM error:", err);
        res.status(500).json({ error: err.message || "Inference failed" });
      }
    }
  } catch (error) {
    console.error("[API] Chat message route error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
