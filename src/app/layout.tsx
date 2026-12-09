import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import AntdProvider from "@/components/AntdProvider";
import "antd/dist/reset.css";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ong dò dẽ 🐝 — Ôn thi Trắc nghiệm",
  description:
    "Hệ thống ôn luyện trắc nghiệm các môn Giải phẫu – Sinh lý, Giáo dục Quốc phòng – An ninh, Vi sinh – Ký sinh trùng và Tin học.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body>
        <AntdProvider>{children}</AntdProvider>
      </body>
    </html>
  );
}
