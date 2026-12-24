import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import AdminPlacementsClient from "./AdminPlacementsClient";

export default async function AdminPlacementsPage() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    redirect("/login");
  }
  return <AdminPlacementsClient />;
}
