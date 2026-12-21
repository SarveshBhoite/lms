import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import StudentFeesClient from "./StudentFeesClient";

export default async function StudentFeesPage() {
  const session = await getSession();
  if (!session || (session.role !== "STUDENT" && session.role !== "ADMIN")) {
    redirect("/login");
  }
  return <StudentFeesClient />;
}
