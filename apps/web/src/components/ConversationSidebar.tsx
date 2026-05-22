"use client";

import React, { useState } from "react";
import { Conversation } from "../hooks/useConversations";
import { MessageSquare, Plus, Trash2, Search, BarChart3, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface ConversationSidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  loading?: boolean;
}

export function ConversationSidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  loading = false,
}: ConversationSidebarProps) {
  const [search, setSearch] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const pathname = usePathname();
  const isDashboard = pathname === "/dashboard";

  const filtered = conversations.filter((c) =>
    (c.title || "Untitled Chat").toLowerCase().includes(search.toLowerCase())
  );

  const handleDeleteClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirmDeleteId === id) {
      onDelete(id);
      setConfirmDeleteId(null);
    } else {
      setConfirmDeleteId(id);
    }
  };

  const cancelDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDeleteId(null);
  };

  return (
    <div className="flex h-full w-80 flex-col border-r border-zinc-900 bg-zinc-950/80 backdrop-blur-md">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between border-b border-zinc-900 p-4">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
            <MessageSquare size={16} />
          </div>
          <span className="font-bold tracking-tight text-zinc-100 text-sm group-hover:text-white transition-colors">
            TraceLM Console
          </span>
        </Link>

        {/* Dashboard Link */}
        <Link 
          href="/dashboard"
          className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-all shadow-sm
            ${isDashboard 
              ? "border-indigo-500/30 bg-indigo-500/10 text-indigo-400 shadow-[0_0_10px_rgba(99,102,241,0.15)]" 
              : "border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700 hover:text-indigo-400"
            }`}
          title="Analytics Dashboard"
        >
          <BarChart3 size={15} />
        </Link>
      </div>

      {/* New Conversation Action */}
      <div className="p-4">
        <button
          onClick={onNew}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer shadow-lg shadow-indigo-600/10"
        >
          <Plus size={14} />
          <span>New Chat</span>
        </button>
      </div>

      {/* Search Filter */}
      <div className="px-4 pb-2">
        <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/40 px-3 py-2 text-zinc-400 focus-within:border-zinc-700 transition-colors">
          <Search size={14} className="text-zinc-500 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chats..."
            className="w-full bg-transparent text-xs text-zinc-300 outline-none placeholder:text-zinc-600"
          />
          {search && (
            <button 
              onClick={() => setSearch("")} 
              className="text-zinc-600 hover:text-zinc-400 cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Conversation Sessions List */}
      <div className="flex-1 overflow-y-auto px-2 pb-4 scrollbar-thin scrollbar-thumb-zinc-900">
        <div className="flex flex-col gap-1">
          {filtered.length === 0 ? (
            <div className="p-4 text-center text-xs text-zinc-600 select-none">
              No chats found
            </div>
          ) : (
            filtered.map((chat) => {
              const isActive = chat.id === activeId;
              const isDeleting = confirmDeleteId === chat.id;

              return (
                <div
                  key={chat.id}
                  onClick={() => onSelect(chat.id)}
                  className={`group relative flex items-center justify-between rounded-xl px-3.5 py-3 cursor-pointer transition-all duration-200 border
                    ${isActive
                      ? "border-indigo-500/20 bg-indigo-500/5 text-indigo-200 shadow-[0_2px_12px_rgba(99,102,241,0.04)]"
                      : "border-transparent text-zinc-400 hover:bg-zinc-900/40 hover:text-zinc-200"
                    }`}
                >
                  <div className="flex items-center gap-2.5 overflow-hidden pr-6">
                    <MessageSquare size={14} className={isActive ? "text-indigo-400" : "text-zinc-500"} />
                    <span className="truncate text-xs font-medium">
                      {chat.title || "Untitled Chat"}
                    </span>
                  </div>

                  {/* Date or Delete Confirmation */}
                  <div className="absolute right-2 flex items-center">
                    {isDeleting ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => handleDeleteClick(e, chat.id)}
                          className="rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-semibold text-white hover:bg-red-500 shadow-sm cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={cancelDelete}
                          className="rounded bg-zinc-800 px-1 py-0.5 text-[9px] font-semibold text-zinc-400 hover:bg-zinc-700 hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={(e) => handleDeleteClick(e, chat.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 rounded-md hover:bg-zinc-800/60 transition-all cursor-pointer text-zinc-500"
                        title="Delete chat"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
