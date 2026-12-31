"use client";

import React, { useState } from "react";
import { Building2, MessageSquare, Plus, RefreshCw, Send, Loader2, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import toast from "react-hot-toast";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { usePermission } from "@/hooks/usePermission";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { useOperationsSchoolContext } from "@/hooks/useOperationsSchoolContext";
import type { MessageBubbleItem, MessageThread } from "../types/messages.types";
import NewMessageDrawer from "../components/NewMessageDrawer";
import { Select } from "@/shared_components/Commons/Select";

const MessageBubble = React.memo(function MessageBubble({
    msg
}: {
    msg: MessageBubbleItem;
}) {
    return (
        <div className={`flex ${msg.isMine ? "justify-end" : "justify-start"}`}>
            <div
                className={`max-w-[78%] rounded-xl px-3.5 py-2.5 text-xs ${
                    msg.isMine
                        ? "bg-black text-white"
                        : "bg-neutral-100 text-black border border-light-border"
                }`}
            >
                {!msg.isMine && (
                    <p className="text-[10px] font-semibold text-black/60 mb-1">
                        {msg.senderName}
                    </p>
                )}
                <p className="whitespace-pre-wrap leading-relaxed">{msg.body}</p>
                <p
                    className={`text-[10px] mt-1 tabular-nums ${
                        msg.isMine ? "text-white/60" : "text-black/45"
                    }`}
                >
                    {new Date(msg.createdAt).toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit"
                    })}
                </p>
            </div>
        </div>
    );
});

function MessagesContent() {
    const qc = useQueryClient();
    const { can, isSuperAdmin: isSA, isSchoolAdmin, is: isRole } = usePermission();
    const canSend = can("message.send");
    const canBroadcast = isSA || isSchoolAdmin || isRole("TEACHER");

    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        needsSchoolSelection
    } = useOperationsSchoolContext();

    const [filter, setFilter] = useState<"" | "DIRECT" | "BROADCAST">("");
    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebounce(searchQuery.trim(), 300);
    const [page, setPage] = useState(1);
    const [activeThreadId, setActiveThreadId] = useState<number | null>(null);
    const [replyText, setReplyText] = useState("");
    const [showNewDrawer, setShowNewDrawer] = useState(false);

    const { data: threadsRes, isFetching: refreshing, refetch } = useQuery({
        queryKey: ["messages", "threads", activeSchoolId, filter, page, debouncedSearch],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/messages/threads`, {
                params: {
                    ...(isSuperAdmin && activeSchoolId ? { instituteId: activeSchoolId } : {}),
                    ...(filter ? { threadType: filter } : {}),
                    ...(debouncedSearch ? { search: debouncedSearch } : {}),
                    page,
                    limit: 20
                }
            });
            return {
                data: (res.data?.data || []) as MessageThread[],
                pagination: res.data?.pagination || {
                    total: (res.data?.data || []).length,
                    page,
                    limit: 20,
                    totalPages: 1
                }
            };
        },
        placeholderData: keepPreviousData,
        enabled: Boolean(activeSchoolId),
        staleTime: 15_000,
        refetchInterval: 30_000,
        refetchOnWindowFocus: false
    });
    const threads = threadsRes?.data || [];
    const threadsPagination = threadsRes?.pagination || { total: 0, page, limit: 20, totalPages: 1 };

    const { data: activeDetail, isLoading: detailLoading } = useQuery<{
        thread: MessageThread;
        messages: MessageBubbleItem[];
    }>({
        queryKey: ["messages", "detail", activeThreadId],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/messages/threads/${activeThreadId}`);
            qc.invalidateQueries({ queryKey: ["messages", "threads"] });
            return res.data?.data;
        },
        enabled: Boolean(activeThreadId),
        staleTime: 10_000,
        refetchInterval: 20_000,
        refetchOnWindowFocus: false
    });

    const replyMutation = useMutation({
        mutationFn: () =>
            ApiClient.post(`${BASE_URL}/messages/threads/${activeThreadId}/reply`, {
                body: replyText.trim()
            }),
        onSuccess: () => {
            setReplyText("");
            qc.invalidateQueries({ queryKey: ["messages", "detail", activeThreadId] });
            qc.invalidateQueries({ queryKey: ["messages", "threads"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to send reply"))
    });

    return (
        <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Messages</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Direct conversations and role-targeted broadcasts with unread tracking.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {isSuperAdmin && (
                        <div className="flex items-center gap-2">
                            <Building2 size={14} className="text-black/50" />
                            <Select
                                size="sm"
                                value={selectedSchoolSlug}
                                onChange={(val) => {
                                    setSelectedSchoolSlug(val);
                                    setActiveThreadId(null);
                                }}
                                className="min-w-[190px]"
                                options={[
                                    { value: "", label: "Select School Campus..." },
                                    ...schools.map((s) => ({ value: s.schoolSlug, label: String(s.schoolName) }))
                                ]}
                            />
                        </div>
                    )}
                    {activeSchoolId && (
                        <>
                            <button
                                type="button"
                                onClick={() => refetch()}
                                className="h-9 w-9 rounded-lg border border-light-border bg-white flex items-center justify-center hover:bg-neutral-50 cursor-pointer"
                                title="Refresh"
                            >
                                <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
                            </button>
                            {canSend && (
                                <button
                                    type="button"
                                    onClick={() => setShowNewDrawer(true)}
                                    className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-neutral-800"
                                >
                                    <Plus size={14} /> New Message
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>

            {needsSchoolSelection ? (
                <div className="rounded-xl border border-dashed border-light-border bg-neutral-50/50 py-16 text-center">
                    <MessageSquare size={28} className="mx-auto text-black/25 mb-2" />
                    <p className="text-sm font-semibold text-black/70">Select a school campus</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 rounded-xl border border-light-border bg-white overflow-hidden min-h-[540px]">
                    {/* Left Pane: Thread List */}
                    <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-light-border flex flex-col">
                        <div className="p-3 border-b border-light-border space-y-2">
                            <div className="relative">
                                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-black/40 pointer-events-none" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setPage(1);
                                    }}
                                    placeholder="Search conversations..."
                                    className="w-full h-8 pl-8 pr-3 rounded-md border border-light-border bg-neutral-50/60 text-xs text-black placeholder:text-black/40 outline-none focus:bg-white focus:border-black/40"
                                />
                            </div>
                            <div className="flex items-center gap-1">
                                {[
                                    { label: "All", value: "" },
                                    { label: "Direct", value: "DIRECT" },
                                    { label: "Broadcast", value: "BROADCAST" }
                                ].map((t) => (
                                    <button
                                        key={t.label}
                                        type="button"
                                        onClick={() => {
                                            setFilter(t.value as any);
                                            setPage(1);
                                        }}
                                        className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                                            filter === t.value
                                                ? "bg-black text-white"
                                                : "text-black/60 hover:bg-neutral-100"
                                        }`}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="flex-1 overflow-y-auto divide-y divide-light-border">
                            {threads.length === 0 ? (
                                <div className="p-8 text-center text-xs text-black/45">
                                    No conversations yet.
                                </div>
                            ) : (
                                threads.map((thread) => (
                                    <button
                                        key={thread.id}
                                        type="button"
                                        onClick={() => setActiveThreadId(thread.id)}
                                        className={`w-full text-left p-3.5 transition cursor-pointer ${
                                            activeThreadId === thread.id
                                                ? "bg-neutral-100"
                                                : "hover:bg-neutral-50"
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <p className="text-xs font-semibold text-black truncate">
                                                {thread.subject}
                                            </p>
                                            {thread.unreadCount > 0 && (
                                                <span className="px-1.5 py-0.5 rounded-full bg-black text-white text-[10px] font-bold tabular-nums shrink-0">
                                                    {thread.unreadCount}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[11px] text-black/50 mt-0.5">
                                            {thread.threadType === "BROADCAST"
                                                ? `Broadcast → ${thread.targetAudience}`
                                                : `${thread.creatorName}${thread.recipientName ? ` ↔ ${thread.recipientName}` : ""}`}
                                        </p>
                                        {thread.lastMessagePreview && (
                                            <p className="text-[11px] text-black/60 line-clamp-1 mt-1">
                                                {thread.lastMessagePreview}
                                            </p>
                                        )}
                                    </button>
                                ))
                            )}
                        </div>
                        {threadsPagination.totalPages > 1 && (
                            <div className="p-2.5 border-t border-light-border flex items-center justify-between text-[11px] text-black/55 bg-neutral-50/40">
                                <span className="tabular-nums">
                                    Page {threadsPagination.page} of {threadsPagination.totalPages}
                                </span>
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        disabled={threadsPagination.page <= 1}
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                        className="p-1 rounded border border-light-border bg-white disabled:opacity-40 cursor-pointer"
                                    >
                                        <ChevronLeft size={13} />
                                    </button>
                                    <button
                                        type="button"
                                        disabled={threadsPagination.page >= threadsPagination.totalPages}
                                        onClick={() =>
                                            setPage((p) => Math.min(threadsPagination.totalPages, p + 1))
                                        }
                                        className="p-1 rounded border border-light-border bg-white disabled:opacity-40 cursor-pointer"
                                    >
                                        <ChevronRight size={13} />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right Pane: Conversation */}
                    <div className="lg:col-span-8 flex flex-col">
                        {!activeThreadId ? (
                            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
                                <MessageSquare size={28} className="text-black/20 mb-2" />
                                <p className="text-sm font-semibold text-black/60">
                                    Select a conversation
                                </p>
                                <p className="text-xs text-black/40 mt-1">
                                    Choose a thread on the left or compose a new message.
                                </p>
                            </div>
                        ) : detailLoading || !activeDetail ? (
                            <div className="flex-1 flex items-center justify-center text-xs text-black/50 gap-2">
                                <Loader2 size={15} className="animate-spin" /> Loading conversation...
                            </div>
                        ) : (
                            <>
                                <div className="px-5 py-3.5 border-b border-light-border bg-neutral-50/60">
                                    <h3 className="text-sm font-bold text-black">
                                        {activeDetail.thread.subject}
                                    </h3>
                                    <p className="text-[11px] text-black/50 mt-0.5">
                                        {activeDetail.thread.threadType === "BROADCAST"
                                            ? `Broadcast to ${activeDetail.thread.targetAudience}`
                                            : "Direct conversation"}
                                    </p>
                                </div>
                                <div className="flex-1 overflow-y-auto p-5 space-y-3 max-h-[380px]">
                                    {activeDetail.messages.map((m) => (
                                        <MessageBubble key={m.id} msg={m} />
                                    ))}
                                </div>
                                {canSend && (
                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            if (!replyText.trim()) return;
                                            replyMutation.mutate();
                                        }}
                                        className="p-3.5 border-t border-light-border flex items-center gap-2 bg-white"
                                    >
                                        <input
                                            type="text"
                                            value={replyText}
                                            onChange={(e) => setReplyText(e.target.value)}
                                            placeholder="Type a reply..."
                                            className="flex-1 h-9 px-3 rounded-lg border border-light-border text-xs focus:outline-none focus:ring-1 focus:ring-black"
                                        />
                                        <button
                                            type="submit"
                                            disabled={replyMutation.isPending || !replyText.trim()}
                                            className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                        >
                                            <Send size={13} /> Send
                                        </button>
                                    </form>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}

            <NewMessageDrawer
                isOpen={showNewDrawer}
                onClose={() => setShowNewDrawer(false)}
                instituteId={activeSchoolId}
                canBroadcast={canBroadcast}
                onCreated={(id) => setActiveThreadId(id)}
            />
        </div>
    );
}

export default function MessagesPage() {
    return (
        <RouteGuard permission="message.view">
            <MessagesContent />
        </RouteGuard>
    );
}
