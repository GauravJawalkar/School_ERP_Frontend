"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
    Plus,
    Trash2,
    Pencil,
    Clock,
    AlertCircle,
    Loader2,
    MapPin,
    Coffee,
    UtensilsCrossed
} from "lucide-react";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { usePermission } from "@/hooks/usePermission";
import { extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BREAK_PRESETS, DAYS_OF_WEEK, PERIOD_PRESETS } from "../constants/academics.constants";
import { formatTime12h } from "../lib/academics.utils";
import type { DayOfWeek, TimetableSlot, TimetableSlotType } from "../types/academics.types";
import type {
    AcademicClassOption,
    TeacherOption
} from "../hooks/useAcademicSchoolContext";
import {
    useAcademicMutations,
    useAllocations,
    useClassSubjects,
    useSubjects,
    useTimetable
} from "../hooks/useAcademics";

interface TimetableGridProps {
    instituteId: number;
    classes: AcademicClassOption[];
    teachers: TeacherOption[];
}

type ViewMode = "class" | "teacher";
type AssignMode = "allocated" | "custom";

export default function TimetableGrid({
    instituteId,
    classes,
    teachers
}: TimetableGridProps) {
    const { can } = usePermission();
    const canCreate = can("timetable.create");
    const canUpdate = can("timetable.update");

    const [viewMode, setViewMode] = useState<ViewMode>("class");
    const [showSaturday, setShowSaturday] = useState(true);
    const [selectedClassId, setSelectedClassId] = useState<string>("");
    const [selectedSectionId, setSelectedSectionId] = useState<string>("");
    const [selectedTeacherId, setSelectedTeacherId] = useState<string>("");

    // Keep class/section selection in sync when classes load or Super Admin switches schools
    useEffect(() => {
        if (classes.length === 0) {
            setSelectedClassId("");
            setSelectedSectionId("");
            return;
        }
        const matched = classes.find((c) => String(c.id) === selectedClassId);
        if (!matched) {
            const first = classes[0];
            setSelectedClassId(String(first.id));
            setSelectedSectionId(first.sections?.[0]?.id ? String(first.sections[0].id) : "");
        } else if (!matched.sections?.some((s) => String(s.id) === selectedSectionId)) {
            setSelectedSectionId(matched.sections?.[0]?.id ? String(matched.sections[0].id) : "");
        }
    }, [classes, selectedClassId, selectedSectionId]);

    useEffect(() => {
        if (teachers.length === 0) {
            setSelectedTeacherId("");
            return;
        }
        if (!teachers.some((t) => String(t.staffId) === selectedTeacherId)) {
            setSelectedTeacherId(String(teachers[0].staffId));
        }
    }, [teachers, selectedTeacherId]);

    const activeClass = classes.find((c) => String(c.id) === selectedClassId);
    const sections = activeClass?.sections || [];

    const { data: slots = [], isLoading } = useTimetable({
        instituteId,
        classId: viewMode === "class" && selectedClassId ? Number(selectedClassId) : undefined,
        sectionId: viewMode === "class" && selectedSectionId ? Number(selectedSectionId) : undefined,
        teacherId: viewMode === "teacher" && selectedTeacherId ? Number(selectedTeacherId) : undefined,
        enabled:
            viewMode === "class"
                ? Boolean(selectedClassId && selectedSectionId)
                : Boolean(selectedTeacherId)
    });

    const { data: allocations = [] } = useAllocations({
        instituteId,
        classId: selectedClassId ? Number(selectedClassId) : undefined,
        sectionId: selectedSectionId ? Number(selectedSectionId) : undefined
    });

    const { data: classSubjects = [] } = useClassSubjects({
        instituteId,
        classId: selectedClassId ? Number(selectedClassId) : undefined
    });

    const { data: allSubjects = [] } = useSubjects({
        instituteId,
        includeInactive: false
    });

    // Build subject options: mapped class subjects first, then unmapped school catalog subjects
    const unmappedSubjects = useMemo(() => {
        const mappedIds = new Set(classSubjects.map((cs) => cs.subjectId));
        return allSubjects.filter((s) => s.isActive && !mappedIds.has(s.id));
    }, [allSubjects, classSubjects]);

    const { createTimetableSlot, updateTimetableSlot, deleteTimetableSlot } =
        useAcademicMutations();

    // Drawer state
    const [showModal, setShowModal] = useState(false);
    const [editingSlot, setEditingSlot] = useState<TimetableSlot | null>(null);
    const [assignMode, setAssignMode] = useState<AssignMode>("allocated");
    const [form, setForm] = useState({
        slotType: "CLASS" as TimetableSlotType,
        label: "",
        applyToAllDays: false,
        dayOfWeek: "1" as DayOfWeek,
        startTime: "08:00",
        endTime: "08:45",
        subjectAllocationId: "",
        // Encodes "cs:<classSubjectId>" or "sub:<subjectId>"
        subjectKey: "",
        staffId: "",
        roomNumber: ""
    });
    const [conflictError, setConflictError] = useState<string | null>(null);

    const visibleDays = useMemo(
        () => (showSaturday ? DAYS_OF_WEEK : DAYS_OF_WEEK.filter((d) => d.value !== "6")),
        [showSaturday]
    );

    const slotsByDay = useMemo(() => {
        const map = new Map<string, TimetableSlot[]>();
        for (const d of visibleDays) map.set(d.value, []);
        for (const slot of slots) {
            const arr = map.get(slot.dayOfWeek);
            if (arr) arr.push(slot);
        }
        return map;
    }, [slots, visibleDays]);

    const defaultSubjectKey = useMemo(() => {
        if (classSubjects.length > 0) return `cs:${classSubjects[0].id}`;
        if (unmappedSubjects.length > 0) return `sub:${unmappedSubjects[0].id}`;
        return "";
    }, [classSubjects, unmappedSubjects]);

    const openAddModal = (day: DayOfWeek = "1", presetType: TimetableSlotType = "CLASS") => {
        setEditingSlot(null);
        setConflictError(null);
        const activeSec = sections.find((s) => String(s.id) === selectedSectionId);
        const hasAllocations = allocations.length > 0;
        const isBreakPreset = presetType === "SHORT_BREAK" || presetType === "LONG_BREAK";
        const presetTimes =
            presetType === "SHORT_BREAK"
                ? BREAK_PRESETS.SHORT_BREAK
                : presetType === "LONG_BREAK"
                  ? BREAK_PRESETS.LONG_BREAK
                  : { label: "", startTime: "08:00", endTime: "08:45" };

        setAssignMode(hasAllocations ? "allocated" : "custom");
        setForm({
            slotType: presetType,
            label: presetTimes.label,
            applyToAllDays: isBreakPreset,
            dayOfWeek: day,
            startTime: presetTimes.startTime,
            endTime: presetTimes.endTime,
            subjectAllocationId: hasAllocations ? String(allocations[0].id) : "",
            subjectKey: defaultSubjectKey,
            staffId: teachers[0]?.staffId ? String(teachers[0].staffId) : "",
            roomNumber: isBreakPreset ? "" : activeSec?.roomNumber || ""
        });
        setShowModal(true);
    };

    const openEditModal = (slot: TimetableSlot) => {
        setEditingSlot(slot);
        setConflictError(null);
        setAssignMode("allocated");
        setForm({
            slotType: slot.slotType || "CLASS",
            label: slot.label || "",
            applyToAllDays: false,
            dayOfWeek: slot.dayOfWeek,
            startTime: slot.startTime,
            endTime: slot.endTime,
            subjectAllocationId: slot.subjectAllocationId ? String(slot.subjectAllocationId) : "",
            subjectKey: defaultSubjectKey,
            staffId: slot.teacherId
                ? String(slot.teacherId)
                : teachers[0]?.staffId
                  ? String(teachers[0].staffId)
                  : "",
            roomNumber: slot.roomNumber || ""
        });
        setShowModal(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setConflictError(null);

        if (!form.startTime || !form.endTime || form.endTime <= form.startTime) {
            setConflictError("End time must be after start time");
            return;
        }

        const isBreak = form.slotType === "SHORT_BREAK" || form.slotType === "LONG_BREAK";
        const resolvedLabel = isBreak
            ? form.label.trim() ||
              (form.slotType === "SHORT_BREAK" ? "Short Break" : "Long Break")
            : null;

        let assignmentPayload: {
            subjectAllocationId?: number | null;
            classSubjectId?: number;
            subjectId?: number;
            staffId?: number;
        } = {};

        if (isBreak) {
            assignmentPayload = { subjectAllocationId: null };
        } else if (assignMode === "allocated") {
            if (!form.subjectAllocationId) {
                setConflictError("Select an allocated subject & teacher");
                return;
            }
            assignmentPayload = { subjectAllocationId: Number(form.subjectAllocationId) };
        } else {
            if (!form.subjectKey) {
                setConflictError("Select a subject for this period");
                return;
            }
            if (!form.staffId) {
                setConflictError("Select a teacher for this period");
                return;
            }
            if (form.subjectKey.startsWith("cs:")) {
                assignmentPayload = {
                    classSubjectId: Number(form.subjectKey.slice(3)),
                    staffId: Number(form.staffId)
                };
            } else {
                assignmentPayload = {
                    subjectId: Number(form.subjectKey.slice(4)),
                    staffId: Number(form.staffId)
                };
            }
        }

        try {
            if (editingSlot) {
                await updateTimetableSlot.mutateAsync({
                    id: editingSlot.id,
                    payload: {
                        slotType: form.slotType,
                        label: resolvedLabel,
                        dayOfWeek: form.dayOfWeek,
                        startTime: form.startTime,
                        endTime: form.endTime,
                        ...assignmentPayload,
                        roomNumber: isBreak ? null : form.roomNumber.trim() || null
                    }
                });
                setShowModal(false);
            } else if (isBreak && form.applyToAllDays) {
                const targetDays = visibleDays.map((d) => d.value);
                const results = await Promise.allSettled(
                    targetDays.map((day) =>
                        createTimetableSlot.mutateAsync({
                            classId: Number(selectedClassId),
                            sectionId: Number(selectedSectionId),
                            slotType: form.slotType,
                            label: resolvedLabel,
                            dayOfWeek: day,
                            startTime: form.startTime,
                            endTime: form.endTime,
                            subjectAllocationId: null,
                            roomNumber: null,
                            instituteId
                        })
                    )
                );
                const failed = results.filter((r) => r.status === "rejected");
                if (failed.length === targetDays.length) {
                    const reason = (failed[0] as PromiseRejectedResult).reason;
                    setConflictError(extractApiErrorMessage(reason, "Could not add break on any day"));
                    return;
                }
                if (failed.length > 0) {
                    toast.error(`Skipped ${failed.length} day(s) due to schedule overlap.`);
                }
                setShowModal(false);
            } else {
                await createTimetableSlot.mutateAsync({
                    classId: Number(selectedClassId),
                    sectionId: Number(selectedSectionId),
                    slotType: form.slotType,
                    label: resolvedLabel,
                    dayOfWeek: form.dayOfWeek,
                    startTime: form.startTime,
                    endTime: form.endTime,
                    ...assignmentPayload,
                    roomNumber: isBreak ? null : form.roomNumber.trim() || null,
                    instituteId
                });
                setShowModal(false);
            }
        } catch (err) {
            // Preserve form inputs and show exact backend conflict (409) inline
            setConflictError(extractApiErrorMessage(err, "Period conflicts with an existing slot"));
        }
    };

    const hasAnySubject = classSubjects.length > 0 || unmappedSubjects.length > 0;

    return (
        <div className="space-y-5">
            {/* Controls Bar */}
            <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex bg-neutral-100 p-1 rounded-lg border border-light-border">
                        <button
                            type="button"
                            onClick={() => setViewMode("class")}
                            className={`h-7 px-3 rounded-md text-xs font-semibold cursor-pointer transition ${
                                viewMode === "class" ? "bg-white text-black shadow-xs" : "text-black/55"
                            }`}
                        >
                            By Class
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode("teacher")}
                            className={`h-7 px-3 rounded-md text-xs font-semibold cursor-pointer transition ${
                                viewMode === "teacher" ? "bg-white text-black shadow-xs" : "text-black/55"
                            }`}
                        >
                            By Teacher
                        </button>
                    </div>

                    {viewMode === "class" ? (
                        <>
                            <select
                                value={selectedClassId}
                                onChange={(e) => {
                                    const nextId = e.target.value;
                                    setSelectedClassId(nextId);
                                    const cls = classes.find((c) => String(c.id) === nextId);
                                    setSelectedSectionId(
                                        cls?.sections?.[0]?.id ? String(cls.sections[0].id) : ""
                                    );
                                }}
                                className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs"
                            >
                                <option value="">Select Class</option>
                                {classes.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        Class {c.className}
                                    </option>
                                ))}
                            </select>
                            <select
                                value={selectedSectionId}
                                onChange={(e) => setSelectedSectionId(e.target.value)}
                                className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs"
                            >
                                <option value="">Select Section</option>
                                {sections.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        Section {s.name}
                                    </option>
                                ))}
                            </select>
                        </>
                    ) : (
                        <select
                            value={selectedTeacherId}
                            onChange={(e) => setSelectedTeacherId(e.target.value)}
                            className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs min-w-[200px]"
                        >
                            <option value="">Select Teacher</option>
                            {teachers.map((t) => (
                                <option key={t.staffId} value={t.staffId}>
                                    {t.name}
                                </option>
                            ))}
                        </select>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-black/70 cursor-pointer whitespace-nowrap">
                        <input
                            type="checkbox"
                            checked={showSaturday}
                            onChange={(e) => setShowSaturday(e.target.checked)}
                            className="accent-black"
                        />
                        Show Saturday
                    </label>
                    {viewMode === "class" && canCreate && selectedClassId && selectedSectionId && (
                        <>
                            <button
                                type="button"
                                onClick={() => openAddModal("1", "SHORT_BREAK")}
                                className="h-9 px-3 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                                <Coffee size={13} /> Add Break
                            </button>
                            <button
                                type="button"
                                onClick={() => openAddModal("1", "CLASS")}
                                className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                                <Plus size={14} /> Add Period
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Weekly Grid */}
            {(viewMode === "class" && (!selectedClassId || !selectedSectionId)) ||
            (viewMode === "teacher" && !selectedTeacherId) ? (
                <div className="bg-white border border-light-border rounded-xl p-12 text-center text-xs text-black/50">
                    Select a {viewMode === "class" ? "class and section" : "teacher"} above to view the weekly timetable.
                </div>
            ) : isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
                    {visibleDays.map((d) => (
                        <div key={d.value} className="h-64 rounded-xl border border-light-border bg-white animate-pulse" />
                    ))}
                </div>
            ) : (
                <div
                    className={`grid grid-cols-1 md:grid-cols-2 ${
                        showSaturday ? "lg:grid-cols-6" : "lg:grid-cols-5"
                    } gap-3`}
                >
                    {visibleDays.map((day) => {
                        const daySlots = slotsByDay.get(day.value) || [];
                        return (
                            <div
                                key={day.value}
                                className="bg-white border border-light-border rounded-xl flex flex-col overflow-hidden shadow-xs"
                            >
                                <div className="px-3.5 py-2.5 bg-neutral-50 border-b border-light-border flex items-center justify-between">
                                    <span className="text-xs font-bold text-black">{day.label}</span>
                                    {viewMode === "class" && canCreate && (
                                        <button
                                            type="button"
                                            onClick={() => openAddModal(day.value)}
                                            className="p-1 rounded hover:bg-neutral-200/70 text-black/55 hover:text-black cursor-pointer"
                                            title={`Add period on ${day.label}`}
                                        >
                                            <Plus size={13} />
                                        </button>
                                    )}
                                </div>

                                <div className="p-2.5 space-y-2 flex-1 min-h-[180px]">
                                    {daySlots.length === 0 ? (
                                        <p className="text-[11px] text-black/35 text-center py-8">
                                            No periods
                                        </p>
                                    ) : (
                                        daySlots.map((slot) => {
                                            const isShortBreak = slot.slotType === "SHORT_BREAK";
                                            const isLongBreak = slot.slotType === "LONG_BREAK";
                                            const isBreak = isShortBreak || isLongBreak;

                                            if (isBreak) {
                                                return (
                                                    <div
                                                        key={slot.id}
                                                        className={`p-2 rounded-lg border border-dashed transition space-y-1 group ${
                                                            isLongBreak
                                                                ? "border-sky-300 bg-sky-50/80 text-sky-900"
                                                                : "border-amber-300 bg-amber-50/80 text-amber-900"
                                                        }`}
                                                    >
                                                        <div className="flex items-start justify-between gap-1">
                                                            <span className="text-[10px] font-semibold opacity-75 inline-flex items-center gap-1 tabular-nums whitespace-nowrap">
                                                                {isLongBreak ? (
                                                                    <UtensilsCrossed size={10} />
                                                                ) : (
                                                                    <Coffee size={10} />
                                                                )}
                                                                {formatTime12h(slot.startTime)} –{" "}
                                                                {formatTime12h(slot.endTime)}
                                                            </span>
                                                            {viewMode === "class" && canUpdate && (
                                                                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openEditModal(slot)}
                                                                        className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                                                                    >
                                                                        <Pencil size={11} />
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            if (window.confirm("Remove this break?")) {
                                                                                deleteTimetableSlot.mutate(slot.id);
                                                                            }
                                                                        }}
                                                                        className="p-0.5 text-rose-500 hover:text-rose-700 cursor-pointer"
                                                                    >
                                                                        <Trash2 size={11} />
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <p className="text-[11px] font-bold leading-snug">
                                                            {slot.label ||
                                                                (isLongBreak ? "Long Break" : "Short Break")}
                                                        </p>
                                                    </div>
                                                );
                                            }

                                            return (
                                                <div
                                                    key={slot.id}
                                                    className="p-2.5 rounded-lg border border-light-border bg-neutral-50/60 hover:bg-neutral-50 transition space-y-1.5 group"
                                                >
                                                    <div className="flex items-start justify-between gap-1">
                                                        <span className="text-[10px] font-semibold text-black/55 inline-flex items-center gap-1 tabular-nums whitespace-nowrap">
                                                            <Clock size={10} />
                                                            {formatTime12h(slot.startTime)} –{" "}
                                                            {formatTime12h(slot.endTime)}
                                                        </span>
                                                        {viewMode === "class" && canUpdate && (
                                                            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openEditModal(slot)}
                                                                    className="p-0.5 text-black/45 hover:text-black cursor-pointer"
                                                                >
                                                                    <Pencil size={11} />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        if (window.confirm("Remove this period?")) {
                                                                            deleteTimetableSlot.mutate(slot.id);
                                                                        }
                                                                    }}
                                                                    className="p-0.5 text-rose-400 hover:text-rose-700 cursor-pointer"
                                                                >
                                                                    <Trash2 size={11} />
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <p className="text-xs font-bold text-black leading-snug">
                                                        {slot.displayName || slot.subjectName}
                                                    </p>
                                                    <p className="text-[11px] text-black/60 truncate">
                                                        {viewMode === "teacher"
                                                            ? `Class ${slot.className}-${slot.sectionName}`
                                                            : slot.teacherName || "—"}
                                                    </p>
                                                    {slot.roomNumber && (
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-black/50 tabular-nums">
                                                            <MapPin size={10} /> Room {slot.roomNumber}
                                                        </span>
                                                    )}
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Drawer: Add / Edit Period */}
            <SlideOverDrawer
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                title={editingSlot ? "Edit Period" : "Add Timetable Period"}
                subtitle="Automatically checks section, teacher, and room conflicts"
                icon={<Clock size={15} />}
                onSubmit={handleSubmit}
                footer={
                    <>
                        <button
                            type="button"
                            onClick={() => setShowModal(false)}
                            className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={createTimetableSlot.isPending || updateTimetableSlot.isPending}
                            className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                            {(createTimetableSlot.isPending || updateTimetableSlot.isPending) && (
                                <Loader2 size={13} className="animate-spin" />
                            )}
                            {editingSlot ? "Update Period" : "Save Period"}
                        </button>
                    </>
                }
            >
                <div className="space-y-4 text-xs">
                    {/* Slot Type Switcher */}
                    <div className="space-y-1.5">
                        <label className="font-semibold block">Slot Type *</label>
                        <div className="grid grid-cols-3 gap-2">
                            {(
                                [
                                    { value: "CLASS", label: "Class Period", icon: Clock },
                                    { value: "SHORT_BREAK", label: "Short Break", icon: Coffee },
                                    { value: "LONG_BREAK", label: "Long Break", icon: UtensilsCrossed }
                                ] as const
                            ).map((opt) => {
                                const Icon = opt.icon;
                                const active = form.slotType === opt.value;
                                return (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => {
                                            const preset =
                                                opt.value === "SHORT_BREAK"
                                                    ? BREAK_PRESETS.SHORT_BREAK
                                                    : opt.value === "LONG_BREAK"
                                                      ? BREAK_PRESETS.LONG_BREAK
                                                      : null;
                                            setForm((prev) => ({
                                                ...prev,
                                                slotType: opt.value,
                                                label: preset ? preset.label : "",
                                                startTime: preset ? preset.startTime : prev.startTime,
                                                endTime: preset ? preset.endTime : prev.endTime,
                                                applyToAllDays:
                                                    !editingSlot && opt.value !== "CLASS"
                                                        ? prev.applyToAllDays || true
                                                        : false
                                            }));
                                        }}
                                        className={`h-9 px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                                            active
                                                ? opt.value === "SHORT_BREAK"
                                                    ? "bg-amber-600 text-white border-amber-600"
                                                    : opt.value === "LONG_BREAK"
                                                      ? "bg-sky-600 text-white border-sky-600"
                                                      : "bg-black text-white border-black"
                                                : "bg-white text-black/70 border-light-border hover:bg-neutral-50"
                                        }`}
                                    >
                                        <Icon size={12} /> {opt.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div>
                        <label className="font-semibold block mb-1.5">Day of Week *</label>
                        <select
                            disabled={!editingSlot && form.slotType !== "CLASS" && form.applyToAllDays}
                            value={form.dayOfWeek}
                            onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value as DayOfWeek })}
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10 disabled:bg-neutral-50 disabled:text-black/45"
                        >
                            {DAYS_OF_WEEK.map((d) => (
                                <option key={d.value} value={d.value}>{d.label}</option>
                            ))}
                        </select>
                        {!editingSlot && form.slotType !== "CLASS" && (
                            <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-black/75 mt-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.applyToAllDays}
                                    onChange={(e) =>
                                        setForm({ ...form, applyToAllDays: e.target.checked })
                                    }
                                    className="accent-black"
                                />
                                Apply this break to all visible days (
                                {showSaturday ? "Mon–Sat" : "Mon–Fri"})
                            </label>
                        )}
                    </div>

                    {/* Quick Presets */}
                    <div className="space-y-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                            Quick Time Presets
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {PERIOD_PRESETS.map((p) => {
                                const isBreakPreset =
                                    p.label === "Short Break" || p.label === "Long Break";
                                return (
                                    <button
                                        key={p.label}
                                        type="button"
                                        onClick={() =>
                                            setForm({
                                                ...form,
                                                startTime: p.startTime,
                                                endTime: p.endTime,
                                                ...(isBreakPreset
                                                    ? {
                                                          slotType:
                                                              p.label === "Short Break"
                                                                  ? "SHORT_BREAK"
                                                                  : "LONG_BREAK",
                                                          label: p.label
                                                      }
                                                    : {})
                                            })
                                        }
                                        className={`px-2 py-1 rounded-md border text-[10px] font-medium tabular-nums cursor-pointer ${
                                            isBreakPreset
                                                ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                                : "border-light-border bg-neutral-50 hover:bg-neutral-100"
                                        }`}
                                    >
                                        {isBreakPreset ? `${p.label} ` : ""}
                                        {p.startTime}–{p.endTime}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="font-semibold block mb-1.5">Start Time (24h) *</label>
                            <input
                                type="time"
                                value={form.startTime}
                                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                                className="w-full h-10 px-2.5 rounded-lg border border-light-border tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                            />
                        </div>
                        <div>
                            <label className="font-semibold block mb-1.5">End Time (24h) *</label>
                            <input
                                type="time"
                                value={form.endTime}
                                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                                className="w-full h-10 px-2.5 rounded-lg border border-light-border tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                            />
                        </div>
                    </div>

                    {form.slotType !== "CLASS" ? (
                        <div>
                            <label className="font-semibold block mb-1.5">
                                Break Label (Optional)
                            </label>
                            <input
                                type="text"
                                value={form.label}
                                onChange={(e) => setForm({ ...form, label: e.target.value })}
                                placeholder={
                                    form.slotType === "SHORT_BREAK"
                                        ? "Short Break (e.g. Morning Recess)"
                                        : "Long Break (e.g. Lunch Break)"
                                }
                                className="w-full h-10 px-3 rounded-lg border border-light-border focus:outline-none focus:ring-2 focus:ring-black/10"
                            />
                        </div>
                    ) : (
                        <>
                            {/* Assignment Mode Switcher */}
                            <div className="space-y-3 rounded-xl border border-light-border bg-neutral-50/60 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-black">Subject & Teacher *</span>
                            <div className="inline-flex bg-white p-0.5 rounded-lg border border-light-border">
                                <button
                                    type="button"
                                    onClick={() => setAssignMode("allocated")}
                                    className={`px-2.5 py-1 rounded-md text-[10px] font-semibold cursor-pointer transition ${
                                        assignMode === "allocated"
                                            ? "bg-black text-white"
                                            : "text-black/60 hover:text-black"
                                    }`}
                                >
                                    Allocated ({allocations.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setAssignMode("custom")}
                                    className={`px-2.5 py-1 rounded-md text-[10px] font-semibold cursor-pointer transition ${
                                        assignMode === "custom"
                                            ? "bg-black text-white"
                                            : "text-black/60 hover:text-black"
                                    }`}
                                >
                                    Assign New
                                </button>
                            </div>
                        </div>

                        {assignMode === "allocated" ? (
                            allocations.length > 0 ? (
                                <select
                                    value={form.subjectAllocationId}
                                    onChange={(e) =>
                                        setForm({ ...form, subjectAllocationId: e.target.value })
                                    }
                                    className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                                >
                                    <option value="">Select allocated subject & teacher</option>
                                    {allocations.map((a) => (
                                        <option key={a.id} value={a.id}>
                                            {a.displayName || a.subjectName} —{" "}
                                            {a.teacherName || "Unassigned"}
                                        </option>
                                    ))}
                                </select>
                            ) : (
                                <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                                    No pre-allocated teacher pairs for this section yet. Switch to{" "}
                                    <button
                                        type="button"
                                        onClick={() => setAssignMode("custom")}
                                        className="font-bold underline cursor-pointer"
                                    >
                                        Assign New
                                    </button>{" "}
                                    to pick a subject & teacher directly.
                                </div>
                            )
                        ) : (
                            <div className="space-y-3">
                                <div>
                                    <label className="text-[11px] font-semibold text-black/75 block mb-1">
                                        Subject
                                    </label>
                                    {hasAnySubject ? (
                                        <select
                                            value={form.subjectKey}
                                            onChange={(e) =>
                                                setForm({ ...form, subjectKey: e.target.value })
                                            }
                                            className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                                        >
                                            <option value="">Select subject</option>
                                            {classSubjects.length > 0 && (
                                                <optgroup label={`Mapped to Class ${activeClass?.className || ""}`}>
                                                    {classSubjects.map((cs) => (
                                                        <option key={`cs-${cs.id}`} value={`cs:${cs.id}`}>
                                                            {cs.displayName || cs.subjectName} ({cs.subjectType})
                                                        </option>
                                                    ))}
                                                </optgroup>
                                            )}
                                            {unmappedSubjects.length > 0 && (
                                                <optgroup label="Other School Subjects (will auto-map)">
                                                    {unmappedSubjects.map((s) => (
                                                        <option key={`sub-${s.id}`} value={`sub:${s.id}`}>
                                                            {s.name} ({s.type})
                                                        </option>
                                                    ))}
                                                </optgroup>
                                            )}
                                        </select>
                                    ) : (
                                        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                                            No subjects found yet.{" "}
                                            <Link href="/subjects" className="font-bold underline">
                                                Create a subject
                                            </Link>{" "}
                                            first.
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="text-[11px] font-semibold text-black/75 block mb-1">
                                        Teacher
                                    </label>
                                    {teachers.length > 0 ? (
                                        <select
                                            value={form.staffId}
                                            onChange={(e) =>
                                                setForm({ ...form, staffId: e.target.value })
                                            }
                                            className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                                        >
                                            <option value="">Select teacher</option>
                                            {teachers.map((t) => (
                                                <option key={t.staffId} value={t.staffId}>
                                                    {t.name}
                                                    {t.employeeCode ? ` (${t.employeeCode})` : ""}
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                                            No teachers found yet.{" "}
                                            <Link href="/teachers" className="font-bold underline">
                                                Add a teacher
                                            </Link>{" "}
                                            first.
                                        </p>
                                    )}
                                </div>

                                <p className="text-[10px] text-black/45">
                                    Saving will automatically allocate this subject & teacher to Class{" "}
                                    {activeClass?.className || ""}-
                                    {sections.find((s) => String(s.id) === selectedSectionId)?.name || ""}
                                    .
                                </p>
                            </div>
                        )}
                    </div>

                    <div>
                        <label className="font-semibold block mb-1.5">Room Number (Optional)</label>
                        <input
                            type="text"
                            value={form.roomNumber}
                            onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                            placeholder="e.g. 204 (enables room conflict check)"
                            className="w-full h-10 px-3 rounded-lg border border-light-border tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                        />
                    </div>
                        </>
                    )}

                    {conflictError && (
                        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2 text-rose-700">
                            <AlertCircle size={14} className="shrink-0 mt-0.5" />
                            <span className="font-medium leading-relaxed">{conflictError}</span>
                        </div>
                    )}
                </div>
            </SlideOverDrawer>
        </div>
    );
}
