import { redirect } from "next/navigation";

export default function LegacySponsorApplicationsRedirect() {
  redirect("/admin/sponsors?tab=applications");
}
