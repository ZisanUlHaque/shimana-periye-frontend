"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  Calendar,
  ChevronRight,
  GraduationCap,
  Loader2,
  Lock,
  LogIn,
  MessageSquareText,
  RotateCcw,
  Send,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useGetMe } from "@/hooks/auth.hook";
import {
  useChatbotSuggestions,
  useSendChatbotMessage,
} from "@/hooks/chatbot.hook";
import type { IChatbotUiMessage } from "@/types/chatbot.type";

const INITIAL_WELCOME_MESSAGE: IChatbotUiMessage = {
  id: "welcome",
  role: "model",
  text: "Hi! I'm your **PUB GradPath AI Advisor**. Ask me about scholarships, IELTS/GRE requirements, SOP reviews, or finding a mentor — in English or Bangla!",
  createdAt: new Date().toISOString(),
};

function renderFormattedText(text: string) {
  const lines = text.split("\n");
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g).map((part, partIdx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={partIdx} className="font-semibold text-foreground">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={partIdx}>{part}</span>;
    });

    const trimmed = line.trim();
    const isBullet = trimmed.startsWith("- ") || trimmed.startsWith("* ");

    return (
      <span
        key={lineIdx}
        className={isBullet ? "block pl-2 py-0.5" : "block min-h-[1rem]"}
      >
        {parts}
      </span>
    );
  });
}

export function ChatbotWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<IChatbotUiMessage[]>([
    INITIAL_WELCOME_MESSAGE,
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: userData } = useGetMe();
  const isAuthenticated = Boolean((userData as any)?.data);

  const { data: suggestionsRes } = useChatbotSuggestions(open);
  const starterSuggestions: string[] = suggestionsRes?.data ?? [
    "Find fully-funded Computer Science Masters",
    "How can a mentor review my SOP?",
    "Show upcoming scholarship deadlines",
  ];

  const { mutate: sendMessage, isPending } = useSendChatbotMessage();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isPending, open]);

  const handleSend = (customText?: string) => {
    if (!isAuthenticated) return;
    const trimmed = (customText ?? input).trim();
    if (!trimmed || isPending) return;

    const userMsg: IChatbotUiMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
      createdAt: new Date().toISOString(),
    };

    const historyPayload = messages
      .filter((m) => m.id !== "welcome")
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInput("");

    sendMessage(
      {
        message: trimmed,
        history: historyPayload,
        currentPath: pathname || "/",
      },
      {
        onSuccess: (res) => {
          const payload = res?.data;
          const aiMsg: IChatbotUiMessage = {
            id: `model-${Date.now()}`,
            role: "model",
            text:
              payload?.reply ||
              "I found some resources in PUB GradPath for you.",
            suggestedOpportunities: payload?.suggestedOpportunities ?? [],
            suggestedMentors: payload?.suggestedMentors ?? [],
            followUpQuestions: payload?.followUpQuestions ?? [],
            createdAt: new Date().toISOString(),
          };
          setMessages((prev) => [...prev, aiMsg]);
        },
        onError: (err: any) => {
          const rawMsg = typeof err?.message === "string" ? err.message : "";
          const isTechnicalUrlError =
            rawMsg.includes("http") ||
            rawMsg.includes("[POST]") ||
            rawMsg.includes("404");

          setMessages((prev) => [
            ...prev,
            {
              id: `err-${Date.now()}`,
              role: "model",
              text: isTechnicalUrlError || !rawMsg
                ? "Sorry, the AI Advisor service is temporarily unavailable. Please try again in a moment."
                : rawMsg,
              createdAt: new Date().toISOString(),
            },
          ]);
        },
      },
    );
  };

  const handleReset = () => {
    setMessages([
      {
        ...INITIAL_WELCOME_MESSAGE,
        createdAt: new Date().toISOString(),
      },
    ]);
    setInput("");
  };

  const showStarterChips = messages.length <= 1;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {/* Expanded Chat Window */}
      {open && (
        <div className="flex h-[540px] max-h-[82vh] w-[calc(100vw-2.5rem)] sm:w-[390px] flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xl animate-in fade-in-0 zoom-in-95 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border/60 bg-gradient-to-r from-primary to-emerald-600 px-4 py-3 text-primary-foreground">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
                <Bot className="size-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold leading-tight">
                    GradPath AI Advisor
                  </h3>
                  <span className="size-2 rounded-full bg-emerald-300 animate-pulse" />
                </div>
                <p className="text-[11px] text-primary-foreground/80">
                  Admissions, Scholarships & Mentors
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleReset}
                title="Clear conversation"
                className="size-8 text-primary-foreground/85 hover:bg-white/15 hover:text-primary-foreground"
              >
                <RotateCcw className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setOpen(false)}
                title="Close chat"
                className="size-8 text-primary-foreground/85 hover:bg-white/15 hover:text-primary-foreground"
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>

          {/* Messages Feed */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 bg-muted/20"
          >
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              const isLatestModel =
                !isUser && idx === messages.length - 1 && !isPending;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-2 ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                      isUser
                        ? "rounded-br-sm bg-primary text-primary-foreground"
                        : "rounded-bl-sm border border-border/70 bg-card text-foreground"
                    }`}
                  >
                    {isUser ? (
                      <span>{msg.text}</span>
                    ) : (
                      <div className="space-y-0.5">
                        {renderFormattedText(msg.text)}
                      </div>
                    )}
                  </div>

                  {/* DB-Grounded Suggested Opportunities */}
                  {!isUser &&
                    msg.suggestedOpportunities &&
                    msg.suggestedOpportunities.length > 0 && (
                      <div className="w-full max-w-[92%] space-y-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1 px-1">
                          <GraduationCap className="size-3 text-primary" />
                          Matching Opportunities
                        </span>
                        {msg.suggestedOpportunities.map((opp) => (
                          <Link
                            key={opp.id}
                            href={`/student/opportunities/${opp.id}`}
                            onClick={() => setOpen(false)}
                            className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-card p-2.5 text-xs transition-all hover:border-primary/50 hover:shadow-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-foreground">
                                {opp.title}
                              </p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {opp.universityName} • {opp.country}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                {opp.fundingTypes?.[0] && (
                                  <Badge
                                    variant="secondary"
                                    className="text-[9px] px-1.5 py-0"
                                  >
                                    {opp.fundingTypes[0].replace(/_/g, " ")}
                                  </Badge>
                                )}
                                {opp.deadline && (
                                  <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-600 dark:text-amber-400">
                                    <Calendar className="size-2.5" />
                                    {new Date(opp.deadline).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            </div>
                            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                          </Link>
                        ))}
                      </div>
                    )}

                  {/* DB-Grounded Suggested Mentors */}
                  {!isUser &&
                    msg.suggestedMentors &&
                    msg.suggestedMentors.length > 0 && (
                      <div className="w-full max-w-[92%] space-y-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1 px-1">
                          <UserCheck className="size-3 text-emerald-600" />
                          Verified Mentors
                        </span>
                        {msg.suggestedMentors.map((m) => (
                          <Link
                            key={m.id}
                            href="/student/mentor-booking"
                            onClick={() => setOpen(false)}
                            className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-card p-2.5 text-xs transition-all hover:border-emerald-500/50 hover:shadow-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Avatar className="size-8 border border-border/60 shrink-0">
                                <AvatarImage src={m.imageUrl || undefined} />
                                <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-bold">
                                  {m.name?.slice(0, 2).toUpperCase() || "MN"}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-foreground">
                                  {m.name}
                                </p>
                                <p className="truncate text-[10px] text-muted-foreground">
                                  {m.designation || "Academic Mentor"}
                                  {m.institution ? ` • ${m.institution}` : ""}
                                </p>
                              </div>
                            </div>
                            <Badge
                              variant="outline"
                              className="shrink-0 text-[10px] border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                            >
                              Book
                            </Badge>
                          </Link>
                        ))}
                      </div>
                    )}

                  {/* Follow-up Question Chips */}
                  {isLatestModel &&
                    msg.followUpQuestions &&
                    msg.followUpQuestions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.followUpQuestions.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => handleSend(q)}
                            className="rounded-full border border-primary/30 bg-primary/5 px-2.5 py-1 text-left text-[11px] font-medium text-primary transition-colors hover:bg-primary/15"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              );
            })}

            {/* Starter Suggestion Chips */}
            {showStarterChips && !isPending && (
              <div className="flex flex-col gap-1.5 pt-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1 px-1">
                  <Sparkles className="size-3 text-primary" />
                  {isAuthenticated ? "Try Asking" : "What I Can Help With"}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {starterSuggestions.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={!isAuthenticated}
                      onClick={() => handleSend(chip)}
                      className={`rounded-xl border border-border/80 bg-card px-2.5 py-1.5 text-left text-[11px] font-medium text-foreground/90 shadow-2xs transition-colors ${
                        isAuthenticated
                          ? "hover:border-primary/50 hover:bg-primary/5 cursor-pointer"
                          : "opacity-75 cursor-not-allowed"
                      }`}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Typing Indicator */}
            {isPending && (
              <div className="flex items-start">
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border border-border/70 bg-card px-3.5 py-2.5 text-xs text-muted-foreground shadow-xs">
                  <Loader2 className="size-3.5 animate-spin text-primary" />
                  <span>GradPath AI is thinking...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input Bar or Login Gate */}
          {isAuthenticated ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2 border-t border-border/60 bg-card p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about scholarships, IELTS, SOP..."
                maxLength={1000}
                disabled={isPending}
                className="h-9 flex-1 rounded-xl border border-input bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <Button
                type="submit"
                size="icon"
                disabled={isPending || !input.trim()}
                className="size-9 shrink-0 rounded-xl"
                aria-label="Send message"
              >
                <Send className="size-4" />
              </Button>
            </form>
          ) : (
            <div className="border-t border-border/60 bg-muted/40 p-3.5">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/20 bg-card p-3 shadow-2xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Lock className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground">
                      Sign in required to chat
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      Log in for personalized AI guidance
                    </p>
                  </div>
                </div>
                <Link href="/login" onClick={() => setOpen(false)}>
                  <Button size="sm" className="h-8 gap-1.5 rounded-lg text-xs shrink-0">
                    <LogIn className="size-3.5" />
                    Sign In
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Close AI Advisor" : "Open AI Advisor"}
        className="group relative flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-emerald-600 px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-200 hover:scale-105 hover:shadow-xl active:scale-95"
      >
        {open ? (
          <X className="size-5" />
        ) : (
          <>
            <span className="relative flex size-5 items-center justify-center">
              <MessageSquareText className="size-5" />
              <span className="absolute -right-1 -top-1 size-2.5 rounded-full bg-amber-300 ring-2 ring-primary animate-pulse" />
            </span>
            <span className="hidden sm:inline">AI Advisor</span>
          </>
        )}
      </button>
    </div>
  );
}
