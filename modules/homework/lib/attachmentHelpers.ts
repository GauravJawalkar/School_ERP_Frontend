export type AttachmentKind = "image" | "pdf" | "file";

const IMAGE_EXTENSIONS = /\.(png|jpe?g|webp|gif|avif|bmp|svg)(\?.*)?$/i;
const PDF_EXTENSIONS = /\.pdf(\?.*)?$/i;

export function getAttachmentKindFromFile(file: File | null): AttachmentKind {
    if (!file) return "file";
    if (file.type.startsWith("image/") || IMAGE_EXTENSIONS.test(file.name)) return "image";
    if (file.type === "application/pdf" || PDF_EXTENSIONS.test(file.name)) return "pdf";
    return "file";
}

export function getAttachmentKindFromMeta(
    attachmentName?: string | null,
    attachmentUrl?: string | null
): AttachmentKind {
    const candidate = `${attachmentName || ""} ${attachmentUrl || ""}`.trim();
    if (IMAGE_EXTENSIONS.test(attachmentName || "") || IMAGE_EXTENSIONS.test(attachmentUrl || "")) {
        return "image";
    }
    if (PDF_EXTENSIONS.test(attachmentName || "") || PDF_EXTENSIONS.test(attachmentUrl || "")) {
        return "pdf";
    }
    if (candidate.includes("/image/upload/")) return "image";
    return "file";
}

export function formatFileSize(bytes: number): string {
    if (!Number.isFinite(bytes) || bytes < 0) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getFileExtensionLabel(name?: string | null, url?: string | null): string {
    const source = (name || url || "").split("?")[0] || "";
    const parts = source.split(".");
    if (parts.length < 2) return "FILE";
    return (parts[parts.length - 1] || "FILE").slice(0, 6).toUpperCase();
}
