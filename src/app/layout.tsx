import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { ConfigProvider } from "antd";
import viVN from "antd/locale/vi_VN";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Yến Ngọc — Hệ thống Ôn thi Trắc nghiệm",
  description:
    "Nền tảng luyện thi trắc nghiệm chuyên nghiệp các môn Giải phẫu – Sinh lý (250 câu) và Giáo dục Quốc phòng – An ninh (120 câu).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body>
        <AntdRegistry>
          <ConfigProvider
            locale={viVN}
            theme={{
              token: {
                colorPrimary: "#0F3D5E",
                colorInfo: "#0F3D5E",
                colorSuccess: "#15803D",
                colorWarning: "#B45309",
                colorError: "#B91C1C",
                colorBgLayout: "#F4F6F9",
                colorBgContainer: "#FFFFFF",
                colorBorder: "#E3E8EF",
                colorBorderSecondary: "#EDF1F7",
                colorText: "#102A43",
                colorTextSecondary: "#486581",
                borderRadius: 8,
                fontFamily:
                  "var(--font-be-vietnam-pro), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
              },
              components: {
                Button: {
                  fontWeight: 500,
                  controlHeight: 38,
                },
                Card: {
                  borderRadiusLG: 12,
                },
                Segmented: {
                  itemSelectedBg: "#FFFFFF",
                  itemSelectedColor: "#0F3D5E",
                },
              },
            }}
          >
            {children}
          </ConfigProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
