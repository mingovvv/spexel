import type { Metadata } from "next";
import "./globals.css";
import TopBar from "@/components/TopBar";
import StepBar from "@/components/StepBar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "spec·xlsx — OpenAPI to Korean SI Spec",
  description: "OpenAPI 스펙을 한국 SI 표준 Excel 명세서로 변환",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <TopBar />
        <StepBar />
        {children}
        <Footer />
      </body>
    </html>
  );
}
