const SELF_DESCRIBING_CLASS_PREFIX =
    /^(class|grade|std|standard|nursery|pre-?nursery|play\s*group|lkg|ukg|kg|jr\.?\s*kg|sr\.?\s*kg)\b/i;

/**
 * Formats a class name cleanly without duplicating prefixes like "Class Class 1st"
 * or prefixing standalone stage names like "Class Nursery".
 */
export function formatClassLabel(className?: string | null): string {
    const trimmed = String(className || "").trim();
    if (!trimmed) return "—";
    if (SELF_DESCRIBING_CLASS_PREFIX.test(trimmed)) return trimmed;
    return `Class ${trimmed}`;
}
