"use client";

import { useState, useEffect } from "react";
import { X, UserPen } from "lucide-react";
import { editStudentSchema } from "../lib/students.utils";
import type { StudentCategory, StudentGender, StudentListItem, UpdateStudentPayload } from "../types/students.types";
import toast from "react-hot-toast";
import { Select } from "@/shared_components/Commons/Select";

interface EditStudentDrawerProps {
    student: StudentListItem | null;
    isOpen: boolean;
    isPending?: boolean;
    instituteId?: number;
    onClose: () => void;
    onSave: (studentId: number, payload: UpdateStudentPayload) => Promise<any>;
}

export default function EditStudentDrawer({
    student,
    isOpen,
    isPending = false,
    instituteId,
    onClose,
    onSave
}: EditStudentDrawerProps) {
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [DOB, setDOB] = useState("");
    const [gender, setGender] = useState<StudentGender>("MALE");
    const [category, setCategory] = useState<StudentCategory | "">("");
    const [rollNumber, setRollNumber] = useState<string>("");
    const [phone, setPhone] = useState("");
    const [fatherName, setFatherName] = useState("");
    const [motherName, setMotherName] = useState("");
    const [primaryPhone, setPrimaryPhone] = useState("");
    const [address, setAddress] = useState("");
    const [city, setCity] = useState("");
    const [state, setState] = useState("");
    const [pincode, setPincode] = useState("");
    const [animateIn, setAnimateIn] = useState(false);

    useEffect(() => {
        if (student && isOpen) {
            setFirstName(student.firstName || "");
            setLastName(student.lastName || "");
            setDOB(student.DOB ? String(student.DOB).slice(0, 10) : "");
            setGender(student.gender || "MALE");
            setCategory(student.category || "");
            setRollNumber(student.rollNo !== null && student.rollNo !== undefined ? String(student.rollNo) : "");
            setPhone(student.phone || "");
            setFatherName(student.fatherName || "");
            setMotherName(student.motherName || "");
            setPrimaryPhone(student.primaryPhone || "");
            setAddress("");
            setCity("");
            setState("");
            setPincode("");
            const t = setTimeout(() => setAnimateIn(true), 40);
            return () => clearTimeout(t);
        } else {
            setAnimateIn(false);
        }
    }, [student, isOpen]);

    if (!student || !isOpen) return null;

    const handleClose = () => {
        if (isPending) return;
        setAnimateIn(false);
        setTimeout(onClose, 250);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isPending) return;

        const candidate = {
            firstName,
            lastName,
            DOB,
            gender,
            category: category || null,
            rollNumber: rollNumber.trim() === "" ? null : Number(rollNumber),
            phone,
            fatherName: fatherName || "Guardian",
            motherName: motherName || "Guardian",
            primaryPhone: primaryPhone || phone,
            address: address.trim() || "Unchanged"
        };

        const parsed = editStudentSchema.safeParse(candidate);
        if (!parsed.success) {
            toast.error(parsed.error.issues[0]?.message || "Please check all fields.");
            return;
        }

        const payload: UpdateStudentPayload = {
            instituteId,
            firstName: parsed.data.firstName,
            lastName: parsed.data.lastName,
            DOB: parsed.data.DOB,
            gender: parsed.data.gender,
            category: parsed.data.category ?? null,
            rollNumber: rollNumber.trim() === "" ? null : Number(rollNumber),
            phone: parsed.data.phone
        };

        if (fatherName.trim()) payload.fatherName = fatherName.trim();
        if (motherName.trim()) payload.motherName = motherName.trim();
        if (primaryPhone.trim()) payload.primaryPhone = primaryPhone.trim();
        if (address.trim()) payload.address = address.trim();
        if (city.trim()) payload.city = city.trim();
        if (state.trim()) payload.state = state.trim();
        if (pincode.trim()) payload.pincode = pincode.trim();

        try {
            await onSave(student.id, payload);
            handleClose();
        } catch {
            // Leave drawer open on error
        }
    };

    return (
        <div className="fixed inset-0 z-50 overflow-hidden">
            <div
                className={`absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity duration-300 ${
                    animateIn ? "opacity-100" : "opacity-0"
                }`}
                onClick={handleClose}
            />
            <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
                <div
                    className={`w-screen max-w-md bg-white border-l border-light-border shadow-2xl flex flex-col justify-between transform transition-transform duration-300 ${
                        animateIn ? "translate-x-0" : "translate-x-full"
                    }`}
                >
                    <div className="p-6 border-b border-light-border flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center border border-light-border">
                                <UserPen size={15} />
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-black">Edit Student Details</h3>
                                <p className="text-[11px] text-black/45">
                                    {student.firstName} {student.lastName}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isPending}
                            className="h-8 w-8 rounded-lg border border-light-border bg-white flex items-center justify-center text-black/50 hover:text-black cursor-pointer"
                        >
                            <X size={14} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 slim-scrollbar">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-black/70 uppercase tracking-wider">First Name</label>
                                <input value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full border border-input-border text-xs p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-black/10" required />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-black/70 uppercase tracking-wider">Last Name</label>
                                <input value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full border border-input-border text-xs p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-black/10" required />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-black/70 uppercase tracking-wider">Date of Birth</label>
                                <input type="date" value={DOB} onChange={(e) => setDOB(e.target.value)} className="w-full border border-input-border text-xs p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-black/10 tabular-nums" required />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-black/70 uppercase tracking-wider">Roll Number</label>
                                <input type="number" min={0} max={9999} value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} placeholder="Clear to unassign" className="w-full border border-input-border text-xs p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-black/10 tabular-nums" />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-black/70 uppercase tracking-wider">Gender</label>
                                <Select
                                    size="sm"
                                    value={gender}
                                    onChange={(val) => setGender(val as StudentGender)}
                                    className="w-full"
                                    options={[
                                        { value: "MALE", label: "Male" },
                                        { value: "FEMALE", label: "Female" },
                                        { value: "OTHER", label: "Other" }
                                    ]}
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-black/70 uppercase tracking-wider">Category</label>
                                <Select
                                    size="sm"
                                    value={category}
                                    onChange={(val) => setCategory(val as StudentCategory | "")}
                                    className="w-full"
                                    options={[
                                        { value: "", label: "Not specified" },
                                        { value: "GENERAL", label: "General" },
                                        { value: "OBC", label: "OBC" },
                                        { value: "SC/ST", label: "SC / ST" }
                                    ]}
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-black/70 uppercase tracking-wider">Student Phone</label>
                            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full border border-input-border text-xs p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-black/10 tabular-nums" required />
                        </div>

                        <div className="border-t border-light-border pt-4 space-y-3">
                            <span className="text-[10px] font-bold text-black/45 uppercase tracking-widest block">
                                Parent / Contact Updates (Optional)
                            </span>
                            <div className="grid grid-cols-2 gap-3">
                                <input value={fatherName} onChange={(e) => setFatherName(e.target.value)} placeholder="Father Name" className="w-full border border-input-border text-xs p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-black/10" />
                                <input value={motherName} onChange={(e) => setMotherName(e.target.value)} placeholder="Mother Name" className="w-full border border-input-border text-xs p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-black/10" />
                            </div>
                            <input value={primaryPhone} onChange={(e) => setPrimaryPhone(e.target.value)} placeholder="Primary Parent Phone" className="w-full border border-input-border text-xs p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-black/10 tabular-nums" />
                            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="New address (leave blank to keep existing)" className="w-full border border-input-border text-xs p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-black/10" />
                            <div className="grid grid-cols-3 gap-2">
                                <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="w-full border border-input-border text-xs p-2 rounded-lg outline-none focus:ring-2 focus:ring-black/10" />
                                <input value={state} onChange={(e) => setState(e.target.value)} placeholder="State" className="w-full border border-input-border text-xs p-2 rounded-lg outline-none focus:ring-2 focus:ring-black/10" />
                                <input value={pincode} onChange={(e) => setPincode(e.target.value)} placeholder="Pincode" className="w-full border border-input-border text-xs p-2 rounded-lg outline-none focus:ring-2 focus:ring-black/10 tabular-nums" />
                            </div>
                        </div>
                    </form>

                    <div className="p-6 border-t border-light-border bg-gray-50/50 flex gap-3">
                        <button type="button" onClick={handleClose} disabled={isPending} className="w-1/2 py-2.5 rounded-lg border border-light-border bg-white text-xs font-semibold cursor-pointer">
                            Cancel
                        </button>
                        <button type="submit" onClick={handleSubmit} disabled={isPending} className="w-1/2 py-2.5 rounded-lg bg-black text-white text-xs font-semibold cursor-pointer disabled:opacity-50">
                            {isPending ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
