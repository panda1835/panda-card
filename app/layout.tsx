import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ghép Câu | Trò chơi tiếng Trung",
  description: "Cùng ghép câu tiếng Trung với bộ thẻ HSK và ghi điểm theo đội.",
  icons: { icon: "/cards-icon.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-[#f5f4ed] font-sans text-[#192c25] antialiased">{children}</body>
    </html>
  );
}
