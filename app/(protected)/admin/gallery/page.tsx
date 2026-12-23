import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMyAccessContext } from "@/services/auth.service";
import { getAllGalleryItems } from "@/services/gallery.service";
import { GalleryManagerClient } from "@/components/admin/gallery/GalleryManagerClient";

export const metadata: Metadata = {
  title: "Gallery",
};

export default async function AdminGalleryPage() {
  await connection();
  const supabase = await createServerSupabaseClient();

  const [accessRes, itemsRes] = await Promise.all([
    getMyAccessContext(supabase),
    getAllGalleryItems(supabase),
  ]);

  if (accessRes.error || !accessRes.data.isStaff) {
    redirect("/admin");
  }

  return (
    <GalleryManagerClient
      initialItems={itemsRes.error ? [] : itemsRes.data}
      role={accessRes.data.role}
    />
  );
}

