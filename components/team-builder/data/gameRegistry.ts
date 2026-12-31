import guides from "../../../games/guides.json" with { type: "json" };
import type { EffectAliases } from "@/components/shared/combate/gameEffects";
import catalogManifest from "../../../data-src/builder-catalogs.json" with { type: "json" };
import { pokemonZCatalogRules, type CatalogRules } from "./catalogRules";
import type { Lang } from "../types";

export type GuideConfig = {
  effects?: EffectAliases;
  milestones?: { etiqueta: string; zona: string; entrenador: string; cap: number | null }[];
  collections?: Partial<Record<"paginas" | "habitantes" | "nidos" | "mts", number>>;
  zones?: string;
  evolutions: string;
  battleMoves: string;
  customBattleMoves?: boolean;
  usefulItems: string;
  map?: string;
  markers?: { id: string; zoneId: string; xPct: number; yPct: number; kind?: string }[];
  offline?: boolean;
  profile?: string;
  spritePrefix?: string;
};

function guideFor(id: string) {
  const guide = (guides as Record<string, GuideConfig>)[id];
  if (!Object.hasOwn(guides, id)) return {};
  return { guide, guideHref: id === "pokemon-z" ? "/guia" : "/j/" + id + "/guia" };
}


export type CatalogFiles = {
  pokemon: string;
  learnsets: string;
  moves: string;
  abilities: string;
  items: string;
};

type CatalogId = keyof typeof catalogManifest;
export type PokedexId = "standard" | CatalogId | "catalog-test";

export type GameDefinition = {
  id: PokedexId;
  label: string;
  description: Record<Lang, string>;
  logo?: { src: string; width: number; height: number };
  guideHref?: string;
  guide?: GuideConfig;
  accent: "blue" | "yellow";
} & ({ source: "pokeapi" } | { source: "catalog"; files: CatalogFiles; rules?: CatalogRules });

const standard: GameDefinition = {
  id: "standard",
  label: "Pokedex",
  description: { es: "Pokedex Nacional", en: "National Pokedex" },
  source: "pokeapi",
  accent: "blue",
};

const catalogs = (Object.keys(catalogManifest) as CatalogId[]).map((id): GameDefinition => {
  const { label, description, ...files } = catalogManifest[id];
  return {
    id, label, description,
    source: "catalog",
    accent: "yellow",
    files: {
      pokemon: `/generated/${files.pokemon}`,
      learnsets: `/generated/${files.learnsets}`,
      moves: `/generated/${files.moves}`,
      abilities: `/generated/${files.abilities}`,
      items: `/generated/${files.items}`,
    },
    ...guideFor(id),
    ...(id === "pokemon-z" ? {
      rules: pokemonZCatalogRules,
      logo: { src: "/pokemon-z-logo.webp", width: 435, height: 384 },
    } : {}),
  };
});

export const POKEDEX_OPTIONS: readonly GameDefinition[] = [
  standard,
  ...catalogs,
  // El build de pruebas genera estos datos desde tests/fixtures.
  ...(process.env.NEXT_PUBLIC_TEST_CATALOG === "1" ? [{
    id: "catalog-test",
    ...guideFor("catalog-test"),
    label: "Catálogo de prueba",
    description: { es: "Datos ficticios", en: "Fixture data" },
    source: "catalog",
    accent: "blue",
    files: {
      pokemon: "/generated/catalog-test/pokemon.json",
      learnsets: "/generated/catalog-test/learnsets.json",
      moves: "/generated/catalog-test/moves.json",
      abilities: "/generated/catalog-test/abilities.json",
      items: "/generated/catalog-test/items.json",
    },
  } as const] : []),
];

export function getGame(id: PokedexId): GameDefinition {
  return POKEDEX_OPTIONS.find((game) => game.id === id) ?? POKEDEX_OPTIONS[0];
}

export function capabilities(id: string) {
  const game = POKEDEX_OPTIONS.find(g => g.id === id);
  const guide = game?.guide;
  return {
    party: !!guide,
    story: !!guide?.zones,
    map: !!guide?.map,
    offline: !!guide?.offline,
    originals: game?.source === "catalog" && !!game.rules?.isOriginal,
    z: guide?.profile === "z",
  };
}
