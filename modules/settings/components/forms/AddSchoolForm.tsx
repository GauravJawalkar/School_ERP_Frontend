"use client"
import { useState } from "react"
import Link from "next/link"
import { Loader2, ArrowLeft, ArrowRight, CheckIcon, Upload, Trash2, Copy, Eye, EyeOff, KeyRound, CheckCircle2 } from "lucide-react"
import { schoolSchema, SchoolSchemaFormValues, MEDIUM_OPTIONS } from "@/validations/school.validation"
import { useForm } from "@tanstack/react-form"
import FormInput from "@/shared_components/Forms/FormInput"
import TagChipInput from "@/shared_components/Forms/TagChipInput"
import StepIndicator from "@/shared_components/Forms/StepIndicator"
import { RequiredBadge } from "@/shared_components/Commons/RequiredBadge"
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient"
import { BASE_URL } from "@/constants/constants"
import { useMutation, useQuery } from "@tanstack/react-query"
import toast from "react-hot-toast"
import { Select } from "@/shared_components/Commons/Select";

export interface AddSchoolFormProps {
    initialData?: any;
    schoolId?: number;
    isEditMode?: boolean;
    onSuccess?: () => void;
    mode?: 'create' | 'edit';
    schoolSlug?: string;
    defaultData?: any;
}

const EDIT_STEPS = [
    { label: 'Basic info' },
    { label: 'Contact & location' },
    { label: 'Hours & pincode' },
    { label: 'Additional info' },
]

const CREATE_STEPS = [
    ...EDIT_STEPS,
    { label: 'Plan & Admin' },
]

function generateTempPassword(): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"
    let body = ""
    const buf = new Uint8Array(10)
    crypto.getRandomValues(buf)
    for (let i = 0; i < buf.length; i++) body += chars[buf[i]! % chars.length]
    return `School@${body}1`
}

interface OnboardSuccessInfo {
    schoolName: string
    schoolSlug: string
    adminEmail: string
    adminPassword: string
    emailSent: boolean
}

const AddSchoolForm = ({ mode = 'edit', schoolSlug, defaultData, initialData, isEditMode, onSuccess }: AddSchoolFormProps) => {
    const [step, setStep] = useState(0)
    const effectiveData = initialData || defaultData;
    const effectiveMode = isEditMode !== undefined ? (isEditMode ? 'edit' : 'create') : mode;
    const steps = effectiveMode === 'create' ? CREATE_STEPS : EDIT_STEPS

    const [planId, setPlanId] = useState("")
    const [billingPeriod, setBillingPeriod] = useState("MONTHLY")
    const [showAdminPassword, setShowAdminPassword] = useState(false)
    const [onboardSuccess, setOnboardSuccess] = useState<OnboardSuccessInfo | null>(null)
    const [adminData, setAdminData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        gender: "OTHER",
        password: "",
        sendWelcomeEmail: true
    })

    const { data: plans = [] } = useQuery<Array<{ id: number; name: string }>>({
        queryKey: ["onboardingPlans"],
        queryFn: async () => (await ApiClient.get(`${BASE_URL}/saas/plans`)).data?.data || [],
        enabled: effectiveMode === 'create',
        staleTime: 60_000,
        refetchOnWindowFocus: false
    })

    const form = useForm({
        defaultValues: {
            schoolName: effectiveData?.schoolName || '',
            primaryEmail: effectiveData?.primaryEmail || '',
            affiliationNumber: effectiveData?.affiliationNumber || '',
            instituteLogo: undefined as unknown as File,
            medium: effectiveData?.medium || '',
            establishedYear: effectiveData?.establishedYear || '',
            main_phone: effectiveData?.main_phone || '',
            website: effectiveData?.website || '',
            city: effectiveData?.city || '',
            state: effectiveData?.state || '',
            address: effectiveData?.address || '',
            landmark: effectiveData?.landmark || '',
            office_hours_Mon_Fri: effectiveData?.office_hours_Mon_Fri || '',
            office_hours_Sat: effectiveData?.office_hours_Sat || '',
            pincode: effectiveData?.pincode || '',
            founderName: effectiveData?.founderName || '',
            missionStatement: effectiveData?.missionStatement || '',
            visionStatement: effectiveData?.visionStatement || '',
            coreValues: effectiveData?.coreValues || [] as string[],
            tags: effectiveData?.tags || [] as string[],
            boardsAffiliated: effectiveData?.boardsAffiliated || [] as string[],
            notableAlumni: effectiveData?.notableAlumni || [] as string[],
        } satisfies SchoolSchemaFormValues,
        onSubmit: async ({ value }) => {
            await addNewSchoolMutation.mutateAsync(value)
        }
    })

    // Checks if add or edit school details
    const submitSchool = async (data: SchoolSchemaFormValues) => {
        const formData = new FormData()
        formData.append('schoolName', data.schoolName)
        formData.append('primaryEmail', data.primaryEmail)
        formData.append('affiliationNumber', data.affiliationNumber)
        formData.append('main_phone', data.main_phone)
        formData.append('website', data.website)
        formData.append('city', data.city)
        formData.append('state', data.state)
        formData.append('address', data.address)
        formData.append('landmark', data.landmark ?? '')
        formData.append('office_hours_Mon_Fri', data.office_hours_Mon_Fri)
        formData.append('office_hours_Sat', data.office_hours_Sat)
        formData.append('pincode', data.pincode)

        // only upload logo if a new file was selected
        if (data.instituteLogo instanceof File) formData.append('instituteLogo', data.instituteLogo)

        if (data.medium) formData.append('medium', data.medium)
        if (data.establishedYear) formData.append('establishedYear', data.establishedYear)
        if (data.founderName) formData.append('founderName', data.founderName)
        if (data.missionStatement) formData.append('missionStatement', data.missionStatement)
        if (data.visionStatement) formData.append('visionStatement', data.visionStatement)

        data.coreValues?.forEach(v => formData.append('coreValues[]', v))
        data.tags?.forEach(v => formData.append('tags[]', v))
        data.boardsAffiliated?.forEach(v => formData.append('boardsAffiliated[]', v))
        data.notableAlumni?.forEach(v => formData.append('notableAlumni[]', v))

        if (effectiveMode === 'create') {
            if (!adminData.firstName.trim() || !adminData.lastName.trim() || !adminData.email.trim() || !adminData.phone.trim() || adminData.password.length < 6) {
                throw new Error("Please complete all required School Administrator fields (password min 6 chars)")
            }
            if (planId) formData.append('planId', planId)
            formData.append('billingPeriod', billingPeriod)
            formData.append('adminFirstName', adminData.firstName.trim())
            formData.append('adminLastName', adminData.lastName.trim())
            formData.append('adminEmail', adminData.email.trim().toLowerCase())
            formData.append('adminPhone', adminData.phone.trim())
            formData.append('adminGender', adminData.gender)
            formData.append('adminPassword', adminData.password)
            formData.append('sendWelcomeEmail', String(adminData.sendWelcomeEmail))
        }

        const res = effectiveMode === 'edit'
            ? await ApiClient.patch(`${BASE_URL}/institute/update/${schoolSlug || ''}`, formData)
            : await ApiClient.post(`${BASE_URL}/institute/onboard`, formData)

        return res.data?.data
    }

    const addNewSchoolMutation = useMutation({
        mutationFn: submitSchool,
        onSuccess: (resData) => {
            if (effectiveMode === 'edit') {
                toast.success("School details updated!")
            } else {
                toast.success("School and administrator onboarded!")
                setOnboardSuccess({
                    schoolName: resData?.institute?.schoolName || form.getFieldValue('schoolName'),
                    schoolSlug: resData?.institute?.slug || "",
                    adminEmail: resData?.admin?.email || adminData.email,
                    adminPassword: adminData.password,
                    emailSent: Boolean(resData?.emailSent)
                })
                form.reset()
                setStep(0)
            }
            if (onSuccess) onSuccess();
        },
        onError: (err: any) => toast.error(extractApiErrorMessage(err, err?.message || "Something went wrong."))
    })

    const inputClass = "border border-input-border text-xs h-9 px-3 outline-none rounded-lg font-normal focus:shadow focus:ring-2 focus:ring-neutral-400/30 focus:border-black/60 placeholder:text-black/40 w-full"

    if (onboardSuccess && effectiveMode === 'create') {
        const credsText = `School: ${onboardSuccess.schoolName}\nLogin Email: ${onboardSuccess.adminEmail}\nTemporary Password: ${onboardSuccess.adminPassword}`
        return (
            <section className="p-8 rounded-xl border border-light-border bg-white max-w-2xl mx-auto space-y-6">
                <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                        <CheckCircle2 size={20} />
                    </div>
                    <div>
                        <h2 className="text-base font-semibold text-black">School Onboarded Successfully</h2>
                        <p className="text-xs text-black/55 mt-0.5">
                            {onboardSuccess.schoolName}, its subscription, and primary administrator were created atomically.
                        </p>
                    </div>
                </div>

                <div className="p-4 rounded-lg border border-light-border bg-neutral-50 space-y-2 text-xs">
                    <div className="flex justify-between gap-4">
                        <span className="text-black/55">Admin Email</span>
                        <span className="font-semibold text-black">{onboardSuccess.adminEmail}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                        <span className="text-black/55">Temporary Password</span>
                        <span className="font-semibold text-black tabular-nums">{onboardSuccess.adminPassword}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                        <span className="text-black/55">Welcome Email</span>
                        <span className={onboardSuccess.emailSent ? "text-emerald-700 font-medium" : "text-amber-700 font-medium"}>
                            {onboardSuccess.emailSent ? "Sent automatically" : "Not sent (copy & share manually)"}
                        </span>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={async () => {
                            await navigator.clipboard.writeText(credsText)
                            toast.success("Login credentials copied")
                        }}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-neutral-800"
                    >
                        <Copy size={13} /> Copy Credentials
                    </button>
                    {onboardSuccess.schoolSlug && (
                        <Link
                            href={`/schools/${onboardSuccess.schoolSlug}`}
                            className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold inline-flex items-center hover:bg-neutral-50"
                        >
                            Open School Profile
                        </Link>
                    )}
                    <button
                        type="button"
                        onClick={() => {
                            setOnboardSuccess(null)
                            setPlanId("")
                            setAdminData({ firstName: "", lastName: "", email: "", phone: "", gender: "OTHER", password: "", sendWelcomeEmail: true })
                        }}
                        className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                    >
                        Onboard Another School
                    </button>
                </div>
            </section>
        )
    }

    return (
        <section className="p-6 rounded-md shadow-xs border border-light-border">
            <div className="mb-8">
                <h2 className="text-base font-medium">
                    {effectiveMode === 'edit' ? 'Edit School Details' : 'Add New School'}
                </h2>
                <p className="text-sm text-black/50">
                    {effectiveMode === 'edit'
                        ? 'Update the school information below.'
                        : 'Register a school, assign a plan/trial, and create its primary administrator in one step.'}
                </p>
            </div>

            {/* Step Indicator */}
            <div className="mb-12">
                <StepIndicator steps={steps} current={step} />
            </div>

            <form onSubmit={(e) => { e.preventDefault(); e.stopPropagation() }}>

                {/* ── STEP 1: Basic Info ── */}
                {step === 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <form.Field
                            name="schoolName"
                            validators={{ onChange: schoolSchema.shape.schoolName, onBlur: schoolSchema.shape.schoolName }}
                            children={(field) => (
                                <FormInput label="School Name" field={field} type="text" placeholder="eg. Delhi Public School" required />
                            )}
                        />

                        <form.Field
                            name="primaryEmail"
                            validators={{ onChange: schoolSchema.shape.primaryEmail, onBlur: schoolSchema.shape.primaryEmail }}
                            children={(field) => (
                                <FormInput label="Primary Email" field={field} type="text" placeholder="school@email.com" required />
                            )}
                        />

                        <form.Field
                            name="affiliationNumber"
                            validators={{ onChange: schoolSchema.shape.affiliationNumber, onBlur: schoolSchema.shape.affiliationNumber }}
                            children={(field) => (
                                <FormInput label="Affiliation Number" field={field} type="text" placeholder="eg. 1234567" required />
                            )}
                        />

                        {/* Logo */}
                        <form.Field
                            name="instituteLogo"
                            validators={{
                                onChange: effectiveMode === 'edit' ? undefined : schoolSchema.shape.instituteLogo,
                                onBlur: effectiveMode === 'edit' ? undefined : schoolSchema.shape.instituteLogo,
                            }}
                            children={(field) => {
                                const selectedFile = field.state.value as unknown as File;

                                // Dynamic local preview URL if a File is selected
                                const previewUrl = selectedFile instanceof File
                                    ? URL.createObjectURL(selectedFile)
                                    : (effectiveMode === 'edit' && effectiveData?.instituteLogo ? (effectiveData.instituteLogo as unknown as string) : "");

                                const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                        field.handleChange(file);
                                    }
                                };

                                const handleRemove = () => {
                                    field.handleChange(undefined as unknown as File);
                                };

                                return (
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-sm font-medium text-black">
                                            Institute Logo {effectiveMode === 'create' && <RequiredBadge />}
                                        </label>

                                        <div className="flex items-center gap-4 bg-gray-50/50 p-4 border border-light-border rounded-xl">
                                            {/* Preview Image / Placeholder Box */}
                                            <div className="relative w-16 h-16 rounded-xl border border-light-border bg-white flex items-center justify-center overflow-hidden shrink-0">
                                                {previewUrl ? (
                                                    <img
                                                        src={previewUrl}
                                                        alt="Logo preview"
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex flex-col items-center justify-center text-black/30">
                                                        <svg
                                                            className="w-6 h-6"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            viewBox="0 0 24 24"
                                                            xmlns="http://www.w3.org/2000/svg"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={2}
                                                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                                            />
                                                        </svg>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Action Triggers */}
                                            <div className="flex-1 flex flex-col gap-1.5">
                                                <div className="flex items-center gap-2">
                                                    <label className="cursor-pointer bg-black text-white hover:bg-black/85 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition flex items-center gap-1.5 select-none">
                                                        <Upload className="w-3.5 h-3.5" />
                                                        Upload Image
                                                        <input
                                                            type="file"
                                                            accept="image/png,image/jpeg,image/jpg"
                                                            onChange={handleFileChange}
                                                            onBlur={field.handleBlur}
                                                            className="hidden"
                                                        />
                                                    </label>

                                                    {previewUrl && (
                                                        <button
                                                            type="button"
                                                            onClick={handleRemove}
                                                            className="bg-white text-black/60 hover:text-black border border-light-border px-3 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                            Remove
                                                        </button>
                                                    )}
                                                </div>
                                                <span className="text-[11px] text-black/40 font-medium">
                                                    PNG, JPG or JPEG. Max size 2 MB.
                                                </span>
                                            </div>
                                        </div>

                                        {field.state.meta.isTouched && field.state.meta.errors.length > 0 && (
                                            <p className="text-xs text-red-500 font-medium">{field.state.meta.errors[0]?.message}</p>
                                        )}
                                    </div>
                                );
                            }}
                        />

                        {/* Medium */}
                        <form.Field
                            name="medium"
                            validators={{ onChange: ({ value }) => undefined }}
                            children={(field) => (
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm">
                                        Medium <span className="text-black/30 font-normal">(optional)</span>
                                    </label>
                                    <Select
                                        size="sm"
                                        value={(field.state.value as string) ?? ''}
                                        onChange={(val) => field.handleChange((val || undefined) as any)}
                                        options={[
                                            { value: "", label: "Select medium" },
                                            ...MEDIUM_OPTIONS.map((opt) => ({ value: opt, label: String(opt.charAt(0) + opt.slice(1).toLowerCase()) }))
                                        ]}
                                    />
                                </div>
                            )}
                        />

                        {/* Established Year */}
                        <form.Field
                            name="establishedYear"
                            validators={{
                                onChange: ({ value }) => {
                                    if (!value || value === '') return undefined
                                    if (!/^\d{4}$/.test(value)) return 'Enter a valid 4-digit year'
                                    return undefined
                                },
                                onBlur: ({ value }) => {
                                    if (!value || value === '') return undefined
                                    if (!/^\d{4}$/.test(value)) return 'Enter a valid 4-digit year'
                                    return undefined
                                },
                            }}
                            children={(field) => (
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm">
                                        Established Year <span className="text-black/30 font-normal">(optional)</span>
                                    </label>
                                    <input
                                        type="number"
                                        min={1800}
                                        max={new Date().getFullYear()}
                                        value={field.state.value ?? ''}
                                        onChange={(e) => field.handleChange(e.target.value)}
                                        onBlur={field.handleBlur}
                                        placeholder="eg. 1995"
                                        className={inputClass} />
                                    {field.state.meta.isTouched && field.state.meta.errors.length > 0 && (
                                        <p className="text-xs text-red-500">{field.state.meta.errors[0] as string}</p>
                                    )}
                                </div>
                            )}
                        />
                    </div>
                )}

                {/* ── STEP 2: Contact & Location ── */}
                {step === 1 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <form.Field
                            name="main_phone"
                            validators={{ onChange: schoolSchema.shape.main_phone, onBlur: schoolSchema.shape.main_phone }}
                            children={(field) => (
                                <FormInput label="Contact Number" field={field} type="tel" placeholder="9292929292" required />
                            )}
                        />

                        <form.Field
                            name="website"
                            validators={{ onChange: schoolSchema.shape.website, onBlur: schoolSchema.shape.website }}
                            children={(field) => (
                                <FormInput label="Website" field={field} type="url" placeholder="https://school.com" required />
                            )}
                        />

                        <form.Field
                            name="city"
                            validators={{ onChange: schoolSchema.shape.city, onBlur: schoolSchema.shape.city }}
                            children={(field) => (
                                <FormInput label="City" field={field} type="text" placeholder="Enter city" required />
                            )}
                        />

                        <form.Field
                            name="state"
                            validators={{ onChange: schoolSchema.shape.state, onBlur: schoolSchema.shape.state }}
                            children={(field) => (
                                <FormInput label="State" field={field} type="text" placeholder="Enter state" required />
                            )}
                        />

                        <form.Field
                            name="address"
                            validators={{ onChange: schoolSchema.shape.address, onBlur: schoolSchema.shape.address }}
                            children={(field) => (
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm">Address <RequiredBadge /></label>
                                    <textarea
                                        rows={2}
                                        value={field.state.value}
                                        onChange={(e) => field.handleChange(e.target.value)}
                                        onBlur={field.handleBlur}
                                        placeholder="eg. Opposite to HP Petroleum, Near Bus Stand"
                                        className={inputClass + " slim-scrollbar"} />
                                    {field.state.meta.isTouched && field.state.meta.errors.length > 0 && (
                                        <p className="text-xs text-red-500">{field.state.meta.errors[0]?.message}</p>
                                    )}
                                </div>
                            )}
                        />

                        <form.Field
                            name="landmark"
                            children={(field) => (
                                <FormInput label="Landmark" field={field} type="text" placeholder="eg. Loni Kalbhor HP Apartments" required={false} />
                            )}
                        />
                    </div>
                )}

                {/* ── STEP 3: Hours & Pincode ── */}
                {step === 2 && (
                    <div className="flex flex-col gap-5">
                        {(['office_hours_Mon_Fri', 'office_hours_Sat'] as const).map((name) => (
                            <form.Field
                                key={name}
                                name={name}
                                validators={{ onChange: schoolSchema.shape[name], onBlur: schoolSchema.shape[name] }}
                                children={(field) => {
                                    const [from = '', to = ''] = field.state.value?.split(' - ') ?? []
                                    return (
                                        <div className="flex flex-col gap-1">
                                            <label className="text-sm">
                                                {name === 'office_hours_Mon_Fri' ? 'Monday – Friday' : 'Saturday'} <RequiredBadge />
                                            </label>
                                            <div className="flex items-center gap-2">
                                                <input type="time" value={from} onChange={(e) => field.handleChange(`${e.target.value} - ${to}`)} onBlur={field.handleBlur} className={inputClass} />
                                                <span className="text-sm text-black/40 shrink-0">to</span>
                                                <input type="time" value={to} onChange={(e) => field.handleChange(`${from} - ${e.target.value}`)} onBlur={field.handleBlur} className={inputClass} />
                                            </div>
                                            {field.state.meta.isTouched && field.state.meta.errors.length > 0 && (
                                                <p className="text-xs text-red-500">{field.state.meta.errors[0]?.message}</p>
                                            )}
                                        </div>
                                    )
                                }}
                            />
                        ))}

                        <div className="grid grid-cols-2 gap-5">
                            <div className="flex flex-col gap-1">
                                <label className="text-sm">Sunday</label>
                                <input type="text" value="Off" readOnly className={inputClass + " cursor-not-allowed text-black/40"} />
                            </div>
                            <form.Field
                                name="pincode"
                                validators={{ onChange: schoolSchema.shape.pincode, onBlur: schoolSchema.shape.pincode }}
                                children={(field) => (
                                    <FormInput label="Pincode" field={field} type="text" placeholder="eg. 412201" required />
                                )}
                            />
                        </div>
                    </div>
                )}

                {/* ── STEP 4: Additional Info ── */}
                {step === 3 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <form.Field
                            name="founderName"
                            children={(field) => (
                                <FormInput label="Founder Name" field={field} type="text" placeholder="eg. Dr. Rajesh Sharma" required={false} />
                            )}
                        />

                        <div className="flex flex-col gap-1">
                            <label className="text-sm">Boards Affiliated</label>
                            <form.Field
                                name="boardsAffiliated"
                                children={(field) => (
                                    <TagChipInput
                                        value={field.state.value ?? []}
                                        onChange={field.handleChange}
                                        onBlur={field.handleBlur}
                                        placeholder="Type & press Enter…"
                                        hint="eg. CBSE · ICSE · SSC"
                                    />
                                )}
                            />
                        </div>

                        <div className="md:col-span-2 flex flex-col gap-1">
                            <label className="text-sm">Mission Statement</label>
                            <form.Field
                                name="missionStatement"
                                children={(field) => (
                                    <textarea
                                        rows={3}
                                        value={field.state.value}
                                        onChange={(e) => field.handleChange(e.target.value)}
                                        onBlur={field.handleBlur}
                                        placeholder="eg. To nurture young minds with quality education..."
                                        className={inputClass + " slim-scrollbar"}
                                    />
                                )}
                            />
                        </div>

                        <div className="md:col-span-2 flex flex-col gap-1">
                            <label className="text-sm">Vision Statement</label>
                            <form.Field
                                name="visionStatement"
                                children={(field) => (
                                    <textarea
                                        rows={3}
                                        value={field.state.value}
                                        onChange={(e) => field.handleChange(e.target.value)}
                                        onBlur={field.handleBlur}
                                        placeholder="eg. To be a centre of excellence that prepares students for a global future..."
                                        className={inputClass + " slim-scrollbar"}
                                    />
                                )}
                            />
                        </div>

                        <div className="flex flex-col gap-1">
                            <label className="text-sm">Core Values</label>
                            <form.Field
                                name="coreValues"
                                children={(field) => (
                                    <TagChipInput
                                        value={field.state.value ?? []}
                                        onChange={field.handleChange}
                                        onBlur={field.handleBlur}
                                        placeholder="Type & press Enter…"
                                        hint="eg. Integrity · Excellence · Discipline"
                                    />
                                )}
                            />
                        </div>

                        <div className="flex flex-col gap-1">
                            <label className="text-sm">Tags</label>
                            <form.Field
                                name="tags"
                                children={(field) => (
                                    <TagChipInput
                                        value={field.state.value ?? []}
                                        onChange={field.handleChange}
                                        onBlur={field.handleBlur}
                                        placeholder="Type & press Enter…"
                                        hint="eg. Co-ed · Sports · Arts · STEM"
                                    />
                                )}
                            />
                        </div>

                        <div className="md:col-span-2 flex flex-col gap-1">
                            <label className="text-sm">Notable Alumni</label>
                            <form.Field
                                name="notableAlumni"
                                children={(field) => (
                                    <TagChipInput
                                        value={field.state.value ?? []}
                                        onChange={field.handleChange}
                                        onBlur={field.handleBlur}
                                        placeholder="Type & press Enter…"
                                        hint="Press Enter after each name"
                                    />
                                )}
                            />
                        </div>
                    </div>
                )}

                {/* ── STEP 5: Subscription Plan & Primary School Admin (Create mode only) ── */}
                {effectiveMode === 'create' && step === 4 && (
                    <div className="space-y-6">
                        <div className="p-4 rounded-xl border border-light-border bg-neutral-50/60 space-y-4">
                            <div>
                                <h3 className="text-xs font-semibold uppercase tracking-wider text-black/60">
                                    Subscription Plan (Optional)
                                </h3>
                                <p className="text-[11px] text-black/50 mt-0.5">
                                    Leave blank to automatically assign a 14-day Basic trial.
                                </p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-medium text-black/80 block mb-1">
                                        Plan
                                    </label>
                                    <Select
                                        size="sm"
                                        value={planId}
                                        onChange={setPlanId}
                                        className="w-full"
                                        placeholder="14-day Basic Trial"
                                        options={[
                                            { value: "", label: "14-day Basic Trial (Default)" },
                                            ...plans.map((p) => ({ value: p.id, label: p.name }))
                                        ]}
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-medium text-black/80 block mb-1">
                                        Billing Period
                                    </label>
                                    <Select
                                        size="sm"
                                        value={billingPeriod}
                                        onChange={setBillingPeriod}
                                        disabled={!planId}
                                        className="w-full"
                                        options={[
                                            { value: "MONTHLY", label: "Monthly" },
                                            { value: "HALF_YEARLY", label: "Half-Yearly" },
                                            { value: "ANNUALLY", label: "Annually" }
                                        ]}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <h3 className="text-xs font-semibold uppercase tracking-wider text-black/60">
                                    Primary School Administrator
                                </h3>
                                <p className="text-[11px] text-black/50 mt-0.5">
                                    Created in the same transaction as the school so credentials are ready immediately.
                                </p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-medium text-black/80 block mb-1">
                                        First Name <RequiredBadge />
                                    </label>
                                    <input
                                        type="text"
                                        value={adminData.firstName}
                                        onChange={(e) => setAdminData({ ...adminData, firstName: e.target.value })}
                                        placeholder="e.g. Priya"
                                        className={inputClass}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-medium text-black/80 block mb-1">
                                        Last Name <RequiredBadge />
                                    </label>
                                    <input
                                        type="text"
                                        value={adminData.lastName}
                                        onChange={(e) => setAdminData({ ...adminData, lastName: e.target.value })}
                                        placeholder="e.g. Sharma"
                                        className={inputClass}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-medium text-black/80 block mb-1">
                                        Admin Login Email <RequiredBadge />
                                    </label>
                                    <input
                                        type="email"
                                        value={adminData.email}
                                        onChange={(e) => setAdminData({ ...adminData, email: e.target.value })}
                                        placeholder="principal@school.com"
                                        className={inputClass}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-medium text-black/80 block mb-1">
                                        Phone Number <RequiredBadge />
                                    </label>
                                    <input
                                        type="tel"
                                        maxLength={10}
                                        value={adminData.phone}
                                        onChange={(e) => setAdminData({ ...adminData, phone: e.target.value })}
                                        placeholder="9876543210"
                                        className={inputClass + " tabular-nums"}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-medium text-black/80 block mb-1">
                                        Gender <RequiredBadge />
                                    </label>
                                    <Select
                                        size="sm"
                                        value={adminData.gender}
                                        onChange={(val) => setAdminData({ ...adminData, gender: val })}
                                        className="w-full"
                                        options={[
                                            { value: "MALE", label: "Male" },
                                            { value: "FEMALE", label: "Female" },
                                            { value: "OTHER", label: "Other" }
                                        ]}
                                    />
                                </div>
                                <div>
                                    <div className="flex items-center justify-between mb-1">
                                        <label className="text-xs font-medium text-black/80">
                                            Temporary Password <RequiredBadge />
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setAdminData({ ...adminData, password: generateTempPassword() })
                                                setShowAdminPassword(true)
                                            }}
                                            className="text-[11px] font-medium text-black/65 hover:text-black inline-flex items-center gap-1 cursor-pointer"
                                        >
                                            <KeyRound size={11} /> Generate
                                        </button>
                                    </div>
                                    <div className="relative">
                                        <input
                                            type={showAdminPassword ? "text" : "password"}
                                            value={adminData.password}
                                            onChange={(e) => setAdminData({ ...adminData, password: e.target.value })}
                                            placeholder="Min 6 characters"
                                            className={inputClass + " pr-10"}
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowAdminPassword((p) => !p)}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-black/45 hover:text-black cursor-pointer"
                                        >
                                            {showAdminPassword ? <Eye size={15} /> : <EyeOff size={15} />}
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <label className="inline-flex items-center gap-2 text-xs text-black/80 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={adminData.sendWelcomeEmail}
                                    onChange={(e) => setAdminData({ ...adminData, sendWelcomeEmail: e.target.checked })}
                                />
                                Send login credentials to administrator by email
                            </label>
                        </div>
                    </div>
                )}

                {/* ── Navigation ── */}
                <div className="flex items-center justify-between mt-8 pt-5 border-t border-neutral-100">
                    <button
                        type="button"
                        onClick={() => setStep(s => s - 1)}
                        disabled={step === 0}
                        className="inline-flex items-center gap-2 text-xs font-semibold h-9 px-4 border border-neutral-300 rounded-lg hover:bg-neutral-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer">
                        <ArrowLeft size={14} /> Back
                    </button>

                    <span className="text-xs text-black/45 tabular-nums">Step {step + 1} of {steps.length}</span>

                    {step < steps.length - 1 ? (
                        <button
                            type="button"
                            onClick={() => setStep(s => s + 1)}
                            className="inline-flex items-center gap-2 text-xs font-semibold h-9 px-4 bg-black text-white rounded-lg hover:bg-neutral-800 transition-all cursor-pointer">
                            Next <ArrowRight size={14} />
                        </button>
                    ) : (
                        <button
                            type="submit"
                            disabled={addNewSchoolMutation.isPending}
                            onClick={() => form.handleSubmit()}
                            className="inline-flex items-center gap-2 text-xs font-semibold h-9 px-4 bg-black text-white rounded-lg hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60 transition-all cursor-pointer">
                            {addNewSchoolMutation.isPending
                                ? <><Loader2 size={14} className="animate-spin" /> {effectiveMode === 'edit' ? 'Saving...' : 'Onboarding...'}</>
                                : <><CheckIcon size={14} /> {effectiveMode === 'edit' ? 'Save Changes' : 'Onboard School'}</>
                            }
                        </button>
                    )}
                </div>
            </form>
        </section>
    )
}

export default AddSchoolForm
