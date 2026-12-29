import { Metadata } from "next";
import "../globals.css";

export const metadata: Metadata = {
    title: "Login | School ERP"
};

export default function AuthLayout({
    children
}: Readonly<{ children: React.ReactNode }>) {
    return <>{children}</>;
}
