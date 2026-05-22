"use client";

import { useEffect, useRef } from "react";
import { ChatMessage } from "./ChatMessage";
import { Message } from "../hooks/useChat";
import { MessageSquare, Sparkles } from "lucide-react";

interface MessageListProps {
  messages: Message[];
  loading: boolean;
}

export function MessageList({ messages, loading }: MessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom on new messages or loading state
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    
    // Smooth scroll behavior
    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth"
    });
  }, [messages, loading]);

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-8 text-center bg-zinc-950">
        <div className="relative mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/60 shadow-lg backdrop-blur-md">
          <MessageSquare className="text-zinc-500" size={28} />
          <Sparkles className="absolute -top-1 -right-1 text-indigo-400 animate-pulse" size={16} />
        </div>
        <h2 className="mb-2 text-lg font-semibold tracking-tight text-zinc-200">
          TraceLM Chat
        </h2>
        <p className="max-w-md text-sm leading-relaxed text-zinc-500">
          Start a conversation below. All requests, responses, latencies, and token logs are captured asynchronously and recorded for analytics.
        </p>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      className="flex-1 overflow-y-auto bg-zinc-950 px-4 py-6 scrollbar-thin scrollbar-track-zinc-950 scrollbar-thumb-zinc-900"
    >
      <div className="mx-auto max-w-4xl divide-y divide-zinc-900/40">
        {messages.map((msg) => (
          <ChatMessage 
            key={msg.id} 
            role={msg.role} 
            content={msg.content} 
            createdAt={msg.createdAt}
          />
        ))}

        {/* Typing Loading Wave Indicator */}
        {loading && messages[messages.length - 1]?.role === "user" && (
          <div className="flex w-full gap-4 p-5 justify-start">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-400">
              <Sparkles size={18} className="animate-spin" style={{ animationDuration: '3s' }} />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">
                Assistant
              </span>
              <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-none border border-zinc-800/80 bg-zinc-950/70 px-5 py-4 text-zinc-400 backdrop-blur-md shadow-md">
                <span className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
