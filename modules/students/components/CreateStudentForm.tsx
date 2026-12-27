"use client";

import { useState, useMemo } from "react";
import { useForm } from "@tanstack/react-form";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import StepIndicator from "@/shared_components/Forms/StepIndicator";
import FormInput from "@/shared_components/Forms/FormInput";
import { RequiredBadge } from "@/shared_components/Commons/RequiredBadge";
import { studentFormSchema } from "../lib/students.utils";
import type {
    AcademicYearOption,
    ClassOption,
    CreateStudentPayload,
    StudentCategory,
    StudentGender
} from "../types/students.types";

const STEPS = [
    { label: "Personal & Academic" },
    { label: "Parent / Guardian" },
    { label: "Portal Account" }
];

interface CreateStudentFormProps {
    academicYears: AcademicYearOption[];
    classes: ClassOption[];
    instituteId?: number;
    isPending?: boolean;
    onSubmit: (payload: CreateStudentPayload) => Promise<any>;
}

export default function CreateStudentForm({
    academicYears = [],
    classes = [],
    instituteId,
    isPending = false,
    onSubmit
}: CreateStudentFormProps) {
    const [step, setStep] = useState(0);

    const activeYear = useMemo(
        () => academicYears.find((y) => y.isActive) || academicYears[0],
        [academicYears]
    );

    const form = useForm({
        defaultValues: {
            firstName: "",
            lastName: "",
            DOB: "",
            gender: "MALE" as StudentGender,
            category: "GENERAL" as StudentCategory,
            academicYearId: activeYear?.id ? String(activeYear.id) : "",
            currentClassId: "",
            currentSectionId: "",
            rollNo: "",
            admissionNo: "",
            fatherName: "",
            motherName: "",
            primaryPhone: "",
            fatherPhone: "",
            fatherEmail: "",
            motherPhone: "",
            whatsAppNo: "",
            address: "",
            city: "",
            state: "",
            pincode: "",
            email: "",
            phone: "",
            password: ""
        },
        onSubmit: async ({ value }) => {
            const candidate = {
                firstName: value.firstName,
                lastName: value.lastName,
                DOB: value.DOB,
                gender: value.gender,
                category: value.category || null,
                academicYearId: Number(value.academicYearId),
                currentClassId: Number(value.currentClassId),
                currentSectionId: value.currentSectionId ? Number(value.currentSectionId) : null,
                rollNo: value.rollNo !== "" ? Number(value.rollNo) : null,
                admissionNo: value.admissionNo !== "" ? Number(value.admissionNo) : null,
                email: value.email,
                phone: value.phone,
                password: value.password || undefined,
                fatherName: value.fatherName,
                motherName: value.motherName,
                primaryPhone: value.primaryPhone,
                address: value.address,
                fatherPhone: value.fatherPhone || null,
                fatherEmail: value.fatherEmail || null,
                motherPhone: value.motherPhone || null,
                whatsAppNo: value.whatsAppNo || null,
                city: value.city || null,
                state: value.state || null,
                pincode: value.pincode || null
            };

            const parsed = studentFormSchema.safeParse(candidate);
            if (!parsed.success) {
                toast.error(parsed.error.issues[0]?.message || "Please complete all required fields.");
                return;
            }

            await onSubmit({
                ...parsed.data,
                instituteId,
                password: parsed.data.password || undefined
            });
        }
    });

    const handleNext = () => {
        const vals = form.state.values;
        if (step === 0) {
            if (!vals.firstName.trim() || !vals.lastName.trim() || !vals.DOB || !vals.academicYearId || !vals.currentClassId) {
                toast.error("Please fill required personal and academic fields.");
                return;
            }
        } else if (step === 1) {
            if (!vals.fatherName.trim() || !vals.motherName.trim() || vals.primaryPhone.trim().length < 7 || vals.address.trim().length < 3) {
                toast.error("Please fill required parent/guardian fields.");
                return;
            }
        }
        setStep((s) => Math.min(s + 1, STEPS.length - 1));
    };

    return (
        <div className="bg-white border border-light-border rounded-xl p-6 shadow-xs max-w-3xl mx-auto space-y-8">
            <StepIndicator steps={STEPS} current={step} />

            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    form.handleSubmit();
                }}
                className="space-y-6"
            >
                {step === 0 && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <form.Field name="firstName">
                                {(field) => <FormInput field={field} label="First Name" placeholder="e.g. Aarav" required />}
                            </form.Field>
                            <form.Field name="lastName">
                                {(field) => <FormInput field={field} label="Last Name" placeholder="e.g. Sharma" required />}
                            </form.Field>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <form.Field name="DOB">
                                {(field) => <FormInput field={field} label="Date of Birth" type="date" required />}
                            </form.Field>
                            <form.Field name="gender">
                                {(field) => (
                                    <div className="flex flex-col w-full gap-1">
                                        <label className="text-sm">Gender <RequiredBadge /></label>
                                        <select
                                            value={field.state.value}
                                            onChange={(e) => field.handleChange(e.target.value as StudentGender)}
                                            className="border border-input-border text-sm p-2 outline-none rounded-md bg-white focus:ring-2 focus:ring-neutral-400/50"
                                        >
                                            <option value="MALE">Male</option>
                                            <option value="FEMALE">Female</option>
                                            <option value="OTHER">Other</option>
                                        </select>
                                    </div>
                                )}
                            </form.Field>
                            <form.Field name="category">
                                {(field) => (
                                    <div className="flex flex-col w-full gap-1">
                                        <label className="text-sm">Category</label>
                                        <select
                                            value={field.state.value}
                                            onChange={(e) => field.handleChange(e.target.value as StudentCategory)}
                                            className="border border-input-border text-sm p-2 outline-none rounded-md bg-white focus:ring-2 focus:ring-neutral-400/50"
                                        >
                                            <option value="GENERAL">General</option>
                                            <option value="OBC">OBC</option>
                                            <option value="SC/ST">SC / ST</option>
                                        </select>
                                    </div>
                                )}
                            </form.Field>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <form.Field name="academicYearId">
                                {(field) => (
                                    <div className="flex flex-col w-full gap-1">
                                        <label className="text-sm">Academic Year <RequiredBadge /></label>
                                        <select
                                            value={field.state.value}
                                            onChange={(e) => {
                                                field.handleChange(e.target.value);
                                                form.setFieldValue("currentClassId", "");
                                                form.setFieldValue("currentSectionId", "");
                                            }}
                                            className="border border-input-border text-sm p-2 outline-none rounded-md bg-white focus:ring-2 focus:ring-neutral-400/50"
                                        >
                                            <option value="">Select Year</option>
                                            {academicYears.map((y) => (
                                                <option key={y.id} value={String(y.id)}>
                                                    {y.name}{y.isActive ? " (Active)" : ""}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                            </form.Field>

                            <form.Subscribe selector={(s) => s.values.academicYearId}>
                                {(yearId) => {
                                    const filtered = yearId
                                        ? classes.filter((c) => c.academicYearId === Number(yearId))
                                        : classes;
                                    return (
                                        <form.Field name="currentClassId">
                                            {(field) => (
                                                <div className="flex flex-col w-full gap-1">
                                                    <label className="text-sm">Class <RequiredBadge /></label>
                                                    <select
                                                        value={field.state.value}
                                                        onChange={(e) => {
                                                            field.handleChange(e.target.value);
                                                            form.setFieldValue("currentSectionId", "");
                                                        }}
                                                        className="border border-input-border text-sm p-2 outline-none rounded-md bg-white focus:ring-2 focus:ring-neutral-400/50"
                                                    >
                                                        <option value="">Select Class</option>
                                                        {filtered.map((cls) => (
                                                            <option key={cls.id} value={String(cls.id)}>
                                                                Class {cls.className}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            )}
                                        </form.Field>
                                    );
                                }}
                            </form.Subscribe>

                            <form.Subscribe selector={(s) => s.values.currentClassId}>
                                {(classId) => {
                                    const secs = classes.find((c) => c.id === Number(classId))?.sections || [];
                                    return (
                                        <form.Field name="currentSectionId">
                                            {(field) => (
                                                <div className="flex flex-col w-full gap-1">
                                                    <label className="text-sm">Section</label>
                                                    <select
                                                        value={field.state.value}
                                                        onChange={(e) => field.handleChange(e.target.value)}
                                                        className="border border-input-border text-sm p-2 outline-none rounded-md bg-white focus:ring-2 focus:ring-neutral-400/50"
                                                    >
                                                        <option value="">Optional / Auto</option>
                                                        {secs.map((sec) => (
                                                            <option key={sec.id} value={String(sec.id)}>
                                                                Section {sec.name}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            )}
                                        </form.Field>
                                    );
                                }}
                            </form.Subscribe>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <form.Field name="rollNo">
                                {(field) => <FormInput field={field} label="Roll Number" type="number" placeholder="Optional" required={false} />}
                            </form.Field>
                            <form.Field name="admissionNo">
                                {(field) => <FormInput field={field} label="Admission Number" type="number" placeholder="Optional" required={false} />}
                            </form.Field>
                        </div>
                    </div>
                )}

                {step === 1 && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <form.Field name="fatherName">
                                {(field) => <FormInput field={field} label="Father Name" placeholder="Full name" required />}
                            </form.Field>
                            <form.Field name="motherName">
                                {(field) => <FormInput field={field} label="Mother Name" placeholder="Full name" required />}
                            </form.Field>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <form.Field name="primaryPhone">
                                {(field) => <FormInput field={field} label="Primary Contact Phone" placeholder="9876543210" required />}
                            </form.Field>
                            <form.Field name="fatherEmail">
                                {(field) => <FormInput field={field} label="Parent Email (Welcome Mail)" type="email" placeholder="Optional" required={false} />}
                            </form.Field>
                            <form.Field name="whatsAppNo">
                                {(field) => <FormInput field={field} label="WhatsApp No" placeholder="Optional" required={false} />}
                            </form.Field>
                        </div>
                        <form.Field name="address">
                            {(field) => <FormInput field={field} label="Residential Address" placeholder="Street, area, landmark" required />}
                        </form.Field>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <form.Field name="city">
                                {(field) => <FormInput field={field} label="City" placeholder="Pune" required={false} />}
                            </form.Field>
                            <form.Field name="state">
                                {(field) => <FormInput field={field} label="State" placeholder="Maharashtra" required={false} />}
                            </form.Field>
                            <form.Field name="pincode">
                                {(field) => <FormInput field={field} label="Pincode" placeholder="411001" required={false} />}
                            </form.Field>
                        </div>
                    </div>
                )}

                {step === 2 && (
                    <div className="space-y-4">
                        <div className="p-3 rounded-lg bg-neutral-50 border border-light-border text-xs text-black/65">
                            A student login account is created automatically. Leave password blank to auto-generate a temporary password and email it to the parent/student.
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <form.Field name="email">
                                {(field) => <FormInput field={field} label="Student Login Email" type="email" placeholder="student@school.com" required />}
                            </form.Field>
                            <form.Field name="phone">
                                {(field) => <FormInput field={field} label="Student Phone" placeholder="9876543210" required />}
                            </form.Field>
                        </div>
                        <form.Field name="password">
                            {(field) => (
                                <FormInput
                                    field={field}
                                    label="Initial Password (Optional)"
                                    type="password"
                                    placeholder="Leave blank to auto-generate"
                                    required={false}
                                />
                            )}
                        </form.Field>
                    </div>
                )}

                {/* Navigation Footer */}
                <div className="flex items-center justify-between pt-4 border-t border-light-border">
                    <button
                        type="button"
                        onClick={() => setStep((s) => Math.max(s - 1, 0))}
                        disabled={step === 0 || isPending}
                        className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold text-black/75 hover:bg-neutral-50 disabled:opacity-40 cursor-pointer inline-flex items-center gap-1.5"
                    >
                        <ArrowLeft size={14} /> Previous
                    </button>

                    {step < STEPS.length - 1 ? (
                        <button
                            type="button"
                            onClick={handleNext}
                            className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 cursor-pointer inline-flex items-center gap-1.5"
                        >
                            Next <ArrowRight size={14} />
                        </button>
                    ) : (
                        <button
                            type="submit"
                            disabled={isPending}
                            className="h-9 px-5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                        >
                            <CheckCircle2 size={14} />
                            {isPending ? "Enrolling..." : "Enroll Student"}
                        </button>
                    )}
                </div>
            </form>
        </div>
    );
}
