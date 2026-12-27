import { StudentsDashboard } from "@/modules/students";

export const metadata = {
    title: "Students Directory",
    description: "Manage enrolled students, profiles, transfers, promotions, and bulk imports."
};

export default function StudentsPage() {
    return <StudentsDashboard />;
}
