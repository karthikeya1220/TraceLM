"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Copy, Check, Bot, User } from "lucide-react";

export interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
  createdAt?: string;
}

export function ChatMessage({ role, content, createdAt }: ChatMessageProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy message:", err);
    }
  };

  const isUser = role === "user";
  const formattedTime = createdAt 
    ? new Date(createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) 
    : new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <div className={`flex w-full gap-4 p-5 transition-all ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`flex max-w-[80%] gap-4 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
        
        {/* Avatar */}
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border shadow-sm transition-all
          ${isUser 
            ? "border-zinc-800 bg-zinc-900 text-zinc-300" 
            : "border-indigo-500/20 bg-indigo-500/10 text-indigo-400"
          }`}
        >
          {isUser ? <User size={18} /> : <Bot size={18} />}
        </div>

        {/* Message Container */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">
              {isUser ? "You" : "Assistant"}
            </span>
            <span className="text-[10px] text-zinc-500">{formattedTime}</span>
          </div>

          <div className={`relative group rounded-2xl border px-5 py-3.5 shadow-md text-sm leading-relaxed transition-all duration-300
            ${isUser
              ? "rounded-tr-none border-indigo-500/30 bg-gradient-to-br from-indigo-600 to-indigo-700 text-white shadow-[0_4px_16px_rgba(99,102,241,0.18)]"
              : "rounded-tl-none border-zinc-800/80 bg-gradient-to-b from-zinc-900/50 to-zinc-950/80 text-zinc-300 backdrop-blur-md hover:border-zinc-700/60 shadow-[0_4px_16px_rgba(0,0,0,0.2)]"
            }`}
          >
            {/* Copy Button */}
            <button
              onClick={handleCopy}
              className={`absolute top-2 right-2 p-1.5 rounded-lg border border-zinc-800 bg-zinc-900/90 text-zinc-400 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-zinc-200 transition-all shadow-sm
                ${isUser ? "border-indigo-500 bg-indigo-700/80 text-indigo-100 hover:text-white" : ""}`}
              aria-label="Copy message"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
            </button>

            {/* Content Rendering */}
            <div className="prose prose-invert max-w-none text-inherit">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  pre: ({ children }) => (
                    <pre className="my-2 overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950/90 p-4 text-xs font-mono text-zinc-300">
                      {children}
                    </pre>
                  ),
                  code: ({ className, children, ...props }) => {
                    const match = /language-(\w+)/.exec(className || "");
                    const isInline = !match;
                    return isInline ? (
                      <code className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-xs text-indigo-400 border border-zinc-800/50" {...props}>
                        {children}
                      </code>
                    ) : (
                      <code className={className} {...props}>
                        {children}
                      </code>
                    );
                  },
                  p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                  a: ({ href, children }) => (
                    <a href={href} className="text-indigo-400 underline hover:text-indigo-300 transition-colors" target="_blank" rel="noopener noreferrer">
                      {children}
                    </a>
                  ),
                  ul: ({ children }) => <ul className="mb-2 list-disc pl-5 last:mb-0">{children}</ul>,
                  ol: ({ children }) => <ol className="mb-2 list-decimal pl-5 last:mb-0">{children}</ol>,
                  li: ({ children }) => <li className="mb-1">{children}</li>,
                }}
              >
                {content}
              </ReactMarkdown>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
