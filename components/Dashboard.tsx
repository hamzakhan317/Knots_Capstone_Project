"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import {
  BookOpen,
  FileText,
  LogOut,
  MessageSquare,
  Plus,
  Search,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";

import { Logo } from "@/components/Logo";
import { MarkdownMessage } from "@/components/MarkdownMessage";
import { UploadPanel } from "@/components/UploadPanel";

type Source = {
  fileName: string;
  documentId: string;
  similarity?: number;
};

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources: Source[];
};

type Conversation = {
  id: string;
  title: string;
  updatedAt: string;
};

type Document = {
  id: string;
  name: string;
  type: "pdf" | "txt";
  size: number;
  chunks: number;
  createdAt: string;
};

export function Dashboard({
  user,
  initialConversations,
  initialDocuments,
}: {
  user: {
    userId: string;
    name: string;
    email: string;
  };
  initialConversations: Conversation[];
  initialDocuments: Document[];
}) {
  /* =========================================================
     STATE
  ========================================================= */

  const [conversations, setConversations] = useState<
    Conversation[]
  >(initialConversations);

  const [documents, setDocuments] = useState<Document[]>(
    initialDocuments,
  );

  const [activeConversation, setActiveConversation] =
    useState<string | null>(
      initialConversations[0]?.id ?? null,
    );

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [sources, setSources] = useState<Source[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [mobileSidebar, setMobileSidebar] =
    useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);

  /* =========================================================
     FILTER CONVERSATIONS
  ========================================================= */

  const filteredConversations = useMemo(
    () =>
      conversations.filter((conversation) =>
        conversation.title
          .toLowerCase()
          .includes(searchTerm.toLowerCase()),
      ),
    [conversations, searchTerm],
  );

  /* =========================================================
     LOAD ACTIVE CONVERSATION
  ========================================================= */

  useEffect(() => {
    if (activeConversation) {
      loadConversation(activeConversation);
    } else {
      setMessages([]);
      setSources([]);
    }
  }, [activeConversation]);

  /* =========================================================
     AUTO SCROLL
  ========================================================= */

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, streaming]);

  /* =========================================================
     LOAD CONVERSATION
  ========================================================= */

  async function loadConversation(id: string) {
    try {
      const response = await fetch(
        `/api/conversations/${id}`,
      );

      /*
       * Conversation may have been deleted already.
       * Do not leave the UI pointing to a deleted ID.
       */
      if (response.status === 404) {
        setActiveConversation(null);
        setMessages([]);
        setSources([]);

        setConversations((prev) =>
          prev.filter(
            (conversation) => conversation.id !== id,
          ),
        );

        return;
      }

      if (!response.ok) {
        return;
      }

      const data = await response.json();

      setMessages(data.messages ?? []);
      setSources([]);
      setMobileSidebar(false);
    } catch (error) {
      console.error(
        "load_conversation_error",
        error,
      );
    }
  }

  /* =========================================================
     REFRESH DOCUMENTS
  ========================================================= */

  async function refreshDocuments() {
    try {
      const response = await fetch("/api/documents");

      if (!response.ok) {
        return;
      }

      const data = await response.json();

      setDocuments(data.documents ?? []);
    } catch (error) {
      console.error(
        "refresh_documents_error",
        error,
      );
    }
  }

  /* =========================================================
     CREATE CONVERSATION
  ========================================================= */

  async function createConversation() {
    try {
      const response = await fetch(
        "/api/conversations",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: "New conversation",
          }),
        },
      );

      if (!response.ok) {
        const data = await response
          .json()
          .catch(() => ({}));

        throw new Error(
          data.error ||
            "Failed to create conversation.",
        );
      }

      const data = await response.json();

      setConversations((prev) => [
        data.conversation,
        ...prev,
      ]);

      setActiveConversation(
        data.conversation.id,
      );

      setMessages([]);
      setSources([]);
      setMobileSidebar(false);
    } catch (error) {
      console.error(
        "create_conversation_error",
        error,
      );

      window.alert(
        error instanceof Error
          ? error.message
          : "Failed to create conversation.",
      );
    }
  }

  /* =========================================================
     DELETE ONE CONVERSATION
  ========================================================= */

  async function deleteConversation(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?\n\nThis cannot be undone.",
    );

    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(
        `/api/conversations/${id}`,
        {
          method: "DELETE",
        },
      );

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error ||
            "Failed to delete conversation.",
        );
      }

      const remaining = conversations.filter(
        (conversation) =>
          conversation.id !== id,
      );

      setConversations(remaining);

      /*
       * If deleted conversation was active,
       * switch to another conversation.
       */
      if (activeConversation === id) {
        const nextConversation =
          remaining[0];

        if (nextConversation) {
          setActiveConversation(
            nextConversation.id,
          );
        } else {
          /*
           * IMPORTANT:
           * No conversations remain.
           */
          setActiveConversation(null);
          setMessages([]);
          setSources([]);
        }
      }
    } catch (error) {
      console.error(
        "delete_conversation_error",
        error,
      );

      window.alert(
        error instanceof Error
          ? error.message
          : "Failed to delete conversation.",
      );
    }
  }

  /* =========================================================
     CLEAR ALL CONVERSATION HISTORY
  ========================================================= */

  async function clearHistory() {
    const confirmed = window.confirm(
      "Clear all conversation history?\n\nThis will permanently delete all conversations and messages.",
    );

    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(
        "/api/conversations/clear",
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error ||
            "Failed to clear conversation history.",
        );
      }

      /*
       * IMPORTANT:
       *
       * The old code forgot to reset activeConversation.
       *
       * That caused:
       *
       * DELETE /api/conversations/clear -> 200
       * GET /api/conversations/<old-id> -> 404
       *
       * because the UI was still trying to load
       * the conversation that had just been deleted.
       */
      setActiveConversation(null);

      setConversations([]);
      setMessages([]);
      setSources([]);

      console.log(
        "Conversation history cleared successfully.",
      );
    } catch (error) {
      console.error(
        "clear_history_error",
        error,
      );

      window.alert(
        error instanceof Error
          ? error.message
          : "Failed to clear conversation history.",
      );
    }
  }

  /* =========================================================
     SEND MESSAGE
  ========================================================= */

  async function sendMessage() {
    const text = input.trim();

    if (!text || streaming) {
      return;
    }

    setInput("");
    setStreaming(true);
    setSources([]);

    const timestamp = Date.now();

    const tempUser: Message = {
      id: `temp-user-${timestamp}`,
      role: "user",
      content: text,
      sources: [],
    };

    const tempAssistant: Message = {
      id: `temp-ai-${timestamp}`,
      role: "assistant",
      content: "",
      sources: [],
    };

    setMessages((prev) => [
      ...prev,
      tempUser,
      tempAssistant,
    ]);

    try {
      /*
       * IMPORTANT:
       *
       * Do NOT send:
       *
       * conversationId: null
       *
       * Your Zod validation may expect an optional
       * string, not null.
       *
       * Instead, only add conversationId when
       * one actually exists.
       */
      const requestBody: {
        message: string;
        conversationId?: string;
      } = {
        message: text,
      };

      if (activeConversation) {
        requestBody.conversationId =
          activeConversation;
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok || !response.body) {
        const data = await response
          .json()
          .catch(() => ({}));

        throw new Error(
          data.error ||
            "Unable to contact the AI.",
        );
      }

      const reader =
        response.body.getReader();

      const decoder = new TextDecoder();

      let buffer = "";
      let answer = "";

      let conversationId =
        activeConversation;

      let currentSources: Source[] = [];

      /* =====================================================
         READ SSE STREAM
      ===================================================== */

      while (true) {
        const { value, done } =
          await reader.read();

        if (done) {
          break;
        }

        buffer += decoder.decode(value, {
          stream: true,
        });

        const events =
          buffer.split("\n\n");

        buffer =
          events.pop() ?? "";

        for (const event of events) {
          const line = event
            .split("\n")
            .find((part) =>
              part.startsWith("data: "),
            );

          if (!line) {
            continue;
          }

          const payload = JSON.parse(
            line.slice(6),
          );

          /* =================================================
             META
          ================================================= */

          if (payload.type === "meta") {
            conversationId =
              payload.conversationId;

            currentSources =
              payload.sources ?? [];

            setSources(currentSources);

            /*
             * If this was a brand-new chat,
             * backend creates conversation ID.
             */
            setActiveConversation(
              payload.conversationId,
            );
          }

          /* =================================================
             TOKEN
          ================================================= */

          else if (
            payload.type === "token"
          ) {
            answer += payload.token;

            setMessages((prev) => {
              const next = [...prev];

              if (next.length === 0) {
                return next;
              }

              next[next.length - 1] = {
                ...next[next.length - 1],
                content: answer,
                sources:
                  currentSources,
              };

              return next;
            });
          }

          /* =================================================
             ERROR
          ================================================= */

          else if (
            payload.type === "error"
          ) {
            throw new Error(
              payload.error ||
                "The AI stream failed.",
            );
          }
        }
      }

      /* =====================================================
         FINAL ASSISTANT MESSAGE
      ===================================================== */

      setMessages((prev) => {
        if (prev.length === 0) {
          return prev;
        }

        const next = [...prev];

        const last =
          next[next.length - 1];

        next[next.length - 1] = {
          ...last,
          content: answer,
          sources: currentSources,
        };

        return next;
      });

      /*
       * Make sure newly created conversation is selected.
       */
      if (
        conversationId &&
        !activeConversation
      ) {
        setActiveConversation(
          conversationId,
        );
      }

      /* =====================================================
         REFRESH CONVERSATION LIST
      ===================================================== */

      const list = await fetch(
        "/api/conversations",
      );

      if (list.ok) {
        const data =
          await list.json();

        setConversations(
          data.conversations ?? [],
        );
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Something went wrong.";

      setMessages((prev) => [
        ...prev.slice(0, -1),
        {
          ...tempAssistant,
          content: `**Error:** ${errorMessage}`,
        },
      ]);

      console.error(
        "send_message_error",
        error,
      );
    } finally {
      setStreaming(false);
    }
  }

  /* =========================================================
     DELETE DOCUMENT
  ========================================================= */

  async function deleteDocument(id: string) {
    const document = documents.find(
      (item) => item.id === id,
    );

    if (!document) {
      console.error(
        "delete_document_error: document not found",
        id,
      );

      return;
    }

    const confirmed = window.confirm(
      `Delete "${document.name}"?\n\nThis will permanently remove the document and its indexed chunks.`,
    );

    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(
        `/api/documents/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        },
      );

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error ||
            "Unable to delete document.",
        );
      }

      /*
       * Remove document immediately from UI.
       */
      setDocuments((prev) =>
        prev.filter(
          (item) => item.id !== id,
        ),
      );

      /*
       * Remove document from retrieved sources.
       */
      setSources((prev) =>
        prev.filter(
          (source) =>
            source.documentId !== id,
        ),
      );

      /*
       * Also remove source badges from existing
       * assistant messages.
       */
      setMessages((prev) =>
        prev.map((message) => ({
          ...message,
          sources:
            message.sources?.filter(
              (source) =>
                source.documentId !== id,
            ) ?? [],
        })),
      );

      console.log(
        `Document "${document.name}" deleted successfully.`,
      );
    } catch (error) {
      console.error(
        "delete_document_error",
        error,
      );

      window.alert(
        error instanceof Error
          ? error.message
          : "Unable to delete document.",
      );
    }
  }

  /* =========================================================
     LOGOUT
  ========================================================= */

  async function logout() {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
      });
    } finally {
      window.location.href = "/login";
    }
  }

  /* =========================================================
     ACTIVE TITLE
  ========================================================= */

  const activeTitle =
    conversations.find(
      (conversation) =>
        conversation.id ===
        activeConversation,
    )?.title ??
    "New conversation";

  /* =========================================================
     UI
  ========================================================= */

  return (
    <div className="min-h-screen overflow-hidden">
      <div className="flex h-screen">

        {/* =================================================
            LEFT SIDEBAR
        ================================================= */}

        <AnimatePresence>
          <motion.aside
            className={`glass fixed inset-y-0 left-0 z-40 flex w-[290px] flex-col border-r border-white/5 bg-[#090c11]/95 lg:static lg:translate-x-0 ${
              mobileSidebar
                ? "translate-x-0"
                : "-translate-x-full lg:translate-x-0"
            }`}
            initial={false}
            animate={{
              x: mobileSidebar
                ? 0
                : undefined,
            }}
          >

            {/* LOGO */}

            <div className="flex h-16 items-center justify-between border-b border-white/5 px-4">
              <Logo />

              <button
                className="rounded-lg p-2 text-slate-500 hover:bg-white/5 hover:text-white lg:hidden"
                onClick={() =>
                  setMobileSidebar(false)
                }
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* NEW CONVERSATION */}

            <div className="p-3">
              <button
                onClick={createConversation}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2.5 text-xs font-medium text-white transition hover:bg-white/[.07]"
              >
                <Plus className="h-4 w-4" />
                New conversation
              </button>
            </div>

            {/* SEARCH */}

            <div className="px-3 pb-2">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-600" />

                <input
                  value={searchTerm}
                  onChange={(event) =>
                    setSearchTerm(
                      event.target.value,
                    )
                  }
                  placeholder="Search chats"
                  className="w-full rounded-lg border border-white/5 bg-black/20 py-2 pl-9 pr-3 text-xs text-white outline-none placeholder:text-slate-700 focus:border-violet-400/30"
                />
              </div>
            </div>

            {/* CONVERSATIONS */}

            <div className="scrollbar flex-1 overflow-y-auto px-2">

              <div className="flex items-center justify-between px-2 pb-2 pt-3">
                <div className="text-[10px] font-semibold uppercase tracking-[.18em] text-slate-700">
                  Conversations
                </div>

                {conversations.length >
                  0 && (
                  <button
                    onClick={clearHistory}
                    title="Clear all history"
                    className="rounded-md p-1.5 text-slate-700 transition hover:bg-red-400/10 hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {filteredConversations.map(
                (conversation) => (
                  <div
                    key={conversation.id}
                    className={`group mb-1 flex w-full items-center rounded-lg transition ${
                      activeConversation ===
                      conversation.id
                        ? "bg-violet-500/10"
                        : "hover:bg-white/[.03]"
                    }`}
                  >

                    {/* CONVERSATION */}

                    <button
                      onClick={() =>
                        setActiveConversation(
                          conversation.id,
                        )
                      }
                      className={`flex min-w-0 flex-1 items-center gap-2 px-3 py-2.5 text-left text-xs ${
                        activeConversation ===
                        conversation.id
                          ? "text-violet-200"
                          : "text-slate-500 group-hover:text-slate-300"
                      }`}
                    >
                      <MessageSquare className="h-3.5 w-3.5 shrink-0" />

                      <span className="truncate">
                        {
                          conversation.title
                        }
                      </span>
                    </button>

                    {/* DELETE CONVERSATION */}

                    <button
                      onClick={() =>
                        deleteConversation(
                          conversation.id,
                        )
                      }
                      title="Delete conversation"
                      className="mr-1 rounded-md p-1.5 text-slate-700 opacity-0 transition hover:bg-red-400/10 hover:text-red-300 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ),
              )}

              {filteredConversations.length ===
                0 && (
                <div className="px-3 py-8 text-center text-xs text-slate-700">
                  No conversations yet.
                </div>
              )}
            </div>

            {/* USER */}

            <div className="border-t border-white/5 p-3">
              <div className="mb-2 flex items-center gap-3 rounded-xl bg-white/[.02] p-2.5">

                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10 text-violet-300">
                  <UserRound className="h-4 w-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-white">
                    {user.name}
                  </div>

                  <div className="truncate text-[10px] text-slate-600">
                    {user.email}
                  </div>
                </div>
              </div>

              <button
                onClick={logout}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-white/[.03] hover:text-slate-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </motion.aside>
        </AnimatePresence>

        {/* =================================================
            MAIN
        ================================================= */}

        <main className="flex min-w-0 flex-1 flex-col">

          {/* HEADER */}

          <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/5 px-4 lg:px-7">

            {/* LEFT */}

            <div className="flex items-center gap-3">

              <button
                onClick={() =>
                  setMobileSidebar(true)
                }
                className="rounded-lg p-2 text-slate-500 hover:bg-white/5 hover:text-white lg:hidden"
              >
                <BookOpen className="h-5 w-5" />
              </button>

              <div>
                <div className="flex items-center gap-2 text-sm font-medium text-white">
                  {activeTitle}

                  <span className="rounded-full border border-emerald-400/15 bg-emerald-400/5 px-1.5 py-0.5 text-[9px] text-emerald-300">
                    LIVE
                  </span>
                </div>

                <div className="text-[10px] text-slate-700">
                  Private workspace · Groq
                  inference
                </div>
              </div>
            </div>

            {/* RIGHT */}

            <div className="flex items-center gap-2">

              <div className="hidden items-center gap-2 rounded-full border border-white/5 bg-white/[.02] px-3 py-1.5 text-[10px] text-slate-500 sm:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                Vector search ready
              </div>

              <button
                onClick={() =>
                  setUploadOpen(true)
                }
                className="flex items-center gap-2 rounded-lg bg-violet-500 px-3 py-2 text-xs font-medium text-white transition hover:bg-violet-400"
              >
                <Upload className="h-4 w-4" />

                <span className="hidden sm:inline">
                  Upload
                </span>
              </button>

              <button
                className="rounded-lg p-2 text-slate-600 hover:bg-white/5 hover:text-slate-300"
                title="Settings"
              >
                <Settings2 className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* CONTENT */}

          <div className="flex min-h-0 flex-1">

            {/* CHAT */}

            <section className="relative flex min-w-0 flex-1 flex-col">

              <div
                ref={scrollRef}
                className="scrollbar flex-1 overflow-y-auto"
              >
                <div className="mx-auto w-full max-w-4xl px-4 py-8 lg:px-8">

                  {messages.length === 0 ? (
                    <EmptyState
                      onSuggestion={(text) =>
                        setInput(text)
                      }
                    />
                  ) : (
                    <div className="space-y-7">

                      {messages.map(
                        (message) => (
                          <motion.div
                            key={message.id}
                            initial={{
                              opacity: 0,
                              y: 8,
                            }}
                            animate={{
                              opacity: 1,
                              y: 0,
                            }}
                            className={`flex gap-3 ${
                              message.role ===
                              "user"
                                ? "justify-end"
                                : "justify-start"
                            }`}
                          >

                            {message.role ===
                              "assistant" && (
                              <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-300">
                                <Sparkles className="h-3.5 w-3.5" />
                              </div>
                            )}

                            <div
                              className={`max-w-[88%] ${
                                message.role ===
                                "user"
                                  ? "rounded-2xl rounded-br-md bg-white/[.07] px-4 py-3"
                                  : "pt-1"
                              }`}
                            >

                              {message.role ===
                              "user" ? (
                                <div className="whitespace-pre-wrap text-sm leading-7 text-slate-100">
                                  {
                                    message.content
                                  }
                                </div>
                              ) : (
                                <MarkdownMessage
                                  content={
                                    message.content ||
                                    "Thinking…"
                                  }
                                />
                              )}

                              {message.role ===
                                "assistant" &&
                                message.sources
                                  ?.length >
                                  0 && (
                                  <div className="mt-4 flex flex-wrap gap-2">
                                    {message.sources.map(
                                      (
                                        source,
                                        index,
                                      ) => (
                                        <div
                                          key={`${source.documentId}-${index}`}
                                          className="rounded-lg border border-white/5 bg-white/[.02] px-2.5 py-1.5 text-[10px] text-slate-500"
                                        >
                                          <FileText className="mr-1 inline h-3 w-3" />

                                          {
                                            source.fileName
                                          }
                                        </div>
                                      ),
                                    )}
                                  </div>
                                )}
                            </div>
                          </motion.div>
                        ),
                      )}

                      {streaming && (
                        <div className="ml-10 text-[10px] text-slate-700">
                          Generating with
                          Groq…
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* INPUT */}

              <div className="border-t border-white/5 bg-[#07090d]/80 p-4 backdrop-blur-xl">
                <div className="mx-auto max-w-4xl">

                  {sources.length > 0 && (
                    <div className="mb-3 flex items-center gap-2 overflow-x-auto">
                      <span className="shrink-0 text-[10px] uppercase tracking-[.16em] text-slate-700">
                        Retrieved
                      </span>

                      {sources
                        .slice(0, 4)
                        .map(
                          (
                            source,
                            index,
                          ) => (
                            <span
                              key={`${source.documentId}-${index}`}
                              className="shrink-0 rounded-full border border-violet-400/10 bg-violet-400/5 px-2.5 py-1 text-[10px] text-violet-200"
                            >
                              {
                                source.fileName
                              }
                            </span>
                          ),
                        )}
                    </div>
                  )}

                  <div className="glass flex items-end gap-2 rounded-2xl p-2 shadow-2xl shadow-black/20">

                    <textarea
                      value={input}
                      onChange={(event) =>
                        setInput(
                          event.target.value,
                        )
                      }
                      onKeyDown={(event) => {
                        if (
                          event.key ===
                            "Enter" &&
                          !event.shiftKey
                        ) {
                          event.preventDefault();
                          sendMessage();
                        }
                      }}
                      rows={1}
                      maxLength={8000}
                      placeholder="Ask your knowledge base anything…"
                      className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-slate-700"
                    />

                    <button
                      onClick={sendMessage}
                      disabled={
                        !input.trim() ||
                        streaming
                      }
                      className="mb-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500 text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-2 text-center text-[10px] text-slate-700">
                    Hamza's AI can make
                    mistakes. Verify
                    important information
                    against your source
                    documents.
                  </div>
                </div>
              </div>
            </section>

            {/* =================================================
                KNOWLEDGE BASE SIDEBAR
            ================================================= */}

            <aside className="hidden w-[300px] shrink-0 flex-col border-l border-white/5 bg-black/10 lg:flex">

              <div className="flex h-16 items-center justify-between border-b border-white/5 px-5">

                <div>
                  <div className="text-xs font-semibold text-white">
                    Knowledge base
                  </div>

                  <div className="text-[10px] text-slate-700">
                    {documents.length}{" "}
                    documents indexed
                  </div>
                </div>

                <button
                  onClick={() =>
                    setUploadOpen(true)
                  }
                  className="rounded-lg bg-violet-500/10 p-2 text-violet-300 hover:bg-violet-500/20"
                  title="Upload document"
                >
                  <Upload className="h-4 w-4" />
                </button>
              </div>

              <div className="scrollbar h-[calc(100%-64px)] overflow-y-auto p-3">

                {/* UPLOAD BOX */}

                <button
                  onClick={() =>
                    setUploadOpen(true)
                  }
                  className="mb-3 flex w-full items-center gap-3 rounded-xl border border-dashed border-white/8 bg-white/[.02] p-3 text-left transition hover:border-violet-400/30 hover:bg-violet-500/[.03]"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/10 text-violet-300">
                    <Upload className="h-4 w-4" />
                  </div>

                  <div>
                    <div className="text-xs font-medium text-white">
                      Upload document
                    </div>

                    <div className="mt-0.5 text-[10px] text-slate-700">
                      PDF or TXT
                    </div>
                  </div>
                </button>

                {/* =================================================
                    DOCUMENT LIST
                ================================================= */}

                {documents.map((document) => (
                  <div
                    key={document.id}
                    className="group mb-2 rounded-xl border border-white/5 bg-white/[.015] p-3 transition hover:border-white/10"
                  >
                    <div className="flex items-start gap-2">

                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />

                      <div className="min-w-0 flex-1">

                        <div className="truncate text-xs font-medium text-slate-300">
                          {document.name}
                        </div>

                        <div className="mt-1 text-[10px] text-slate-600">
                          {document.chunks}{" "}
                          chunks ·{" "}
                          {(
                            document.size /
                            1024
                          ).toFixed(0)}{" "}
                          KB
                        </div>
                      </div>

                      {/* DELETE DOCUMENT */}

                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          deleteDocument(
                            document.id,
                          );
                        }}
                        className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-red-500/10 hover:text-red-400"
                        title={`Delete ${document.name}`}
                        aria-label={`Delete ${document.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}

                {/* EMPTY */}

                {documents.length ===
                  0 && (
                  <div className="py-10 text-center">
                    <BookOpen className="mx-auto mb-3 h-6 w-6 text-slate-800" />

                    <p className="text-xs text-slate-700">
                      Your knowledge base
                      is empty.
                    </p>
                  </div>
                )}

                {/* PIPELINE */}

                <div className="mt-6 rounded-xl border border-white/5 bg-white/[.02] p-3">

                  <div className="mb-2 flex items-center gap-2 text-[10px] uppercase tracking-[.16em] text-slate-600">
                    <Sparkles className="h-3 w-3" />
                    Pipeline
                  </div>

                  <div className="space-y-2 text-[10px] text-slate-700">

                    <div className="flex justify-between">
                      <span>
                        Chunking
                      </span>

                      <span className="text-emerald-300">
                        Ready
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span>
                        Vectorize
                      </span>

                      <span className="text-emerald-300">
                        Ready
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span>
                        LLM
                      </span>

                      <span className="text-emerald-300">
                        Groq
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </main>
      </div>

      {/* =====================================================
          UPLOAD PANEL
      ===================================================== */}

      <UploadPanel
        open={uploadOpen}
        onClose={() =>
          setUploadOpen(false)
        }
        onUploaded={refreshDocuments}
      />
    </div>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function EmptyState({
  onSuggestion,
}: {
  onSuggestion: (text: string) => void;
}) {
  const suggestions = [
    "Summarize my uploaded documents",
    "What are the most important ideas?",
    "Compare the key points across my files",
    "Create a concise study guide",
  ];

  return (
    <div className="flex min-h-[58vh] flex-col items-center justify-center text-center">

      <motion.div
        initial={{
          scale: 0.9,
          opacity: 0,
        }}
        animate={{
          scale: 1,
          opacity: 1,
        }}
        className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/15 bg-violet-500/10 shadow-[0_0_50px_rgba(124,92,255,.12)]"
      >
        <Sparkles className="h-7 w-7 text-violet-300" />
      </motion.div>

      <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
        Ask your knowledge.
      </h1>

      <p className="mt-3 max-w-lg text-sm leading-6 text-slate-600">
        Upload documents and turn
        them into a private,
        searchable AI workspace
        powered by semantic
        retrieval and Groq.
      </p>

      <div className="mt-8 grid w-full max-w-2xl gap-2 sm:grid-cols-2">

        {suggestions.map(
          (suggestion) => (
            <button
              key={suggestion}
              onClick={() =>
                onSuggestion(
                  suggestion,
                )
              }
              className="rounded-xl border border-white/5 bg-white/[.02] px-4 py-3 text-left text-xs text-slate-500 transition hover:border-violet-400/20 hover:bg-violet-500/[.03] hover:text-slate-300"
            >
              {suggestion}
            </button>
          ),
        )}

      </div>
    </div>
  );
}