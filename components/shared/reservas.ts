import type { Slot } from "../team-builder/types";
import { isValidSlot } from "../team-builder/utils/validation";
import { codecJson } from "../shared/preferenciaLocal";
export const sinReservas:Record<string,Slot>={};
export const codecReservas=codecJson<Record<string,Slot>>(v=>v && typeof v==="object" ?
  Object.fromEntries(Object.entries(v).filter(([,s])=>isValidSlot(s))) : null);
