"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, Loader2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type { LibraryBook } from "../../types/library.types";

interface BookFormDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    instituteId?: number;
    editingBook: LibraryBook | null;
}

export default function BookFormDrawer({
    isOpen,
    onClose,
    instituteId,
    editingBook
}: BookFormDrawerProps) {
    const qc = useQueryClient();
    const isEdit = Boolean(editingBook);

    const [form, setForm] = useState({
        title: "",
        author: "",
        isbn: "",
        category: "",
        publisher: "",
        publishYear: "",
        rackLocation: "",
        totalCopies: "1",
        unitPrice: "",
        isActive: true
    });

    useEffect(() => {
        if (!isOpen) return;
        if (editingBook) {
            setForm({
                title: editingBook.title,
                author: editingBook.author,
                isbn: editingBook.isbn || "",
                category: editingBook.category || "",
                publisher: editingBook.publisher || "",
                publishYear: editingBook.publishYear ? String(editingBook.publishYear) : "",
                rackLocation: editingBook.rackLocation || "",
                totalCopies: String(editingBook.totalCopies),
                unitPrice: editingBook.unitPrice != null ? String(editingBook.unitPrice) : "",
                isActive: editingBook.isActive
            });
        } else {
            setForm({
                title: "",
                author: "",
                isbn: "",
                category: "",
                publisher: "",
                publishYear: "",
                rackLocation: "",
                totalCopies: "1",
                unitPrice: "",
                isActive: true
            });
        }
    }, [isOpen, editingBook]);

    const saveMutation = useMutation({
        mutationFn: async () => {
            const payload = {
                ...(!isEdit ? { instituteId } : {}),
                title: form.title.trim(),
                author: form.author.trim(),
                isbn: form.isbn.trim() || null,
                category: form.category.trim() || null,
                publisher: form.publisher.trim() || null,
                publishYear: form.publishYear ? Number(form.publishYear) : null,
                rackLocation: form.rackLocation.trim() || null,
                totalCopies: Number(form.totalCopies) || 1,
                unitPrice: form.unitPrice ? Number(form.unitPrice) : null,
                isActive: form.isActive
            };
            if (isEdit && editingBook) {
                return ApiClient.patch(`${BASE_URL}/library/books/${editingBook.id}`, payload);
            }
            return ApiClient.post(`${BASE_URL}/library/books`, payload);
        },
        onSuccess: () => {
            toast.success(isEdit ? "Book updated" : "Book added to catalog");
            qc.invalidateQueries({ queryKey: ["library"] });
            onClose();
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to save book"))
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title.trim() || !form.author.trim()) {
            return toast.error("Title and author are required");
        }
        saveMutation.mutate();
    };

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title={isEdit ? "Edit Book" : "Add Book to Catalog"}
            subtitle="Manage inventory, ISBN, category, and rack location."
            icon={<BookOpen size={15} />}
            size="lg"
            onSubmit={handleSubmit}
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
                        disabled={saveMutation.isPending}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        {saveMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                        {isEdit ? "Save Changes" : "Add Book"}
                    </button>
                </>
            }
        >
            <div className="space-y-4 text-xs">
                <div>
                    <label className="font-semibold block mb-1">Book Title *</label>
                    <input
                        type="text"
                        value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                        placeholder="e.g. Introduction to Physics"
                        className="w-full h-9 px-3 rounded-lg border border-light-border"
                        required
                    />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1">Author *</label>
                        <input
                            type="text"
                            value={form.author}
                            onChange={(e) => setForm({ ...form, author: e.target.value })}
                            placeholder="Author name"
                            className="w-full h-9 px-3 rounded-lg border border-light-border"
                            required
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">ISBN</label>
                        <input
                            type="text"
                            value={form.isbn}
                            onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                            placeholder="978-..."
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1">Category</label>
                        <input
                            type="text"
                            value={form.category}
                            onChange={(e) => setForm({ ...form, category: e.target.value })}
                            placeholder="Science, Fiction, Reference..."
                            className="w-full h-9 px-3 rounded-lg border border-light-border"
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">Rack Location</label>
                        <input
                            type="text"
                            value={form.rackLocation}
                            onChange={(e) => setForm({ ...form, rackLocation: e.target.value })}
                            placeholder="e.g. A-04"
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                        <label className="font-semibold block mb-1">Total Copies *</label>
                        <input
                            type="number"
                            min={isEdit ? editingBook?.issuedCopies || 1 : 1}
                            max={1000}
                            value={form.totalCopies}
                            onChange={(e) => setForm({ ...form, totalCopies: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                            required
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">Unit Price (₹)</label>
                        <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={form.unitPrice}
                            onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                            placeholder="0.00"
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">Publish Year</label>
                        <input
                            type="number"
                            min={1800}
                            max={new Date().getFullYear() + 1}
                            value={form.publishYear}
                            onChange={(e) => setForm({ ...form, publishYear: e.target.value })}
                            placeholder="2024"
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                </div>
                <div>
                    <label className="font-semibold block mb-1">Publisher</label>
                    <input
                        type="text"
                        value={form.publisher}
                        onChange={(e) => setForm({ ...form, publisher: e.target.value })}
                        placeholder="Optional publisher name"
                        className="w-full h-9 px-3 rounded-lg border border-light-border"
                    />
                </div>
                <label className="inline-flex items-center gap-2 text-black/80 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={form.isActive}
                        onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    />
                    Active in catalog
                </label>
            </div>
        </SlideOverDrawer>
    );
}
