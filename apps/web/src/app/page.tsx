"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ConversationSidebar } from "../components/ConversationSidebar";
import { MessageList } from "../components/MessageList";
import { ChatInput } from "../components/ChatInput";
import { useChat } from "../hooks/useChat";
import { useConversations } from "../hooks/useConversations";

function HomeContent() {
  const [chatInputText, setChatInputText] = useState("");
  const {
    conversations,
    loading: conversationsLoading,
    fetchConversations,
    deleteConversation,
  } = useConversations();

  const {
    messages,
    loading: chatLoading,
    error: chatError,
    conversationId,
    fetchMessages,
    sendMessage,
    cancel,
    clearChat,
  } = useChat();

  const searchParams = useSearchParams();
  const router = useRouter();
  const queryId = searchParams.get("id");

  // Load conversations on component mount
  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Sync conversation ID from query params
  useEffect(() => {
    if (queryId && queryId !== conversationId) {
      fetchMessages(queryId);
    } else if (!queryId && conversationId) {
      clearChat();
    }
  }, [queryId, conversationId, fetchMessages, clearChat]);

  const handleSelectConversation = (id: string) => {
    router.push(`/?id=${id}`);
  };

  const handleNewConversation = () => {
    clearChat();
    router.push("/");
  };

  const handleDeleteConversation = async (id: string) => {
    const success = await deleteConversation(id);
    if (success && id === conversationId) {
      handleNewConversation();
    }
  };

  const handleSendMessage = async (
    content: string,
    options: { provider: string; model: string }
  ) => {
    await sendMessage(content, options, (newId) => {
      // Re-fetch conversations list once a new session gets registered in DB
      fetchConversations();
      router.push(`/?id=${newId}`);
    });
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-transparent font-sans">
      {/* Sidebar - Sessions List */}
      <ConversationSidebar
        conversations={conversations}
        activeId={conversationId}
        onSelect={handleSelectConversation}
        onNew={handleNewConversation}
        onDelete={handleDeleteConversation}
        loading={conversationsLoading}
      />

      {/* Main Chat Work Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header bar */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-zinc-900 bg-zinc-950/40 px-6 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <h1 className="text-sm font-semibold text-zinc-200">
              {conversationId
                ? conversations.find((c) => c.id === conversationId)?.title || "Active Session"
                : "New Session"}
            </h1>
            {conversationId && (
              <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-500 border border-zinc-800/80">
                ID: {conversationId.slice(0, 8)}...
              </span>
            )}
          </div>
        </header>

        {/* Message Feed */}
        <MessageList 
          messages={messages} 
          loading={chatLoading} 
          onSuggestionClick={setChatInputText}
        />

        {/* Input Control Console */}
        <ChatInput
          onSend={handleSendMessage}
          onCancel={cancel}
          loading={chatLoading}
          error={chatError}
          text={chatInputText}
          setText={setChatInputText}
        />
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={
      <div className="flex h-screen w-screen items-center justify-center bg-zinc-950 text-zinc-500">
        <div className="animate-pulse">Loading TraceLM...</div>
      </div>
    }>
      <HomeContent />
    </Suspense>
  );
}

