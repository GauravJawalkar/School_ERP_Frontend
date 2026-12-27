import { BulkImportStudentsPage } from "@/modules/students";

export const metadata = {
    title: "Bulk Import Students",
    description: "Import students from a CSV spreadsheet with live validation and error reporting."
};

export default function ImportStudentsRoute() {
    return <BulkImportStudentsPage />;
}
