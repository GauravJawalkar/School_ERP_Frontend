"use client";

import React, { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, BookMarked, Layers, UserCheck, Loader2 } from "lucide-react";
import { DataTable, DataTableColumn } from "@/shared_components/Commons/DataTable";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { usePermission } from "@/hooks/usePermission";
import { SUBJECT_TYPE_OPTIONS } from "../constants/academics.constants";
import {
    allocationFormSchema,
    classSubjectFormSchema,
    subjectFormSchema
} from "../lib/academics.utils";
import type {
    ClassSubjectRecord,
    SubjectRecord,
    SubjectType,
    TeacherAllocationRecord
} from "../types/academics.types";
import type {
    AcademicClassOption,
    AcademicYearOption,
    TeacherOption
} from "../hooks/useAcademicSchoolContext";
import {
    useAcademicMutations,
    useAllocations,
    useClassSubjects,
    useSubjects
} from "../hooks/useAcademics";

interface SubjectsManagerProps {
    instituteId: number;
    classes: AcademicClassOption[];
    academicYears: AcademicYearOption[];
    teachers: TeacherOption[];
}

type ActiveTab = "subjects" | "mapping" | "allocations";

export default function SubjectsManager({
    instituteId,
    classes,
    academicYears,
    teachers
}: SubjectsManagerProps) {
    const { can } = usePermission();
    const canCreate = can("subject.create");
    const canUpdate = can("subject.update");
    const canDelete = can("subject.delete");

    const [activeTab, setActiveTab] = useState<ActiveTab>("subjects");
    const [filterYearId, setFilterYearId] = useState<string>("");
    const [filterClassId, setFilterClassId] = useState<string>("");

    const { data: subjects = [], isLoading: subjectsLoading } = useSubjects({
        instituteId,
        includeInactive: true
    });
    const { data: classSubjects = [], isLoading: mappingLoading } = useClassSubjects({
        instituteId,
        academicYearId: filterYearId ? Number(filterYearId) : undefined,
        classId: filterClassId ? Number(filterClassId) : undefined
    });
    const { data: allocations = [], isLoading: allocationsLoading } = useAllocations({
        instituteId,
        academicYearId: filterYearId ? Number(filterYearId) : undefined,
        classId: filterClassId ? Number(filterClassId) : undefined
    });

    const {
        createSubject,
        updateSubject,
        deleteSubject,
        createClassSubject,
        deleteClassSubject,
        createAllocation,
        deleteAllocation
    } = useAcademicMutations();

    const defaultYearId = useMemo(
        () => String(academicYears.find((y) => y.isActive)?.id || academicYears[0]?.id || ""),
        [academicYears]
    );

    // Subject Modal State
    const [showSubjectModal, setShowSubjectModal] = useState(false);
    const [editingSubject, setEditingSubject] = useState<SubjectRecord | null>(null);
    const [subjectForm, setSubjectForm] = useState({
        name: "",
        code: "",
        type: "THEORY" as SubjectType,
        description: "",
        isActive: true
    });
    const [subjectError, setSubjectError] = useState<string | null>(null);

    // Mapping Modal State
    const [showMapModal, setShowMapModal] = useState(false);
    const [mapForm, setMapForm] = useState({
        academicYearId: "",
        classId: "",
        subjectId: "",
        displayName: "",
        maxMarks: "100",
        minPassingMarks: "33",
        isCompulsory: true
    });
    const [mapError, setMapError] = useState<string | null>(null);

    // Allocation Modal State
    const [showAllocModal, setShowAllocModal] = useState(false);
    const [allocForm, setAllocForm] = useState({
        academicYearId: "",
        classId: "",
        sectionId: "",
        classSubjectId: "",
        staffId: ""
    });
    const [allocError, setAllocError] = useState<string | null>(null);

    const subjectColumns: DataTableColumn<SubjectRecord>[] = useMemo(
        () => [
            {
                id: "name",
                header: "Subject",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "name",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-bold text-black block">{row.name}</span>
                        {row.description && (
                            <span className="text-[10px] text-black/45 block truncate max-w-xs">
                                {row.description}
                            </span>
                        )}
                    </div>
                )
            },
            {
                id: "code",
                header: "Code",
                align: "center",
                accessorKey: "code",
                cell: ({ row }) => (
                    <span className="tabular-nums text-black/70 font-medium whitespace-nowrap">
                        {row.code || "—"}
                    </span>
                )
            },
            {
                id: "type",
                header: "Type",
                align: "center",
                accessorKey: "type",
                cell: ({ row }) => (
                    <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border border-light-border bg-neutral-50 text-black/75 whitespace-nowrap">
                        {row.type}
                    </span>
                )
            },
            {
                id: "isActive",
                header: "Status",
                align: "center",
                cell: ({ row }) => (
                    <DataTable.StatusBadge
                        status={row.isActive ? "Active" : "Inactive"}
                        variant={row.isActive ? "active" : "inactive"}
                    />
                )
            }
        ],
        []
    );

    const mappingColumns: DataTableColumn<ClassSubjectRecord>[] = useMemo(
        () => [
            {
                id: "className",
                header: "Class",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "className",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-bold text-black block">Class {row.className}</span>
                        <span className="text-[10px] text-black/45 block">{row.academicYearName}</span>
                    </div>
                )
            },
            {
                id: "subject",
                header: "Subject",
                sortable: true,
                accessorFn: (r) => r.displayName || r.subjectName,
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-semibold text-black block">
                            {row.displayName || row.subjectName}
                        </span>
                        <span className="text-[10px] text-black/45 block">
                            {row.subjectName} • {row.subjectType}
                        </span>
                    </div>
                )
            },
            {
                id: "marks",
                header: "Marks (Pass / Max)",
                align: "center",
                cell: ({ row }) => (
                    <span className="tabular-nums font-medium text-black/75 whitespace-nowrap">
                        {row.minPassingMarks ?? "—"} / {row.maxMarks ?? "—"}
                    </span>
                )
            },
            {
                id: "isCompulsory",
                header: "Category",
                align: "center",
                cell: ({ row }) => (
                    <DataTable.StatusBadge
                        status={row.isCompulsory ? "Compulsory" : "Optional"}
                        variant={row.isCompulsory ? "active" : "neutral"}
                    />
                )
            }
        ],
        []
    );

    const allocationColumns: DataTableColumn<TeacherAllocationRecord>[] = useMemo(
        () => [
            {
                id: "classSection",
                header: "Class & Section",
                isAlwaysVisible: true,
                sortable: true,
                accessorFn: (r) => `${r.className} ${r.sectionName}`,
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-bold text-black block">
                            Class {row.className} • Sec {row.sectionName}
                        </span>
                        <span className="text-[10px] text-black/45 block">{row.academicYearName}</span>
                    </div>
                )
            },
            {
                id: "subject",
                header: "Subject",
                sortable: true,
                accessorFn: (r) => r.displayName || r.subjectName,
                cell: ({ row }) => (
                    <span className="font-semibold text-black/85 whitespace-nowrap">
                        {row.displayName || row.subjectName}
                    </span>
                )
            },
            {
                id: "teacher",
                header: "Assigned Teacher",
                sortable: true,
                accessorFn: (r) => r.teacherName || "",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-semibold text-black block">
                            {row.teacherName || "—"}
                        </span>
                        {row.employeeCode && (
                            <span className="text-[10px] text-black/45 tabular-nums block">
                                {row.employeeCode}
                            </span>
                        )}
                    </div>
                )
            }
        ],
        []
    );

    const handleSaveSubject = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubjectError(null);
        const parsed = subjectFormSchema.safeParse(subjectForm);
        if (!parsed.success) {
            setSubjectError(parsed.error.issues[0]?.message || "Invalid subject fields");
            return;
        }
        try {
            if (editingSubject) {
                await updateSubject.mutateAsync({
                    id: editingSubject.id,
                    payload: {
                        name: parsed.data.name,
                        code: parsed.data.code || null,
                        type: parsed.data.type,
                        description: parsed.data.description || null,
                        isActive: parsed.data.isActive
                    }
                });
            } else {
                await createSubject.mutateAsync({
                    name: parsed.data.name,
                    code: parsed.data.code || null,
                    type: parsed.data.type,
                    description: parsed.data.description || null,
                    isActive: parsed.data.isActive,
                    instituteId
                });
            }
            setShowSubjectModal(false);
            setEditingSubject(null);
        } catch {}
    };

    const handleSaveMapping = async (e: React.FormEvent) => {
        e.preventDefault();
        setMapError(null);
        const parsed = classSubjectFormSchema.safeParse(mapForm);
        if (!parsed.success) {
            setMapError(parsed.error.issues[0]?.message || "Invalid mapping fields");
            return;
        }
        try {
            await createClassSubject.mutateAsync({
                academicYearId: parsed.data.academicYearId,
                classId: parsed.data.classId,
                subjectId: parsed.data.subjectId,
                displayName: parsed.data.displayName,
                maxMarks: parsed.data.maxMarks === "" || parsed.data.maxMarks === undefined ? null : Number(parsed.data.maxMarks),
                minPassingMarks:
                    parsed.data.minPassingMarks === "" || parsed.data.minPassingMarks === undefined
                        ? null
                        : Number(parsed.data.minPassingMarks),
                isCompulsory: parsed.data.isCompulsory,
                instituteId
            });
            setShowMapModal(false);
        } catch {}
    };

    const handleSaveAllocation = async (e: React.FormEvent) => {
        e.preventDefault();
        setAllocError(null);
        const parsed = allocationFormSchema.safeParse(allocForm);
        if (!parsed.success) {
            setAllocError(parsed.error.issues[0]?.message || "Invalid allocation fields");
            return;
        }
        try {
            await createAllocation.mutateAsync({
                ...parsed.data,
                instituteId
            });
            setShowAllocModal(false);
        } catch {}
    };

    const selectedAllocClass = classes.find((c) => String(c.id) === allocForm.classId);
    const eligibleClassSubjects = classSubjects.filter(
        (cs) =>
            (!allocForm.classId || String(cs.classId) === allocForm.classId) &&
            (!allocForm.academicYearId || String(cs.academicYearId) === allocForm.academicYearId)
    );

    return (
        <div className="space-y-5">
            {/* Tabs & Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="inline-flex bg-neutral-100 p-1 rounded-xl border border-light-border w-fit">
                    {[
                        { id: "subjects", label: "Subjects Catalog", icon: BookMarked },
                        { id: "mapping", label: "Class Mapping", icon: Layers },
                        { id: "allocations", label: "Teacher Allocations", icon: UserCheck }
                    ].map((tab) => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id as ActiveTab)}
                                className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                                    active
                                        ? "bg-white text-black shadow-xs border border-light-border"
                                        : "text-black/55 hover:text-black"
                                }`}
                            >
                                <Icon size={13} /> {tab.label}
                            </button>
                        );
                    })}
                </div>

                {activeTab === "subjects" && canCreate && (
                    <button
                        type="button"
                        onClick={() => {
                            setEditingSubject(null);
                            setSubjectError(null);
                            setSubjectForm({
                                name: "",
                                code: "",
                                type: "THEORY",
                                description: "",
                                isActive: true
                            });
                            setShowSubjectModal(true);
                        }}
                        className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                        <Plus size={14} /> Add Subject
                    </button>
                )}

                {activeTab === "mapping" && canCreate && (
                    <button
                        type="button"
                        onClick={() => {
                            setMapError(null);
                            setMapForm({
                                academicYearId: filterYearId || defaultYearId,
                                classId: filterClassId || "",
                                subjectId: subjects[0]?.id ? String(subjects[0].id) : "",
                                displayName: subjects[0]?.name || "",
                                maxMarks: "100",
                                minPassingMarks: "33",
                                isCompulsory: true
                            });
                            setShowMapModal(true);
                        }}
                        className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                        <Plus size={14} /> Map Subject to Class
                    </button>
                )}

                {activeTab === "allocations" && canUpdate && (
                    <button
                        type="button"
                        onClick={() => {
                            setAllocError(null);
                            setAllocForm({
                                academicYearId: filterYearId || defaultYearId,
                                classId: filterClassId || "",
                                sectionId: "",
                                classSubjectId: "",
                                staffId: teachers[0]?.staffId ? String(teachers[0].staffId) : ""
                            });
                            setShowAllocModal(true);
                        }}
                        className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                        <Plus size={14} /> Allocate Teacher
                    </button>
                )}
            </div>

            {/* Filters for Mapping & Allocations */}
            {activeTab !== "subjects" && (
                <div className="flex flex-wrap items-center gap-3">
                    <select
                        value={filterYearId}
                        onChange={(e) => setFilterYearId(e.target.value)}
                        className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs"
                    >
                        <option value="">All Academic Years</option>
                        {academicYears.map((y) => (
                            <option key={y.id} value={y.id}>
                                {y.name} {y.isActive ? "(Active)" : ""}
                            </option>
                        ))}
                    </select>
                    <select
                        value={filterClassId}
                        onChange={(e) => setFilterClassId(e.target.value)}
                        className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs"
                    >
                        <option value="">All Classes</option>
                        {classes.map((c) => (
                            <option key={c.id} value={c.id}>
                                Class {c.className}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {/* Tables */}
            {activeTab === "subjects" && (
                <DataTable<SubjectRecord>
                    tableId="academics-subjects"
                    data={subjects}
                    columns={subjectColumns}
                    isLoading={subjectsLoading}
                    getRowId={(r) => `sub-${r.id}`}
                    actions={
                        canUpdate || canDelete
                            ? (row) => {
                                  const list = [];
                                  if (canUpdate) {
                                      list.push({
                                          label: "Edit",
                                          icon: <Pencil size={14} />,
                                          onClick: () => {
                                              setEditingSubject(row);
                                              setSubjectError(null);
                                              setSubjectForm({
                                                  name: row.name,
                                                  code: row.code || "",
                                                  type: row.type,
                                                  description: row.description || "",
                                                  isActive: Boolean(row.isActive)
                                              });
                                              setShowSubjectModal(true);
                                          }
                                      });
                                  }
                                  if (canDelete) {
                                      list.push({
                                          label: "Delete",
                                          icon: <Trash2 size={14} />,
                                          danger: true,
                                          onClick: () => {
                                              if (window.confirm(`Delete subject "${row.name}"?`)) {
                                                  deleteSubject.mutate(row.id);
                                              }
                                          }
                                      });
                                  }
                                  return list;
                              }
                            : undefined
                    }
                    emptyState={{
                        title: "No subjects created yet.",
                        description: "Add subjects like Mathematics, Science, English, etc."
                    }}
                />
            )}

            {activeTab === "mapping" && (
                <DataTable<ClassSubjectRecord>
                    tableId="academics-class-subjects"
                    data={classSubjects}
                    columns={mappingColumns}
                    isLoading={mappingLoading}
                    getRowId={(r) => `cs-${r.id}`}
                    actions={
                        canDelete
                            ? (row) => [
                                  {
                                      label: "Remove Mapping",
                                      icon: <Trash2 size={14} />,
                                      danger: true,
                                      onClick: () => {
                                          if (
                                              window.confirm(
                                                  `Remove "${row.displayName || row.subjectName}" from Class ${row.className}?`
                                              )
                                          ) {
                                              deleteClassSubject.mutate(row.id);
                                          }
                                      }
                                  }
                              ]
                            : undefined
                    }
                    emptyState={{
                        title: "No class subject mappings found.",
                        description: "Map subjects to classes before allocating teachers."
                    }}
                />
            )}

            {activeTab === "allocations" && (
                <DataTable<TeacherAllocationRecord>
                    tableId="academics-teacher-allocations"
                    data={allocations}
                    columns={allocationColumns}
                    isLoading={allocationsLoading}
                    getRowId={(r) => `alloc-${r.id}`}
                    actions={
                        canDelete
                            ? (row) => [
                                  {
                                      label: "Remove Allocation",
                                      icon: <Trash2 size={14} />,
                                      danger: true,
                                      onClick: () => {
                                          if (
                                              window.confirm(
                                                  `Remove ${row.teacherName} from ${row.subjectName} (Class ${row.className}-${row.sectionName})?`
                                              )
                                          ) {
                                              deleteAllocation.mutate(row.id);
                                          }
                                      }
                                  }
                              ]
                            : undefined
                    }
                    emptyState={{
                        title: "No teacher allocations yet.",
                        description: "Assign teachers to class subjects to build your timetable."
                    }}
                />
            )}

            {/* Drawer: Add/Edit Subject */}
            <SlideOverDrawer
                isOpen={showSubjectModal}
                onClose={() => setShowSubjectModal(false)}
                title={editingSubject ? "Edit Subject" : "Add Subject"}
                subtitle="Manage your school's subject catalog"
                icon={<BookMarked size={15} />}
                onSubmit={handleSaveSubject}
                footer={
                    <>
                        <button
                            type="button"
                            onClick={() => setShowSubjectModal(false)}
                            className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={createSubject.isPending || updateSubject.isPending}
                            className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                            {(createSubject.isPending || updateSubject.isPending) && (
                                <Loader2 size={13} className="animate-spin" />
                            )}
                            Save Subject
                        </button>
                    </>
                }
            >
                <div className="space-y-4 text-xs">
                    <div>
                        <label className="font-semibold block mb-1.5">Subject Name *</label>
                        <input
                            type="text"
                            value={subjectForm.name}
                            onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                            placeholder="e.g. Mathematics"
                            className="w-full h-10 px-3 rounded-lg border border-light-border focus:outline-none focus:ring-2 focus:ring-black/10"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="font-semibold block mb-1.5">Subject Code</label>
                            <input
                                type="text"
                                value={subjectForm.code}
                                onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                                placeholder="e.g. MATH101"
                                className="w-full h-10 px-3 rounded-lg border border-light-border focus:outline-none focus:ring-2 focus:ring-black/10"
                            />
                        </div>
                        <div>
                            <label className="font-semibold block mb-1.5">Type *</label>
                            <select
                                value={subjectForm.type}
                                onChange={(e) => setSubjectForm({ ...subjectForm, type: e.target.value as SubjectType })}
                                className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                            >
                                {SUBJECT_TYPE_OPTIONS.map((t) => (
                                    <option key={t.value} value={t.value}>{t.label}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div>
                        <label className="font-semibold block mb-1.5">Description</label>
                        <input
                            type="text"
                            value={subjectForm.description}
                            onChange={(e) => setSubjectForm({ ...subjectForm, description: e.target.value })}
                            placeholder="Optional description"
                            className="w-full h-10 px-3 rounded-lg border border-light-border focus:outline-none focus:ring-2 focus:ring-black/10"
                        />
                    </div>
                    <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                        <input
                            type="checkbox"
                            checked={subjectForm.isActive}
                            onChange={(e) => setSubjectForm({ ...subjectForm, isActive: e.target.checked })}
                            className="accent-black"
                        />
                        Active
                    </label>
                    {subjectError && (
                        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                            {subjectError}
                        </div>
                    )}
                </div>
            </SlideOverDrawer>

            {/* Drawer: Map Subject to Class */}
            <SlideOverDrawer
                isOpen={showMapModal}
                onClose={() => setShowMapModal(false)}
                title="Map Subject to Class"
                subtitle="Link a subject and define marks bounds for a class"
                icon={<Layers size={15} />}
                onSubmit={handleSaveMapping}
                footer={
                    <>
                        <button
                            type="button"
                            onClick={() => setShowMapModal(false)}
                            className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={createClassSubject.isPending}
                            className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                            {createClassSubject.isPending && <Loader2 size={13} className="animate-spin" />}
                            Save Mapping
                        </button>
                    </>
                }
            >
                <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="font-semibold block mb-1.5">Academic Year *</label>
                            <select
                                value={mapForm.academicYearId}
                                onChange={(e) => setMapForm({ ...mapForm, academicYearId: e.target.value })}
                                className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                            >
                                <option value="">Select year</option>
                                {academicYears.map((y) => (
                                    <option key={y.id} value={y.id}>{y.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="font-semibold block mb-1.5">Class *</label>
                            <select
                                value={mapForm.classId}
                                onChange={(e) => setMapForm({ ...mapForm, classId: e.target.value })}
                                className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                            >
                                <option value="">Select class</option>
                                {classes.map((c) => (
                                    <option key={c.id} value={c.id}>Class {c.className}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div>
                        <label className="font-semibold block mb-1.5">Subject *</label>
                        <select
                            value={mapForm.subjectId}
                            onChange={(e) => {
                                const sub = subjects.find((s) => String(s.id) === e.target.value);
                                setMapForm({
                                    ...mapForm,
                                    subjectId: e.target.value,
                                    displayName: sub?.name || mapForm.displayName
                                });
                            }}
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                        >
                            <option value="">Select subject</option>
                            {subjects.filter((s) => s.isActive).map((s) => (
                                <option key={s.id} value={s.id}>{s.name} ({s.type})</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="font-semibold block mb-1.5">Display Name *</label>
                        <input
                            type="text"
                            value={mapForm.displayName}
                            onChange={(e) => setMapForm({ ...mapForm, displayName: e.target.value })}
                            className="w-full h-10 px-3 rounded-lg border border-light-border focus:outline-none focus:ring-2 focus:ring-black/10"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="font-semibold block mb-1.5">Max Marks</label>
                            <input
                                type="number"
                                min="1"
                                max="1000"
                                value={mapForm.maxMarks}
                                onChange={(e) => setMapForm({ ...mapForm, maxMarks: e.target.value })}
                                className="w-full h-10 px-3 rounded-lg border border-light-border tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                            />
                        </div>
                        <div>
                            <label className="font-semibold block mb-1.5">Min Passing Marks</label>
                            <input
                                type="number"
                                min="0"
                                max="1000"
                                value={mapForm.minPassingMarks}
                                onChange={(e) => setMapForm({ ...mapForm, minPassingMarks: e.target.value })}
                                className="w-full h-10 px-3 rounded-lg border border-light-border tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                            />
                        </div>
                    </div>
                    <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                        <input
                            type="checkbox"
                            checked={mapForm.isCompulsory}
                            onChange={(e) => setMapForm({ ...mapForm, isCompulsory: e.target.checked })}
                            className="accent-black"
                        />
                        Compulsory subject
                    </label>
                    {mapError && (
                        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                            {mapError}
                        </div>
                    )}
                </div>
            </SlideOverDrawer>

            {/* Drawer: Allocate Teacher */}
            <SlideOverDrawer
                isOpen={showAllocModal}
                onClose={() => setShowAllocModal(false)}
                title="Allocate Teacher to Subject"
                subtitle="Assign a teacher to teach a class subject for a section"
                icon={<UserCheck size={15} />}
                onSubmit={handleSaveAllocation}
                footer={
                    <>
                        <button
                            type="button"
                            onClick={() => setShowAllocModal(false)}
                            className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={createAllocation.isPending}
                            className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                            {createAllocation.isPending && <Loader2 size={13} className="animate-spin" />}
                            Allocate Teacher
                        </button>
                    </>
                }
            >
                <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="font-semibold block mb-1.5">Academic Year *</label>
                            <select
                                value={allocForm.academicYearId}
                                onChange={(e) => setAllocForm({ ...allocForm, academicYearId: e.target.value, classSubjectId: "" })}
                                className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                            >
                                <option value="">Select year</option>
                                {academicYears.map((y) => (
                                    <option key={y.id} value={y.id}>{y.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="font-semibold block mb-1.5">Class *</label>
                            <select
                                value={allocForm.classId}
                                onChange={(e) => setAllocForm({ ...allocForm, classId: e.target.value, sectionId: "", classSubjectId: "" })}
                                className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                            >
                                <option value="">Select class</option>
                                {classes.map((c) => (
                                    <option key={c.id} value={c.id}>Class {c.className}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="font-semibold block mb-1.5">Section *</label>
                            <select
                                value={allocForm.sectionId}
                                onChange={(e) => setAllocForm({ ...allocForm, sectionId: e.target.value })}
                                className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                            >
                                <option value="">Select section</option>
                                {(selectedAllocClass?.sections || []).map((sec) => (
                                    <option key={sec.id} value={sec.id}>Sec {sec.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="font-semibold block mb-1.5">Mapped Subject *</label>
                            <select
                                value={allocForm.classSubjectId}
                                onChange={(e) => setAllocForm({ ...allocForm, classSubjectId: e.target.value })}
                                className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                            >
                                <option value="">Select subject</option>
                                {eligibleClassSubjects.map((cs) => (
                                    <option key={cs.id} value={cs.id}>{cs.displayName || cs.subjectName}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div>
                        <label className="font-semibold block mb-1.5">Teacher *</label>
                        <select
                            value={allocForm.staffId}
                            onChange={(e) => setAllocForm({ ...allocForm, staffId: e.target.value })}
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                        >
                            <option value="">Select teacher</option>
                            {teachers.map((t) => (
                                <option key={t.staffId} value={t.staffId}>
                                    {t.name} {t.employeeCode ? `(${t.employeeCode})` : ""}
                                </option>
                            ))}
                        </select>
                    </div>
                    {allocError && (
                        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                            {allocError}
                        </div>
                    )}
                </div>
            </SlideOverDrawer>
        </div>
    );
}
