import type { Metadata } from "next";
import { cookies } from "next/headers";
import Account from "@/components/Account";
import { DEMO_USER, parseUser, USER_COOKIE } from "@/lib/user";

export const metadata: Metadata = { title: "Account · OG" };

export default async function AccountPage() {
  const user = parseUser((await cookies()).get(USER_COOKIE)?.value) ?? DEMO_USER;
  return <Account user={user} />;
}
