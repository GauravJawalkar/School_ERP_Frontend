import type { ReactNode } from "react";

export type SelectSize = "xs" | "sm" | "md";

export interface SelectOption {
    value: string | number | undefined;
    label: string;
    description?: string;
    icon?: ReactNode;
    badge?: string;
    disabled?: boolean;
    group?: string;
    searchText?: string;
}

export interface SelectProps {
    value: string | number | "" | null | undefined;
    onChange: (value: string) => void;
    options: ReadonlyArray<SelectOption>;
    placeholder?: string;
    searchPlaceholder?: string;
    /** Defaults to auto-showing search when options.length >= 8 */
    searchable?: boolean;
    clearable?: boolean;
    disabled?: boolean;
    isLoading?: boolean;
    required?: boolean;
    error?: string | boolean;
    size?: SelectSize;
    align?: "left" | "right";
    name?: string;
    id?: string;
    ariaLabel?: string;
    className?: string;
    triggerClassName?: string;
    menuClassName?: string;
    emptyText?: string;
    onBlur?: () => void;
    /** Show a clear/placeholder row at the top of the list when an empty value is valid */
    allowEmptyOption?: boolean;
    emptyOptionLabel?: string;
}
