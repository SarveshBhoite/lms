import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import AdminFeesClient from "./AdminFeesClient";

export default async function AdminFeesPage() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    redirect("/login");
  }
  return <AdminFeesClient />;
}
