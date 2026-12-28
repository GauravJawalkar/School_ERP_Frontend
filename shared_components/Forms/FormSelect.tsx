"use client";

import type { AnyFieldApi } from "@tanstack/react-form";
import { RequiredBadge } from "../Commons/RequiredBadge";
import { Select, type SelectOption, type SelectSize } from "../Commons/Select";

interface FormSelectProps {
    field: AnyFieldApi;
    label: string;
    options: ReadonlyArray<SelectOption>;
    placeholder?: string;
    required?: boolean;
    disabled?: boolean;
    searchable?: boolean;
    clearable?: boolean;
    size?: SelectSize;
    isLoading?: boolean;
}

export default function FormSelect({
    field,
    label,
    options,
    placeholder = "Select option...",
    required = false,
    disabled = false,
    searchable,
    clearable = false,
    size = "md",
    isLoading = false
}: FormSelectProps) {
    const errorMsg =
        field.state.meta.isTouched && field.state.meta.errors.length > 0
            ? field.state.meta.errors[0]?.message || String(field.state.meta.errors[0])
            : undefined;

    return (
        <div className="flex flex-col w-full gap-1">
            <label className="text-sm">
                {label} {required && <RequiredBadge />}
            </label>
            <Select
                value={field.state.value}
                onChange={(val) => field.handleChange(val)}
                onBlur={field.handleBlur}
                options={options}
                placeholder={placeholder}
                required={required}
                disabled={disabled}
                searchable={searchable}
                clearable={clearable}
                size={size}
                isLoading={isLoading}
                error={errorMsg}
                className="w-full"
            />
            {errorMsg && <p className="text-xs text-red-500">{errorMsg}</p>}
        </div>
    );
}
