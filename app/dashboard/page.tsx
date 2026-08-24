import { redirect } from "next/navigation";
import { Dashboard } from "@/components/Dashboard";
import { AnimatedBackground } from "@/components/AnimatedBackground";
import { getDocuments, getConversations, ensureCollections } from "@/lib/astra";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  await ensureCollections();

  const [conversationRows, documentRows] = await Promise.all([
    getConversations().then((collection) =>
      collection
        .find({ userId: session.userId }, { sort: { updatedAt: -1 }, limit: 50 })
        .toArray(),
    ),
    getDocuments().then((collection) =>
      collection
        .find({ userId: session.userId }, { sort: { createdAt: -1 }, limit: 50 })
        .toArray(),
    ),
  ]);

  return (
    <>
      <AnimatedBackground />
      <Dashboard
        user={session}
        initialConversations={conversationRows.map((row) => ({
          id: String(row._id),
          title: row.title,
          updatedAt: row.updatedAt,
        }))}
        initialDocuments={documentRows.map((row) => ({
          id: row.documentId,
          name: row.name,
          type: row.type,
          size: row.size,
          chunks: row.chunks,
          createdAt: row.createdAt,
        }))}
      />
    </>
  );
}
