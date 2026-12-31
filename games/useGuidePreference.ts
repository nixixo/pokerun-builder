import { usePreferenciaLocal, type Codec } from "@/components/shared/preferenciaLocal";
import { useGameId } from "./context";
import { guideKey } from "./storage";

export function useGuidePreference<T>(key: string, fallback: T, codec: Codec<T>, legacy?: string) {
  const id = useGameId();
  return usePreferenciaLocal(guideKey(id, key), fallback, codec, legacy && guideKey(id, legacy));
}
