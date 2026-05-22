"use client";

import React, { useState, useRef, useEffect } from "react";
import { Send, Square, AlertCircle, Cpu } from "lucide-react";

interface ChatInputProps {
  onSend: (message: string, options: { provider: string; model: string }) => void;
  onCancel: () => void;
  loading: boolean;
  error: string | null;
  text?: string;
  setText?: (val: string) => void;
}

const PROVIDERS = [
  { id: "openai", name: "OpenAI", models: ["gpt-4", "gpt-3.5-turbo"] },
  { id: "claude", name: "Anthropic Claude", models: ["claude-3-opus", "claude-3-sonnet"] },
  { id: "gemini", name: "Google Gemini", models: ["gemini-1.5-pro", "gemini-1.5-flash"] }
];

export function ChatInput({ onSend, onCancel, loading, error, text: outerText, setText: outerSetText }: ChatInputProps) {
  const [internalText, setInternalText] = useState("");
  const text = outerText !== undefined ? outerText : internalText;
  const setText = outerSetText !== undefined ? outerSetText : setInternalText;
  const [providerIndex, setProviderIndex] = useState(0);
  const [modelIndex, setModelIndex] = useState(0);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const selectedProvider = PROVIDERS[providerIndex];
  const selectedModel = selectedProvider.models[modelIndex];

  // Adjust text area height dynamically
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    
    // Reset height to compute scrollHeight
    textarea.style.height = "auto";
    // Set to scrollHeight up to max-height
    textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
  }, [text]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!text.trim() || loading) return;

    onSend(text, {
      provider: selectedProvider.id,
      model: selectedModel
    });
    setText("");
    
    // Focus back to input
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 10);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="w-full border-t border-zinc-800 bg-zinc-950/80 backdrop-blur-md p-4">
      <div className="mx-auto max-w-4xl">
        {/* Error Alert */}
        {error && (
          <div className="mb-3 flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400">
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {/* Header Actions: Provider / Model Selection */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-zinc-400">
              <Cpu size={13} className="text-indigo-400" />
              <span className="font-medium">Model Selector</span>
            </div>

            {/* Provider Select */}
            <select
              value={providerIndex}
              onChange={(e) => {
                const idx = parseInt(e.target.value);
                setProviderIndex(idx);
                setModelIndex(0); // reset model
              }}
              disabled={loading}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-zinc-300 outline-none focus:border-indigo-500 hover:border-zinc-700 transition-colors"
            >
              {PROVIDERS.map((prov, idx) => (
                <option key={prov.id} value={idx}>
                  {prov.name}
                </option>
              ))}
            </select>

            {/* Model Select */}
            <select
              value={modelIndex}
              onChange={(e) => setModelIndex(parseInt(e.target.value))}
              disabled={loading}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-zinc-300 outline-none focus:border-indigo-500 hover:border-zinc-700 transition-colors"
            >
              {selectedProvider.models.map((model, idx) => (
                <option key={model} value={idx}>
                  {model}
                </option>
              ))}
            </select>

            <div className="ml-auto text-zinc-500 select-none">
              {text.length} chars
            </div>
          </div>

          {/* Main Input Box */}
          <div className="relative flex items-end rounded-2xl border border-zinc-800 bg-zinc-900/40 p-2 focus-within:border-indigo-500/80 focus-within:ring-1 focus-within:ring-indigo-500/10 focus-within:shadow-[0_0_20px_rgba(99,102,241,0.06)] hover:border-zinc-700 transition-all duration-300">
            <textarea
              ref={textareaRef}
              rows={1}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything..."
              disabled={loading}
              className="flex-1 resize-none bg-transparent px-3 py-2 text-sm text-zinc-200 outline-none placeholder:text-zinc-500 max-h-[180px] min-h-[40px] leading-relaxed"
            />

            <div className="flex h-10 items-center px-1.5">
              {loading ? (
                <button
                  type="button"
                  onClick={onCancel}
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white transition-colors cursor-pointer shadow-sm"
                  aria-label="Cancel response generation"
                >
                  <Square size={13} fill="currentColor" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!text.trim()}
                  className={`flex h-8 w-8 items-center justify-center rounded-xl text-white transition-all duration-200 shadow-md
                    ${text.trim()
                      ? "bg-gradient-to-br from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 hover:scale-105 hover:shadow-lg hover:shadow-indigo-500/25 active:scale-95 cursor-pointer"
                      : "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                    }`}
                  aria-label="Send message"
                >
                  <Send size={13} />
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
