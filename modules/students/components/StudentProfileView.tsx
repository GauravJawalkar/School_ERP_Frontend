"use client";

import React from "react";
import Link from "next/link";
import {
    ArrowLeft,
    Mail,
    Phone,
    Calendar,
    MapPin,
    Users,
    FileText,
    IndianRupee,
    GraduationCap,
    Pencil,
    ArrowLeftRight,
    TrendingUp
} from "lucide-react";
import { DataTableStatusBadge } from "@/shared_components/Commons/DataTable/DataTableStatusBadge";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import type { StudentProfile } from "../types/students.types";
import {
    formatStudentDate,
    getStudentInitials,
    getStudentStatusMeta
} from "../lib/students.utils";

interface StudentProfileViewProps {
    student: StudentProfile;
    onEdit: () => void;
    onTransfer: () => void;
    onPromote: () => void;
}

export default function StudentProfileView({
    student,
    onEdit,
    onTransfer,
    onPromote
}: StudentProfileViewProps) {
    const statusMeta = getStudentStatusMeta(student.status);

    return (
        <div className="space-y-6">
            <div>
                <Link
                    href="/students"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-black/55 hover:text-black transition"
                >
                    <ArrowLeft size={14} />
                    Back to Students Directory
                </Link>
            </div>

            {/* Hero Header */}
            <div className="bg-white border border-light-border rounded-xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-black text-white flex items-center justify-center text-xl font-bold shrink-0">
                        {getStudentInitials(student.firstName, student.lastName)}
                    </div>
                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-xl font-bold text-black">
                                {student.firstName} {student.lastName}
                            </h1>
                            <DataTableStatusBadge
                                status={statusMeta.label}
                                variant={statusMeta.variant}
                            />
                        </div>
                        <p className="text-xs text-black/55 font-medium tabular-nums">
                            Class {student.className || "—"}
                            {student.sectionName ? ` • Section ${student.sectionName}` : ""}
                            {" • "}Admission #{student.admissionNo ?? "—"}
                            {" • "}Roll #{student.rollNo ?? "—"}
                        </p>
                        <div className="flex flex-wrap items-center gap-4 text-[11px] text-black/60 pt-1">
                            <span className="inline-flex items-center gap-1">
                                <Mail size={12} /> {student.email || "—"}
                            </span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                                <Phone size={12} /> {student.phone || "—"}
                            </span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                                <Calendar size={12} /> DOB: {formatStudentDate(student.DOB)}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <CanAccess permission="student.update">
                        <button
                            type="button"
                            onClick={onEdit}
                            className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 transition inline-flex items-center gap-1.5 cursor-pointer"
                        >
                            <Pencil size={13} /> Edit
                        </button>
                        {student.status === "ACTIVE" && (
                            <button
                                type="button"
                                onClick={onTransfer}
                                className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 transition inline-flex items-center gap-1.5 cursor-pointer"
                            >
                                <ArrowLeftRight size={13} /> Transfer
                            </button>
                        )}
                    </CanAccess>
                    <CanAccess permission="student.promote">
                        {student.status === "ACTIVE" && (
                            <button
                                type="button"
                                onClick={onPromote}
                                className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition inline-flex items-center gap-1.5 cursor-pointer"
                            >
                                <TrendingUp size={13} /> Promote
                            </button>
                        )}
                    </CanAccess>
                </div>
            </div>

            {/* Summary KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs flex flex-col justify-between">
                    <div>
                        <p className="text-[10px] font-bold text-black/45 uppercase tracking-wider flex items-center gap-1.5">
                            <GraduationCap size={13} /> Enrollments
                        </p>
                        <p className="text-xl font-bold text-black mt-1 tabular-nums">
                            {student.enrollmentHistory.length}
                        </p>
                        <p className="text-[11px] text-black/50 mt-0.5">Academic sessions recorded</p>
                    </div>
                    <CanAccess permission="attendance.view">
                        <Link
                            href="/attendance"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-black hover:underline mt-2"
                        >
                            Open Attendance →
                        </Link>
                    </CanAccess>
                </div>
                <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs flex flex-col justify-between">
                    <div>
                        <p className="text-[10px] font-bold text-black/45 uppercase tracking-wider flex items-center gap-1.5">
                            <IndianRupee size={13} /> Assigned Fees
                        </p>
                        <p className="text-xl font-bold text-black mt-1 tabular-nums">
                            ₹{student.feeSummary.totalAssigned.toLocaleString("en-IN")}
                        </p>
                        <p className="text-[11px] text-black/50 mt-0.5 tabular-nums">
                            {student.feeSummary.assignmentCount} fee item(s)
                        </p>
                    </div>
                    <CanAccess permission="fees.collect">
                        <Link
                            href={`/fees/collect?studentId=${student.id}`}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-black hover:underline mt-2"
                        >
                            Open Fee Collection →
                        </Link>
                    </CanAccess>
                </div>
                <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                    <p className="text-[10px] font-bold text-black/45 uppercase tracking-wider flex items-center gap-1.5">
                        <FileText size={13} /> Documents
                    </p>
                    <p className="text-xl font-bold text-black mt-1 tabular-nums">
                        {student.documents.length}
                    </p>
                    <p className="text-[11px] text-black/50 mt-0.5">Uploaded records</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Enrollment History & Documents */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white border border-light-border rounded-xl p-5 shadow-xs space-y-4">
                        <h2 className="text-sm font-bold text-black">Enrollment History</h2>
                        {student.enrollmentHistory.length === 0 ? (
                            <p className="text-xs text-black/45 py-4">No enrollment history found.</p>
                        ) : (
                            <div className="overflow-x-auto border border-light-border rounded-lg">
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="bg-neutral-50 border-b border-light-border text-left text-[10px] font-bold uppercase tracking-wider text-black/50">
                                            <th className="px-3.5 py-2.5 whitespace-nowrap">Academic Year</th>
                                            <th className="px-3.5 py-2.5 whitespace-nowrap">Class & Section</th>
                                            <th className="px-3.5 py-2.5 whitespace-nowrap">Enrolled</th>
                                            <th className="px-3.5 py-2.5 whitespace-nowrap">Status</th>
                                            <th className="px-3.5 py-2.5 whitespace-nowrap">Note</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-light-border">
                                        {student.enrollmentHistory.map((item) => (
                                            <tr key={item.id} className="hover:bg-gray-50/60">
                                                <td className="px-3.5 py-2.5 font-semibold text-black whitespace-nowrap">
                                                    {item.academicYearName || `Year #${item.academicYearId}`}
                                                </td>
                                                <td className="px-3.5 py-2.5 whitespace-nowrap">
                                                    Class {item.className || item.classId}
                                                    {item.sectionName ? ` • Sec ${item.sectionName}` : ""}
                                                </td>
                                                <td className="px-3.5 py-2.5 tabular-nums whitespace-nowrap text-black/65">
                                                    {formatStudentDate(item.enrollmentDate)}
                                                </td>
                                                <td className="px-3.5 py-2.5">
                                                    <DataTableStatusBadge status={item.status} />
                                                </td>
                                                <td className="px-3.5 py-2.5 text-black/55">
                                                    {item.exitReason || "—"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    <div className="bg-white border border-light-border rounded-xl p-5 shadow-xs space-y-3">
                        <h2 className="text-sm font-bold text-black">Uploaded Documents</h2>
                        {student.documents.length === 0 ? (
                            <p className="text-xs text-black/45 py-3">No documents uploaded yet.</p>
                        ) : (
                            <div className="divide-y divide-light-border border border-light-border rounded-lg">
                                {student.documents.map((doc) => (
                                    <div key={doc.id} className="p-3 flex items-center justify-between text-xs">
                                        <div>
                                            <p className="font-semibold text-black">{doc.documentName}</p>
                                            <p className="text-[10px] text-black/45 uppercase tracking-wider">
                                                {doc.documentType} • {formatStudentDate(doc.uploadedAt)}
                                            </p>
                                        </div>
                                        <a
                                            href={doc.documentUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="px-2.5 py-1 rounded-md border border-light-border hover:bg-neutral-50 font-semibold text-black/75"
                                        >
                                            View
                                        </a>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Column: Parent / Guardian Card */}
                <div className="bg-white border border-light-border rounded-xl p-5 shadow-xs space-y-4 h-fit">
                    <div className="flex items-center gap-2 border-b border-light-border pb-3">
                        <Users size={15} className="text-black/60" />
                        <h2 className="text-sm font-bold text-black">Parent & Guardian Details</h2>
                    </div>

                    {!student.parent ? (
                        <p className="text-xs text-black/45">No parent/guardian info linked.</p>
                    ) : (
                        <div className="space-y-3 text-xs">
                            <div>
                                <span className="text-[10px] font-bold text-black/40 uppercase tracking-wider block">Father</span>
                                <span className="font-semibold text-black">{student.parent.fatherName}</span>
                                {student.parent.fatherPhone && (
                                    <span className="block text-black/55 tabular-nums">{student.parent.fatherPhone}</span>
                                )}
                            </div>
                            <div>
                                <span className="text-[10px] font-bold text-black/40 uppercase tracking-wider block">Mother</span>
                                <span className="font-semibold text-black">{student.parent.motherName}</span>
                                {student.parent.motherPhone && (
                                    <span className="block text-black/55 tabular-nums">{student.parent.motherPhone}</span>
                                )}
                            </div>
                            <div>
                                <span className="text-[10px] font-bold text-black/40 uppercase tracking-wider block">Primary Phone</span>
                                <span className="font-semibold text-black tabular-nums">{student.parent.primaryPhone}</span>
                            </div>
                            <div>
                                <span className="text-[10px] font-bold text-black/40 uppercase tracking-wider flex items-center gap-1">
                                    <MapPin size={11} /> Address
                                </span>
                                <p className="text-black/75 mt-0.5 leading-relaxed">
                                    {student.parent.address}
                                    {student.parent.city ? `, ${student.parent.city}` : ""}
                                    {student.parent.state ? `, ${student.parent.state}` : ""}
                                    {student.parent.pincode ? ` - ${student.parent.pincode}` : ""}
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
