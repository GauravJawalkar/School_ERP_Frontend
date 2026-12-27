"use client";

import React, { useState } from "react";
import RouteGuard from "@/shared_components/Auth/RouteGuard";
import LoadingSpinner from "@/shared_components/Commons/LoadingSpinner";
import ErrorFallback from "@/shared_components/Commons/Errors/ErrorFallback";
import { useStudentProfile, useStudentMutations } from "../hooks/useStudents";
import { useStudentSchoolContext } from "../hooks/useStudentSchoolContext";
import StudentProfileView from "../components/StudentProfileView";
import EditStudentDrawer from "../components/EditStudentDrawer";
import TransferStudentDrawer from "../components/TransferStudentDrawer";
import PromoteStudentDrawer from "../components/PromoteStudentDrawer";

export default function StudentProfilePage({ studentId }: { studentId: number }) {
    const { data: student, isLoading, isError, refetch } = useStudentProfile(studentId);
    const { isSuperAdmin, classes, academicYears } = useStudentSchoolContext({
        instituteId: student?.instituteId,
        schoolSlug: student?.schoolSlug
    });
    const { updateStudent, transferStudent, promoteStudent } = useStudentMutations();

    const [editOpen, setEditOpen] = useState(false);
    const [transferOpen, setTransferOpen] = useState(false);
    const [promoteOpen, setPromoteOpen] = useState(false);

    if (isLoading) {
        return <LoadingSpinner message="Loading student profile..." containerHeight="h-[60vh]" />;
    }

    if (isError || !student) {
        return <ErrorFallback refetch={refetch} title="Student Profile" />;
    }

    return (
        <RouteGuard permission="student.view">
            <div className="pb-12">
                <StudentProfileView
                    student={student}
                    onEdit={() => setEditOpen(true)}
                    onTransfer={() => setTransferOpen(true)}
                    onPromote={() => setPromoteOpen(true)}
                />

                <EditStudentDrawer
                    student={student}
                    isOpen={editOpen}
                    isPending={updateStudent.isPending}
                    instituteId={isSuperAdmin ? student.instituteId : undefined}
                    onClose={() => setEditOpen(false)}
                    onSave={(id, payload) => updateStudent.mutateAsync({ studentId: id, payload })}
                />

                <TransferStudentDrawer
                    student={student}
                    classes={classes}
                    isOpen={transferOpen}
                    isPending={transferStudent.isPending}
                    instituteId={isSuperAdmin ? student.instituteId : undefined}
                    onClose={() => setTransferOpen(false)}
                    onConfirm={(payload) => transferStudent.mutateAsync(payload)}
                />

                <PromoteStudentDrawer
                    student={student}
                    academicYears={academicYears}
                    classes={classes}
                    isOpen={promoteOpen}
                    isPending={promoteStudent.isPending}
                    instituteId={isSuperAdmin ? student.instituteId : undefined}
                    onClose={() => setPromoteOpen(false)}
                    onConfirm={(payload) => promoteStudent.mutateAsync(payload)}
                />
            </div>
        </RouteGuard>
    );
}
