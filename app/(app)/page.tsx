import type { Metadata } from "next";
import { cookies } from "next/headers";
import Dashboard from "@/components/Dashboard";
import { DEMO_USER, parseUser, USER_COOKIE } from "@/lib/user";

export const metadata: Metadata = { title: "Dashboard · OG" };

export default async function Home() {
  const user = parseUser((await cookies()).get(USER_COOKIE)?.value) ?? DEMO_USER;
  return <Dashboard firstName={user.name.split(" ")[0]} />;
}
