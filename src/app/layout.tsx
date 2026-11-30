import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { App as AntdApp, ConfigProvider } from "antd";
import viVN from "antd/locale/vi_VN";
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
    "Hệ thống ôn luyện trắc nghiệm các môn Giải phẫu – Sinh lý và Giáo dục Quốc phòng – An ninh.",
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
        <AntdRegistry>
          <ConfigProvider
            locale={viVN}
            theme={{
              token: {
                colorPrimary: "#143D60",
                colorInfo: "#2563EB",
                colorInfoBg: "#F1F5F9",
                colorInfoBorder: "#CBD5E1",
                colorSuccess: "#15803D",
                colorSuccessBg: "#F0FDF4",
                colorSuccessBorder: "#BBF7D0",
                colorWarning: "#B45309",
                colorWarningBg: "#FFFBEB",
                colorWarningBorder: "#FDE68A",
                colorError: "#B91C1C",
                colorErrorBg: "#FEF2F2",
                colorErrorBorder: "#FECACA",
                colorBgLayout: "#F3F5F8",
                colorBgContainer: "#FFFFFF",
                colorBorder: "#D8E0EA",
                colorBorderSecondary: "#E7ECF2",
                colorText: "#0F172A",
                colorTextSecondary: "#475569",
                borderRadius: 4,
                borderRadiusLG: 4,
                borderRadiusSM: 2,
                borderRadiusXS: 2,
                fontFamily:
                  "var(--font-be-vietnam-pro), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
              },
              components: {
                Button: {
                  fontWeight: 500,
                  controlHeight: 36,
                  borderRadius: 4,
                  borderRadiusLG: 4,
                  borderRadiusSM: 3,
                },
                Card: {
                  borderRadiusLG: 4,
                  headerBg: "#FFFFFF",
                },
                Input: {
                  borderRadius: 4,
                },
                Select: {
                  borderRadius: 4,
                },
                Tag: {
                  borderRadiusSM: 2,
                },
                Alert: {
                  borderRadiusLG: 4,
                  colorInfoBg: "#F8FAFC",
                  colorInfoBorder: "#CBD5E1",
                  colorSuccessBg: "#F0FDF4",
                  colorSuccessBorder: "#BBF7D0",
                  colorErrorBg: "#FEF2F2",
                  colorErrorBorder: "#FECACA",
                },
                Menu: {
                  itemBg: "#FFFFFF",
                  itemColor: "#0F172A",
                  itemHoverBg: "#F1F5F9",
                  itemHoverColor: "#0F172A",
                  itemSelectedBg: "#EBF2F8",
                  itemSelectedColor: "#143D60",
                  itemActiveBg: "#EBF2F8",
                  itemBorderRadius: 4,
                },
                Drawer: {
                  colorBgElevated: "#FFFFFF",
                },
                Segmented: {
                  borderRadius: 4,
                  borderRadiusSM: 3,
                  itemSelectedBg: "#FFFFFF",
                  itemSelectedColor: "#143D60",
                },
              },
            }}
          >
            <AntdApp>{children}</AntdApp>
          </ConfigProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
