import type { Slot, Lang } from "../types";
import type { MoveZ, PokemonZEntry } from "../types/pokemonZ";
import type { CatalogRules } from "../data/catalogRules";
import { normalizeMoveSearch } from "./moveHelpers";
import { Z_FORM_SPECIES, Z_FORM_NO_STANDARD_DUPLICATE } from "./pokemonDefinitions";
import { getStandardForm, formatForDisplay } from "./typeHelpers";

export function pokemonSuggestions(
  query: string, pokemonList: string[], pokemonZData: PokemonZEntry[], catalogRules?: CatalogRules,
) {
  let filtered: string[];
  if (catalogRules) {
    const matches = pokemonZData.filter((p) => {
      const label = catalogRules.displayName(p).toLowerCase();
      return (
        label.includes(query.toLowerCase()) ||
        p.name?.toLowerCase().includes(query.toLowerCase())
      );
    });
    const zMatches = matches.map((p) => {
      const label = catalogRules.displayName(p);
      return `${label}#z:${p.id}`;
    });
    const standardForms = catalogRules.includeStandardForms ? matches : [];
    const stdBaseNames = new Set(
      standardForms
        .filter((p) => Z_FORM_SPECIES.has(p.name?.toLowerCase() ?? ""))
        .filter((p) => !Z_FORM_NO_STANDARD_DUPLICATE.has(p.name?.toLowerCase() ?? ""))
        .map((p) => p.name?.toLowerCase())
        .filter(Boolean)
    );
    const stdMegaBaseNames = new Set(
      standardForms
        .filter((p) => p.formLabel === "Mega")
        .map((p) => p.name?.toLowerCase())
        .filter(Boolean)
    );
    const stdMatches: string[] = [];
    stdBaseNames.forEach((baseName) => {
      const { slug, display } = getStandardForm(baseName);
      if (!pokemonList.includes(slug)) return; // no existe esa forma en PokéAPI
      stdMatches.push(`${display}#std:${slug}`);
    });
    stdMegaBaseNames.forEach((baseName) => {
      const slug = baseName.replace(/\s+/g, "-");
      const display = formatForDisplay(slug);
      ["-mega", "-mega-x", "-mega-y"].forEach((suffix) => {
        const megaSlug = `${slug}${suffix}`;
        if (pokemonList.includes(megaSlug)) {
          const suffixLabel = suffix === "-mega" ? "" : suffix.endsWith("x") ? " X" : " Y";
          stdMatches.push(`Mega ${display}${suffixLabel}#std:${megaSlug}`);
        }
      });
    });
    filtered = [...zMatches, ...stdMatches].slice(0, 12);
  } else {
    filtered = pokemonList
      .filter((name) => name.toLowerCase().includes(query.toLowerCase()))
      .slice(0, 8);
  }
  return filtered;
}

export type MoveSource = {
  movesZData: MoveZ[];
  moveList: string[];
  moveEsDisplay: Record<string, string>;
  catalog: boolean;
};

export function learnableSuggestions(
  { movesZData, moveList, moveEsDisplay, catalog }: MoveSource,
  learnableSet: Set<string>, methods: Slot["learnMethods"], lang: Lang,
) {
  const lm = methods ?? {};
  // Orden: nivel (ascendente) → MT → tutor → huevo → sin dato conocido.
  const rank = (key: string) => {
    const info = lm[key];
    if (!info) return 4;
    if (info.type === "level") return 0;
    if (info.type === "mt") return 1;
    if (info.type === "tutor") return 2;
    if (info.type === "egg") return 3;
    return 4;
  };
  const compareByLearnMethod = (keyA: string, keyB: string, labelA: string, labelB: string) => {
    const ra = rank(keyA);
    const rb = rank(keyB);
    if (ra !== rb) return ra - rb;
    if (ra === 0) {
      const la = lm[keyA]?.level ?? 0;
      const lb = lm[keyB]?.level ?? 0;
      if (la !== lb) return la - lb;
    }
    return labelA.localeCompare(labelB);
  };
  let fullList: string[];
  if (catalog && movesZData.length > 0) {
    fullList = movesZData
      .filter((m) => learnableSet.has(m.internalName))
      .sort((a, b) => compareByLearnMethod(a.internalName, b.internalName, a.name ?? "", b.name ?? ""))
      .map((m) => m.name as string);
  } else {
    fullList = moveList
      .filter((enSlug) => learnableSet.has(enSlug))
      .sort((a, b) => {
        const la = lang === "es" ? (moveEsDisplay[a] ?? a) : a;
        const lb = lang === "es" ? (moveEsDisplay[b] ?? b) : b;
        return compareByLearnMethod(a, b, la, lb);
      });
  }
  return fullList;
}

export function moveSuggestions(
  { movesZData, moveList, moveEsDisplay, catalog }: MoveSource,
  draft: string, learnableSet: Set<string> | null,
) {
  const query = normalizeMoveSearch(draft);
  let merged: string[];

  if (catalog && movesZData.length > 0) {
    // En modo Z: buscar por nombre español o internalName en el JSON Z
    merged = movesZData
      .filter((m) => {
        const matchesQuery =
          normalizeMoveSearch(m.name ?? "").includes(query) ||
          normalizeMoveSearch(m.internalName ?? "").includes(query);
        if (!matchesQuery) return false;
        if (learnableSet && !learnableSet.has(m.internalName)) return false;
        return true;
      })
      .map((m) => m.name)
      .slice(0, 8);
  } else {
    const matches = moveList.filter((enSlug) => {
      const en = normalizeMoveSearch(enSlug.replace(/-/g, " "));
      const es = normalizeMoveSearch(moveEsDisplay[enSlug] ?? "");
      const matchesQuery = en.includes(query) || es.includes(query);
      if (!matchesQuery) return false;
      if (learnableSet && !learnableSet.has(enSlug)) return false;
      return true;
    });
    merged = matches.slice(0, 8);
  }
  return merged;
}
