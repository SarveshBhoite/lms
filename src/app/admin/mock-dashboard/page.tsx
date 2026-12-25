import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import AdminMockDashboardClient from "./AdminMockDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminMockDashboardPage() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    redirect("/login");
  }
  return <AdminMockDashboardClient />;
}
