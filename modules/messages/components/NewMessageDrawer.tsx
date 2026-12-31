"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Send, Loader2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type { MessageRecipient, MessageThreadType } from "../types/messages.types";
import { Select, SelectOption } from "@/shared_components/Commons/Select";
import { useInfiniteSelectOptions } from "@/hooks/useInfiniteSelectOptions";

interface NewMessageDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    instituteId?: number;
    canBroadcast: boolean;
    onCreated: (threadId: number) => void;
}

export default function NewMessageDrawer({
    isOpen,
    onClose,
    instituteId,
    canBroadcast,
    onCreated
}: NewMessageDrawerProps) {
    const qc = useQueryClient();
    const [threadType, setThreadType] = useState<MessageThreadType>("DIRECT");
    const [recipientUserId, setRecipientUserId] = useState("");
    const [pinnedRecipient, setPinnedRecipient] = useState<SelectOption | null>(null);
    const [targetAudience, setTargetAudience] = useState("TEACHERS");
    const [subject, setSubject] = useState("");
    const [body, setBody] = useState("");

    useEffect(() => {
        if (!isOpen) return;
        setThreadType("DIRECT");
        setRecipientUserId("");
        setPinnedRecipient(null);
        setTargetAudience("TEACHERS");
        setSubject("");
        setBody("");
    }, [isOpen]);

    const fetchRecipientsPage = useCallback(
        async ({ search, page, limit }: { search: string; page: number; limit: number }) => {
            const res = await ApiClient.get(`${BASE_URL}/messages/recipients`, {
                params: {
                    ...(instituteId ? { instituteId } : {}),
                    page,
                    limit,
                    ...(search ? { search } : {})
                }
            });
            return {
                data: (res.data?.data || []) as MessageRecipient[],
                pagination: res.data?.pagination || {
                    total: (res.data?.data || []).length,
                    page,
                    limit,
                    totalPages: 1
                }
            };
        },
        [instituteId]
    );

    const mapRecipientOption = useCallback(
        (r: MessageRecipient): SelectOption => ({
            value: r.id,
            label: r.name,
            description: `${r.role} • ${r.email}`
        }),
        []
    );

    const recipientSelect = useInfiniteSelectOptions<MessageRecipient>({
        queryKey: ["messageRecipients", instituteId],
        fetchPage: fetchRecipientsPage,
        mapOption: mapRecipientOption,
        limit: 20,
        enabled: isOpen && Boolean(instituteId) && threadType === "DIRECT",
        pinnedOption: pinnedRecipient
    });

    const sendMutation = useMutation({
        mutationFn: async () => {
            const res = await ApiClient.post(`${BASE_URL}/messages/threads`, {
                instituteId,
                threadType,
                subject: subject.trim(),
                body: body.trim(),
                recipientUserId: threadType === "DIRECT" ? recipientUserId : null,
                targetAudience: threadType === "BROADCAST" ? targetAudience : null
            });
            return res.data?.data;
        },
        onSuccess: (created) => {
            toast.success("Message sent");
            qc.invalidateQueries({ queryKey: ["messages"] });
            onClose();
            if (created?.id) onCreated(created.id);
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to send message"))
    });

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title="New Message"
            subtitle="Send a direct message or school broadcast within this campus."
            icon={<Send size={15} />}
            size="md"
            onSubmit={(e) => {
                e.preventDefault();
                if (threadType === "DIRECT" && !recipientUserId) {
                    return toast.error("Select a recipient");
                }
                sendMutation.mutate();
            }}
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-medium cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={sendMutation.isPending}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        {sendMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                        Send
                    </button>
                </>
            }
        >
            <div className="space-y-4 text-xs">
                {canBroadcast && (
                    <div className="grid grid-cols-2 gap-2">
                        {(["DIRECT", "BROADCAST"] as const).map((t) => (
                            <button
                                key={t}
                                type="button"
                                onClick={() => setThreadType(t)}
                                className={`h-9 rounded-lg border font-semibold cursor-pointer ${
                                    threadType === t
                                        ? "bg-black text-white border-black"
                                        : "bg-white text-black border-light-border hover:bg-neutral-50"
                                }`}
                            >
                                {t === "DIRECT" ? "Direct Message" : "Broadcast"}
                            </button>
                        ))}
                    </div>
                )}

                {threadType === "DIRECT" ? (
                    <div>
                        <label className="font-semibold block mb-1">Recipient *</label>
                        <Select
                            size="sm"
                            value={recipientUserId}
                            required
                            className="w-full"
                            placeholder="Select recipient..."
                            searchPlaceholder="Search by name or email..."
                            options={recipientSelect.options}
                            selectedOption={recipientSelect.selectedOption}
                            searchValue={recipientSelect.searchQuery}
                            onSearchChange={recipientSelect.onSearchChange}
                            isSearching={recipientSelect.isFetching && !recipientSelect.isLoadingMore}
                            hasMore={recipientSelect.hasMore}
                            isLoadingMore={recipientSelect.isLoadingMore}
                            onLoadMore={recipientSelect.onLoadMore}
                            emptyText="No matching users found"
                            onChange={(val) => {
                                setRecipientUserId(val);
                                const found = recipientSelect.options.find(
                                    (o) => String(o.value) === val
                                );
                                setPinnedRecipient(found || null);
                            }}
                        />
                    </div>
                ) : (
                    <div>
                        <label className="font-semibold block mb-1">Target Audience *</label>
                        <Select
                            size="sm"
                            value={targetAudience}
                            onChange={setTargetAudience}
                            className="w-full"
                            options={[
                                { value: "ALL", label: "Everyone" },
                                { value: "TEACHERS", label: "Teachers" },
                                { value: "STAFF", label: "All Staff" },
                                { value: "STUDENTS", label: "Students" },
                                { value: "PARENTS", label: "Parents" }
                            ]}
                        />
                    </div>
                )}

                <div>
                    <label className="font-semibold block mb-1">Subject *</label>
                    <input
                        type="text"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="Message subject"
                        className="w-full h-9 px-3 rounded-lg border border-light-border"
                        required
                    />
                </div>
                <div>
                    <label className="font-semibold block mb-1">Message *</label>
                    <textarea
                        rows={6}
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder="Write your message..."
                        className="w-full p-3 rounded-lg border border-light-border resize-y"
                        required
                    />
                </div>
            </div>
        </SlideOverDrawer>
    );
}
