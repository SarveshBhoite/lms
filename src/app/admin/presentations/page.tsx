import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import AdminPresentationsClient from "./AdminPresentationsClient";

export const dynamic = "force-dynamic";

export default async function AdminPresentationsPage() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    redirect("/login");
  }

  const courses = await prisma.course.findMany({
    select: {
      id: true,
      title: true,
      level: true,
      status: true,
      presentationPdfUrl: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return <AdminPresentationsClient courses={courses} />;
}
