"use client";

import { Check } from "lucide-react";

interface Step {
    label: string;
}

interface StepIndicatorProps {
    steps: Step[];
    current: number;
    onStepClick?: (index: number) => void;
}

const StepIndicator = ({ steps, current, onStepClick }: StepIndicatorProps) => {
    const interactive = typeof onStepClick === "function";

    return (
        <nav aria-label="Form steps" className="w-full overflow-x-auto py-1.5 px-1.5">
            <ol className="flex items-start min-w-max sm:min-w-0 w-full">
                {steps.map((step, i) => {
                    const done = i < current;
                    const active = i === current;
                    const isLast = i === steps.length - 1;

                    return (
                        <li
                            key={step.label}
                            className={`flex items-start ${isLast ? "flex-none" : "flex-1"}`}
                        >
                            <button
                                type="button"
                                disabled={!interactive}
                                aria-current={active ? "step" : undefined}
                                onClick={() => onStepClick?.(i)}
                                className={`group flex flex-col items-center gap-2 shrink-0 focus:outline-none ${
                                    interactive ? "cursor-pointer" : "cursor-default"
                                }`}
                            >
                                <span
                                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold border transition-all duration-200 tabular-nums ${
                                        active
                                            ? "bg-black border-black text-white ring-4 ring-black/10"
                                            : done
                                              ? "bg-black border-black text-white group-hover:bg-neutral-800"
                                              : `bg-white border-neutral-300 text-neutral-500 ${
                                                    interactive
                                                        ? "group-hover:border-black/60 group-hover:text-black"
                                                        : ""
                                                }`
                                    }`}
                                >
                                    {done ? <Check size={13} strokeWidth={2.5} /> : i + 1}
                                </span>
                                <span
                                    className={`text-xs whitespace-nowrap transition-colors ${
                                        active
                                            ? "font-semibold text-black"
                                            : done
                                              ? "font-medium text-black/80 group-hover:text-black"
                                              : `font-normal text-black/45 ${
                                                    interactive ? "group-hover:text-black/80" : ""
                                                }`
                                    }`}
                                >
                                    {step.label}
                                </span>
                            </button>

                            {!isLast && (
                                <div
                                    aria-hidden="true"
                                    className={`h-px flex-1 mx-2 sm:mx-3 mt-3.5 transition-colors duration-300 ${
                                        i < current ? "bg-black" : "bg-neutral-200"
                                    }`}
                                />
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
};

export default StepIndicator;
