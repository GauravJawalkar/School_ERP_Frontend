import { StudentProfilePage } from "@/modules/students";

export const metadata = {
    title: "Student Profile",
    description: "View and manage student details, guardian contact, enrollment history, and documents."
};

export default async function StudentDetailRoute({
    params
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    return <StudentProfilePage studentId={Number(id)} />;
}
