"use client";

import React, { useEffect, useState } from "react";
import { Bell, Loader2 } from "lucide-react";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type { NoticeAudience, NoticePriority, NoticeRecord } from "../types/notices.types";

interface NoticeFormDrawerProps {
    isOpen: boolean;
    notice: NoticeRecord | null;
    instituteId: number;
    classes: Array<{ id: number; className: string }>;
    onClose: () => void;
}

export default function NoticeFormDrawer({
    isOpen,
    notice,
    instituteId,
    classes,
    onClose
}: NoticeFormDrawerProps) {
    const qc = useQueryClient();
    const [form, setForm] = useState({
        title: "",
        content: "",
        audience: "ALL" as NoticeAudience,
        targetClassId: "",
        priority: "NORMAL" as NoticePriority,
        isPinned: false,
        isPublished: true,
        publishDate: new Date().toISOString().split("T")[0]!,
        expiresAt: ""
    });
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) return;
        setError(null);
        if (notice) {
            setForm({
                title: notice.title,
                content: notice.content,
                audience: notice.audience,
                targetClassId: notice.targetClassId ? String(notice.targetClassId) : "",
                priority: notice.priority,
                isPinned: notice.isPinned,
                isPublished: notice.isPublished,
                publishDate: String(notice.publishDate).slice(0, 10),
                expiresAt: notice.expiresAt ? String(notice.expiresAt).slice(0, 10) : ""
            });
        } else {
            setForm({
                title: "",
                content: "",
                audience: "ALL",
                targetClassId: "",
                priority: "NORMAL",
                isPinned: false,
                isPublished: true,
                publishDate: new Date().toISOString().split("T")[0]!,
                expiresAt: ""
            });
        }
    }, [isOpen, notice]);

    const saveMutation = useMutation({
        mutationFn: async () => {
            const payload = {
                instituteId,
                title: form.title.trim(),
                content: form.content.trim(),
                audience: form.audience,
                targetClassId:
                    form.audience === "CLASS" && form.targetClassId
                        ? Number(form.targetClassId)
                        : null,
                priority: form.priority,
                isPinned: form.isPinned,
                isPublished: form.isPublished,
                publishDate: form.publishDate,
                expiresAt: form.expiresAt || null
            };
            if (notice) {
                return ApiClient.patch(`${BASE_URL}/notices/${notice.id}`, payload);
            }
            return ApiClient.post(`${BASE_URL}/notices`, payload);
        },
        onSuccess: () => {
            toast.success(notice ? "Notice updated" : "Notice posted");
            qc.invalidateQueries({ queryKey: ["notices"] });
            onClose();
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to save notice"))
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        if (form.title.trim().length < 2) return setError("Enter a notice title");
        if (form.content.trim().length < 5) return setError("Enter notice content");
        if (form.audience === "CLASS" && !form.targetClassId) {
            return setError("Select a target class");
        }
        saveMutation.mutate();
    };

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title={notice ? "Edit Notice" : "Post Notice"}
            subtitle="Target all members, specific roles, or a single class"
            icon={<Bell size={15} />}
            onSubmit={handleSubmit}
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saveMutation.isPending}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        {saveMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                        {notice ? "Update Notice" : "Publish Notice"}
                    </button>
                </>
            }
        >
            <div className="space-y-4 text-xs">
                <div>
                    <label className="font-semibold block mb-1.5">Title *</label>
                    <input
                        type="text"
                        value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                        placeholder="e.g. Winter Break Announcement"
                        className="w-full h-10 px-3 rounded-lg border border-light-border"
                    />
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1.5">Audience *</label>
                        <select
                            value={form.audience}
                            onChange={(e) =>
                                setForm({ ...form, audience: e.target.value as NoticeAudience })
                            }
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white"
                        >
                            <option value="ALL">Everyone</option>
                            <option value="TEACHERS">Teachers</option>
                            <option value="STAFF">Staff</option>
                            <option value="STUDENTS">Students</option>
                            <option value="PARENTS">Parents</option>
                            <option value="CLASS">Specific Class</option>
                        </select>
                    </div>
                    <div>
                        <label className="font-semibold block mb-1.5">Priority</label>
                        <select
                            value={form.priority}
                            onChange={(e) =>
                                setForm({ ...form, priority: e.target.value as NoticePriority })
                            }
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white"
                        >
                            <option value="NORMAL">Normal</option>
                            <option value="IMPORTANT">Important</option>
                            <option value="URGENT">Urgent</option>
                        </select>
                    </div>
                </div>
                {form.audience === "CLASS" && (
                    <div>
                        <label className="font-semibold block mb-1.5">Target Class *</label>
                        <select
                            value={form.targetClassId}
                            onChange={(e) => setForm({ ...form, targetClassId: e.target.value })}
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white"
                        >
                            <option value="">Select class</option>
                            {classes.map((c) => (
                                <option key={c.id} value={c.id}>
                                    Class {c.className}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
                <div>
                    <label className="font-semibold block mb-1.5">Message *</label>
                    <textarea
                        rows={5}
                        value={form.content}
                        onChange={(e) => setForm({ ...form, content: e.target.value })}
                        placeholder="Write notice details..."
                        className="w-full p-3 rounded-lg border border-light-border resize-none"
                    />
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1.5">Publish Date</label>
                        <input
                            type="date"
                            value={form.publishDate}
                            onChange={(e) => setForm({ ...form, publishDate: e.target.value })}
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1.5">Expires On (Optional)</label>
                        <input
                            type="date"
                            value={form.expiresAt}
                            onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                </div>
                <div className="flex items-center gap-5 pt-1">
                    <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                        <input
                            type="checkbox"
                            checked={form.isPinned}
                            onChange={(e) => setForm({ ...form, isPinned: e.target.checked })}
                            className="accent-black"
                        />
                        Pin to top
                    </label>
                    <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                        <input
                            type="checkbox"
                            checked={form.isPublished}
                            onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                            className="accent-black"
                        />
                        Published
                    </label>
                </div>
                {error && <p className="text-rose-600 font-medium">{error}</p>}
            </div>
        </SlideOverDrawer>
    );
}
