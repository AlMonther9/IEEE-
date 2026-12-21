import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser, getMyAccessContext } from "@/services/auth.service";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: {
    default: "Dashboard",
    template: "%s | IEEE SVU SB Dashboard",
  },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await connection();
  const supabase = await createServerSupabaseClient();

  const userResult = await getCurrentUser(supabase);
  if (userResult.error || !userResult.data) {
    redirect("/login?next=/admin");
  }

  const accessResult = await getMyAccessContext(supabase);
  if (accessResult.error || !accessResult.data || !accessResult.data.isStaff) {
    redirect("/");
  }

  return <AdminShell access={accessResult.data}>{children}</AdminShell>;
}

