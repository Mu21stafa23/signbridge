import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SignBridge — دردشة ومكالمة فيديو بلغة الإشارة",
  description:
    "SignBridge: chat and video calls with AI translation between Arabic/English sign language, text, and voice.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
