import type { Metadata } from "next";
import { AuthProvider } from "@/components/auth/AuthProvider";
import "./globals.css";
import "./workspace.css";

export const metadata: Metadata = {
  title: "JD Lens · 这个岗位，值得投吗？",
  description: "对照招聘 JD 和你的经历，逐项核对门槛、核心能力和加分项。查看证据，带走一份投递前行动清单。支持免登录示例。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body><AuthProvider>{children}</AuthProvider></body></html>;
}
