import { cookies } from "next/headers";
import Sidebar from "@/components/Sidebar";
import Assistant from "@/components/Assistant";
import { DEMO_USER, parseUser, USER_COOKIE } from "@/lib/user";

// Signed-in shell: sidebar on desktop, a bottom tab bar on phones.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = parseUser((await cookies()).get(USER_COOKIE)?.value) ?? DEMO_USER;
  return (
    <div className="flex min-h-screen w-full">
      <Sidebar user={user} />
      <div className="min-w-0 flex-1 pb-20 md:pb-0">{children}</div>
      <Assistant />
    </div>
  );
}
