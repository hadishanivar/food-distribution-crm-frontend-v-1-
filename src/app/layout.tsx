import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { CrmProvider } from "@/lib/store/crm-provider";

export const metadata: Metadata = {
  title: "پارمیس CRM | سامانه مدیریت پخش مواد غذایی",
  description:
    "CRM توزیع مواد غذایی: مدیریت مشتریان، نقشه و موقعیت GPS، سفارش و فاکتور، مسیر راننده، انبار و مالی.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-sand text-ink antialiased">
        <CrmProvider>{children}</CrmProvider>
      </body>
    </html>
  );
}
