import { PromoteStudentsPage } from "@/modules/students";

export const metadata = {
    title: "Promote Students",
    description: "Bulk-promote or detain active students into the next academic year."
};

export default function PromoteStudentsRoute() {
    return <PromoteStudentsPage />;
}
