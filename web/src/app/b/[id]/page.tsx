import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getBuilding } from "@/lib/data";
import { BuildingView } from "@/components/building-view";
import { T } from "@/components/t";

export default function BuildingPage({ params }: PageProps<"/b/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted"><T k="Loading building…" /></p>}>
      {params.then(({ id }) => (
        <Building id={id} />
      ))}
    </Suspense>
  );
}

async function Building({ id }: { id: string }) {
  const building = await getBuilding(id);
  if (!building) notFound();
  return <BuildingView key={building.id} building={building} />;
}
