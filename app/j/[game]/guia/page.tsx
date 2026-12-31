import { notFound } from "next/navigation";
import { POKEDEX_OPTIONS } from "@/components/team-builder/data/gameRegistry";
import GuideRoot from "@/components/guia/GuideRoot";

export default async function GameGuide({ params }: { params: Promise<{ game: string }> }) {
  const { game } = await params;
  const entry = POKEDEX_OPTIONS.find(g => g.id === game && g.guideHref === "/j/" + game + "/guia");
  if (!entry) notFound();
  return <GuideRoot id={entry.id} />;
}
