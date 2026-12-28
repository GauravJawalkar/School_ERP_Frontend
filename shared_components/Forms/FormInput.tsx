import { AnyFieldApi } from "@tanstack/react-form";
import { RequiredBadge } from "../Commons/RequiredBadge";

interface TextFieldProps {
    field: AnyFieldApi;
    label: string;
    type?: string;
    placeholder?: string;
    required: boolean;
    readOnly?: boolean;
    size?: "sm" | "md";
}

const FormInput = ({
    field,
    label,
    type = "text",
    placeholder,
    required,
    readOnly = false,
    size = "md"
}: TextFieldProps) => {
    const isSmall = size === "sm";

    return (
        <div className="flex flex-col w-full gap-1">
            <label
                className={
                    isSmall
                        ? "text-xs font-medium text-black/80"
                        : "text-sm"
                }
            >
                {label} {required && <RequiredBadge />}
            </label>
            <input
                type={type}
                name={field.name}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                placeholder={placeholder}
                readOnly={readOnly}
                className={`border border-input-border outline-none font-normal focus:shadow focus:ring-2 focus:ring-neutral-400/30 focus:border-black/60 placeholder:text-black/40 ${
                    isSmall
                        ? "h-9 px-3 text-xs rounded-lg"
                        : "text-sm p-2 rounded-md"
                } ${readOnly ? "cursor-not-allowed bg-neutral-50" : "bg-white"}`}
            />
            {field.state.meta.isTouched && field.state.meta.errors.length > 0 && (
                <p className={isSmall ? "text-[11px] text-red-500" : "text-xs text-red-500"}>
                    {field.state.meta.errors[0]?.message}
                </p>
            )}
        </div>
    );
};

export default FormInput;
