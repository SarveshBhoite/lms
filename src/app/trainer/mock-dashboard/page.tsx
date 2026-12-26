import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import AdminMockDashboardClient from "@/app/admin/mock-dashboard/AdminMockDashboardClient";

export const dynamic = "force-dynamic";

export default async function TrainerMockDashboardPage() {
  const session = await getSession();
  if (!session || (session.role !== "TRAINER" && session.role !== "ADMIN")) {
    redirect("/login");
  }
  return <AdminMockDashboardClient />;
}
