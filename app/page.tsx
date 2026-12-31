import { connection } from "next/server";
import Workspace from "@/components/jd-lens/Workspace";

export default async function Home() {
  await connection();
  return <Workspace modelAvailable={!!process.env.DEEPSEEK_API_KEY?.trim()} />;
}
