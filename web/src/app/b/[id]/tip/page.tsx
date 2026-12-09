import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getBuilding } from "@/lib/data";
import { TipRecorder } from "@/components/tip-recorder";
import { T } from "@/components/t";

export default function Page({ params }: PageProps<"/b/[id]/tip">) {
  return (
    <Suspense fallback={<p className="text-muted"><T k="Loading…" /></p>}>
      {params.then(({ id }) => (
        <Content id={id} />
      ))}
    </Suspense>
  );
}

async function Content({ id }: { id: string }) {
  const b = await getBuilding(id);
  if (!b) notFound();
  return <TipRecorder building={{ id: b.id, name: b.name }} />;
}
