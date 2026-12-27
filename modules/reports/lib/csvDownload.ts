import toast from "react-hot-toast";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";

export async function downloadReportCsv(
    url: string,
    filename: string,
    options?: { method?: "get" | "post"; params?: Record<string, any>; data?: Record<string, any> }
) {
    try {
        const res =
            options?.method === "post"
                ? await ApiClient.post(url, options.data, { responseType: "blob" })
                : await ApiClient.get(url, { params: options?.params, responseType: "blob" });
        const blobUrl = URL.createObjectURL(res.data);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(blobUrl);
    } catch (err) {
        toast.error(extractApiErrorMessage(err, "Failed to export CSV"));
    }
}
