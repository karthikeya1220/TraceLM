"use client";

import { useState, useCallback, useRef } from "react";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

interface SendMessageOptions {
  provider?: string;
  model?: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export function useChat(initialConversationId: string | null = null) {
  const [conversationId, setConversationId] = useState<string | null>(initialConversationId);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);

  // Fetch messages for a specific conversation
  const fetchMessages = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/chat/${id}`);
      if (!response.ok) {
        throw new Error("Failed to fetch conversation messages");
      }
      const data = await response.json();
      setMessages(data.messages || []);
      setConversationId(id);
    } catch (err: any) {
      setError(err.message || "An error occurred while fetching messages");
    } finally {
      setLoading(false);
    }
  }, []);

  // Cancel ongoing request
  const cancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setLoading(false);
    }
  }, []);

  // Send a message
  const sendMessage = useCallback(async (
    content: string, 
    options: SendMessageOptions = {},
    onConversationCreated?: (id: string) => void
  ) => {
    if (!content.trim()) return;

    setLoading(true);
    setError(null);

    let currentConvId = conversationId;
    
    try {
      // 1. If no conversation exists, create a new one first
      if (!currentConvId) {
        const createRes = await fetch(`${API_BASE_URL}/api/chat/new`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: content.substring(0, 30) + "..." }),
        });
        
        if (!createRes.ok) {
          throw new Error("Failed to start a new conversation");
        }
        
        const createData = await createRes.json();
        currentConvId = createData.conversationId;
        setConversationId(currentConvId);
        if (onConversationCreated && currentConvId) {
          onConversationCreated(currentConvId);
        }
      }

      // Add user message optimistically
      const userMessage: Message = {
        id: Math.random().toString(36).substring(7),
        role: "user",
        content,
        createdAt: new Date().toISOString(),
      };
      
      setMessages((prev) => [...prev, userMessage]);

      // Set up abort controller for cancellation
      const controller = new AbortController();
      abortControllerRef.current = controller;

      // Add placeholder assistant message
      const assistantMessageId = Math.random().toString(36).substring(7);
      const assistantPlaceholder: Message = {
        id: assistantMessageId,
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantPlaceholder]);

      // 2. Call the chat endpoint
      const response = await fetch(`${API_BASE_URL}/api/chat/${currentConvId}/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: content,
          provider: options.provider,
          model: options.model,
          stream: true, // Request streaming
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error("Failed to send message");
      }

      const contentType = response.headers.get("content-type");

      // Check if the response is a stream (e.g. text/event-stream)
      if (contentType && contentType.includes("text/event-stream") && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let assistantContent = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          
          // Server-Sent Events formatting: data: {"token": "xxx"} or data: [DONE]
          const lines = chunk.split("\n");
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            
            if (trimmed.startsWith("data:")) {
              const dataStr = trimmed.slice(5).trim();
              if (dataStr === "[DONE]") {
                break;
              }
              try {
                const parsed = JSON.parse(dataStr);
                if (parsed.token) {
                  assistantContent += parsed.token;
                  // Update the placeholder assistant message in state
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === assistantMessageId
                        ? { ...msg, content: assistantContent }
                        : msg
                    )
                  );
                }
              } catch (e) {
                // Fallback: if data is not JSON, just append raw text
                assistantContent += dataStr;
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === assistantMessageId
                      ? { ...msg, content: assistantContent }
                      : msg
                  )
                );
              }
            }
          }
        }
      } else {
        // Fallback for non-streaming response
        const data = await response.json();
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId
              ? { ...msg, content: data.response }
              : msg
          )
        );
      }
    } catch (err: any) {
      if (err.name === "AbortError") {
        // Request was cancelled, do not treat as a hard error
        return;
      }
      setError(err.message || "An error occurred while sending message");
      // Remove placeholder assistant message if it's empty and we errored out
      setMessages((prev) => prev.filter((msg) => msg.content !== "" || msg.role === "user"));
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, [conversationId]);

  const clearChat = useCallback(() => {
    setMessages([]);
    setConversationId(null);
    setError(null);
    cancel();
  }, [cancel]);

  return {
    messages,
    loading,
    error,
    conversationId,
    setConversationId,
    fetchMessages,
    sendMessage,
    cancel,
    clearChat,
  };
}
