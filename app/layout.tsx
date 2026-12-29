import ReactQueryProvider from "@/lib/providers/ReactQueryProvider";
import { AppToaster } from "@/shared_components/Commons/AppToaster";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
    subsets: ["latin"],
    variable: "--font-inter"
});

export default function RootLayout({
    children
}: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en" className={`${inter.variable}`}>
            <body className="antialiased">
                <ReactQueryProvider>
                    {children}
                    <AppToaster />
                </ReactQueryProvider>
            </body>
        </html>
    );
}
