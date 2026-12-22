import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { DEFAULT_DOSSIER, type DossierData } from "../data/dossier";
import { safeStorage } from "../lib/storage";

interface DossierState extends DossierData {
  setField: <K extends keyof DossierData>(
    key: K,
    value: DossierData[K]
  ) => void;
  reset: () => void;
}

export const useDossierStore = create<DossierState>()(
  persist(
    (set) => ({
      ...DEFAULT_DOSSIER,
      setField: (key, value) =>
        set({ [key]: value } as Partial<DossierData>),
      reset: () => set({ ...DEFAULT_DOSSIER }),
    }),
    {
      name: "frago-dossier:v1",
      version: 1,
      storage: createJSONStorage(() => safeStorage),
    }
  )
);
