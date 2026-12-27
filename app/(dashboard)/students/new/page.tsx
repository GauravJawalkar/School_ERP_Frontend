import { AddStudentPage } from "@/modules/students";

export const metadata = {
    title: "Enroll New Student",
    description: "Register a new student profile, guardian details, and portal login."
};

export default function NewStudentRoute() {
    return <AddStudentPage />;
}
