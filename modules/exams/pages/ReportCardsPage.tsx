"use client";

import React, { useEffect, useState } from "react";
import { Building2, Download, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import { useExamsSchoolContext } from "../hooks/useExamsSchoolContext";
import { useExams } from "../hooks/useExams";
import { useClassReportCards } from "../hooks/useMarks";
import { examsService } from "../api/exams.service";
import ReportCardsListTable from "../components/report-cards/ReportCardsListTable";
import ReportCardPreviewDrawer from "../components/report-cards/ReportCardPreviewDrawer";
import { Select } from "@/shared_components/Commons/Select";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

function ReportCardsContent() {
    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        classes,
        needsSchoolSelection
    } = useExamsSchoolContext();

    const { data: exams = [] } = useExams({ instituteId: activeSchoolId });
    const [examId, setExamId] = useState<string>("");
    const [classId, setClassId] = useState<string>("");
    const [sectionId, setSectionId] = useState<string>("");
    const [previewStudentId, setPreviewStudentId] = useState<number | undefined>();
    const [exporting, setExporting] = useState(false);

    useEffect(() => {
        if (!examId && exams.length > 0) setExamId(String(exams[0]!.id));
    }, [exams, examId]);

    useEffect(() => {
        if (!classId && classes.length > 0) setClassId(String(classes[0]!.id));
    }, [classes, classId]);

    const activeClass = classes.find((c) => String(c.id) === classId);
    const sections = activeClass?.sections || [];

    const { data, isLoading } = useClassReportCards({
        instituteId: activeSchoolId,
        examId: examId ? Number(examId) : undefined,
        classId: classId ? Number(classId) : undefined,
        sectionId: sectionId ? Number(sectionId) : undefined
    });

    const handleExportCsv = async () => {
        if (!activeSchoolId || !examId || !classId) return;
        setExporting(true);
        try {
            const blob = await examsService.exportReportCardsCsv({
                instituteId: activeSchoolId,
                examId: Number(examId),
                classId: Number(classId),
                sectionId: sectionId ? Number(sectionId) : undefined
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `report-cards-exam-${examId}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            toast.success("Class result sheet exported");
        } catch {
            toast.error("Failed to export result sheet");
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Report Cards &amp; Results</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        View ranked class results, switch between grade and percentage display, export CSV, and print report cards.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {isSuperAdmin && (
                        <div className="flex items-center gap-2">
                            <Building2 size={14} className="text-black/50" />
                            <Select
                                size="sm"
                                value={selectedSchoolSlug}
                                onChange={setSelectedSchoolSlug}
                                className="min-w-[190px]"
                                options={[
                                    { value: "", label: "Select School Campus..." },
                                    ...schools.map((s) => ({ value: s.schoolSlug, label: String(s.schoolName) }))
                                ]}
                            />
                        </div>
                    )}

                    {activeSchoolId && examId && classId && (
                        <CanAccess permission="report_card.generate">
                            <button
                                type="button"
                                onClick={handleExportCsv}
                                disabled={exporting}
                                className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                                {exporting ? (
                                    <Loader2 size={13} className="animate-spin" />
                                ) : (
                                    <Download size={13} />
                                )}
                                Export Results CSV
                            </button>
                        </CanAccess>
                    )}
                </div>
            </div>

            {needsSchoolSelection || !activeSchoolId ? (
                <div className="bg-white border border-light-border rounded-xl p-12 text-center space-y-2">
                    <Building2 size={28} className="mx-auto text-black/30" />
                    <p className="text-sm font-bold text-black">Select a School First</p>
                    <p className="text-xs text-black/50">
                        Choose a school campus above to view and print report cards.
                    </p>
                </div>
            ) : (
                <>
                    {/* Filters */}
                    <div className="flex flex-wrap items-center gap-3">
                        <Select
                            size="sm"
                            value={examId}
                            onChange={setExamId}
                            className="min-w-[180px]"
                            options={[
                                { value: "", label: "Select Exam" },
                                ...exams.map((ex) => ({ value: ex.id, label: String(ex.name) }))
                            ]}
                        />
                        <Select
                            size="sm"
                            value={classId}
                            onChange={(val) => {
                                setClassId(val);
                                setSectionId("");
                            }}
                            options={[
                                { value: "", label: "Select Class" },
                                ...classes.map((c) => ({ value: c.id, label: formatClassLabel(c.className) }))
                            ]}
                        />
                        <Select
                            size="sm"
                            value={sectionId}
                            onChange={setSectionId}
                            options={[
                                { value: "", label: "All Sections" },
                                ...sections.map((s) => ({ value: s.id, label: `Sec ${s.name}` }))
                            ]}
                        />
                    </div>

                    {/* KPI Summary */}
                    {data && (
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                                    Evaluated Students
                                </p>
                                <p className="text-xl font-bold text-black mt-1 tabular-nums">
                                    {data.summary.evaluatedCount} / {data.summary.totalStudents}
                                </p>
                            </div>
                            <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                                    Pass Rate
                                </p>
                                <p className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
                                    {data.summary.passRatePct.toFixed(1)}%
                                </p>
                            </div>
                            <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                                    Class Average
                                </p>
                                <p className="text-xl font-bold text-black mt-1 tabular-nums">
                                    {data.summary.avgPercentage.toFixed(1)}%
                                </p>
                            </div>
                            <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                                    Need Attention
                                </p>
                                <p className="text-xl font-bold text-rose-700 mt-1 tabular-nums">
                                    {data.summary.failCount}
                                </p>
                            </div>
                        </div>
                    )}

                    <ReportCardsListTable
                        students={data?.students || []}
                        displayMode={data?.exam.resultDisplayMode || "BOTH"}
                        isLoading={isLoading}
                        onPreview={(studentId) => setPreviewStudentId(studentId)}
                    />

                    <ReportCardPreviewDrawer
                        isOpen={Boolean(previewStudentId)}
                        examId={examId ? Number(examId) : undefined}
                        studentId={previewStudentId}
                        instituteId={activeSchoolId}
                        onClose={() => setPreviewStudentId(undefined)}
                    />
                </>
            )}
        </div>
    );
}

export default function ReportCardsPage() {
    return (
        <RouteGuard permission="report_card.view">
            <ReportCardsContent />
        </RouteGuard>
    );
}
