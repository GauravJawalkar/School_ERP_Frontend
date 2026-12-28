"use client";

import React from "react";
import {
    BookOpen,
    Download,
    ExternalLink,
    FileText,
    Image as ImageIcon,
    Paperclip
} from "lucide-react";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { DataTableStatusBadge } from "@/shared_components/Commons/DataTable";
import type { HomeworkRecord } from "../types/homework.types";
import {
    getAttachmentKindFromMeta,
    getFileExtensionLabel
} from "../lib/attachmentHelpers";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

interface HomeworkPreviewDrawerProps {
    homework: HomeworkRecord | null;
    onClose: () => void;
}

export default function HomeworkPreviewDrawer({
    homework,
    onClose
}: HomeworkPreviewDrawerProps) {
    const kind = homework
        ? getAttachmentKindFromMeta(homework.attachmentName, homework.attachmentUrl)
        : "file";

    return (
        <SlideOverDrawer
            isOpen={Boolean(homework)}
            onClose={onClose}
            title={homework?.title || "Homework Details"}
            subtitle={
                homework
                    ? `${homework.subjectName} · ${formatClassLabel(homework.className)}${homework.sectionName ? ` - ${homework.sectionName}` : " (All Sec)"}`
                    : undefined
            }
            icon={<BookOpen size={15} />}
            size="xl"
        >
            {homework && (
                <div className="space-y-5 text-xs">
                    {/* Metadata Row */}
                    <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg border border-light-border bg-neutral-50/70">
                        <div className="space-y-0.5">
                            <p className="text-[11px] text-black/50">Assigned By</p>
                            <p className="font-semibold text-black">
                                {homework.assignedByName || "Teacher"}
                            </p>
                        </div>
                        <div className="space-y-0.5">
                            <p className="text-[11px] text-black/50">Due Date</p>
                            <p className="font-semibold text-black tabular-nums">
                                {String(homework.dueDate).slice(0, 10)}
                            </p>
                        </div>
                        <DataTableStatusBadge
                            status={homework.isOverdue ? "Overdue" : "Active"}
                            variant={homework.isOverdue ? "expired" : "active"}
                        />
                    </div>

                    {/* Instructions */}
                    <div>
                        <h4 className="font-semibold text-black mb-1.5">Instructions</h4>
                        <div className="p-3.5 rounded-lg border border-light-border bg-white text-black/80 leading-relaxed whitespace-pre-wrap">
                            {homework.description}
                        </div>
                    </div>

                    {/* Attachment Preview */}
                    {homework.attachmentUrl && (
                        <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <h4 className="font-semibold text-black inline-flex items-center gap-1.5">
                                    {kind === "image" ? (
                                        <ImageIcon size={14} className="text-emerald-600" />
                                    ) : kind === "pdf" ? (
                                        <FileText size={14} className="text-rose-600" />
                                    ) : (
                                        <Paperclip size={14} className="text-black/60" />
                                    )}
                                    Attachment
                                </h4>
                                <div className="flex items-center gap-2">
                                    <a
                                        href={homework.attachmentUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="h-7 px-2.5 rounded-md border border-light-border bg-white hover:bg-neutral-50 text-[11px] font-medium inline-flex items-center gap-1"
                                    >
                                        <ExternalLink size={12} /> Open
                                    </a>
                                    <a
                                        href={homework.attachmentUrl}
                                        download={homework.attachmentName || true}
                                        className="h-7 px-2.5 rounded-md bg-black text-white hover:bg-neutral-800 text-[11px] font-medium inline-flex items-center gap-1"
                                    >
                                        <Download size={12} /> Download
                                    </a>
                                </div>
                            </div>

                            {kind === "image" ? (
                                <div className="rounded-lg border border-light-border bg-neutral-50 p-3 flex items-center justify-center">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={homework.attachmentUrl}
                                        alt={homework.attachmentName || homework.title}
                                        className="max-h-[420px] w-full object-contain rounded"
                                    />
                                </div>
                            ) : kind === "pdf" ? (
                                <div className="space-y-1.5">
                                    <iframe
                                        src={homework.attachmentUrl}
                                        title={homework.attachmentName || "PDF Attachment"}
                                        className="w-full h-[460px] rounded-lg border border-light-border bg-white"
                                    />
                                    <p className="text-[11px] text-black/45">
                                        If the PDF doesn&apos;t display inline, use{" "}
                                        <span className="font-medium text-black/65">Open</span> or{" "}
                                        <span className="font-medium text-black/65">Download</span>{" "}
                                        above.
                                    </p>
                                </div>
                            ) : (
                                <div className="p-4 rounded-lg border border-light-border bg-neutral-50 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-10 h-10 rounded-lg bg-white border border-light-border flex items-center justify-center shrink-0">
                                            <Paperclip size={16} className="text-black/60" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-semibold text-black truncate">
                                                {homework.attachmentName || "Attached File"}
                                            </p>
                                            <p className="text-[11px] text-black/50 mt-0.5">
                                                {getFileExtensionLabel(
                                                    homework.attachmentName,
                                                    homework.attachmentUrl
                                                )}{" "}
                                                document · Download to view
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Reference Link */}
                    {homework.referenceLink && (
                        <div>
                            <h4 className="font-semibold text-black mb-1.5">Reference Link</h4>
                            <a
                                href={homework.referenceLink}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-blue-700 hover:underline font-medium break-all"
                            >
                                <ExternalLink size={13} className="shrink-0" />
                                {homework.referenceLink}
                            </a>
                        </div>
                    )}
                </div>
            )}
        </SlideOverDrawer>
    );
}
