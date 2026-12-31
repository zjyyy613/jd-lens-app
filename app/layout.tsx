import type { Metadata } from "next";
import { AuthProvider } from "@/components/auth/AuthProvider";
import "./globals.css";
import "./workspace.css";
import "./decision.css";

export const metadata: Metadata = {
  title: "JD Lens · 这份工作，值得你花一晚改简历吗？",
  description: "找实习、跨专业求职时，把招聘 JD 里的硬门槛和加分项分开，再找出课程、项目和实习里能写进简历的证据。可在本地逐条核对，下载投递清单。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body><AuthProvider>{children}</AuthProvider></body></html>;
}
