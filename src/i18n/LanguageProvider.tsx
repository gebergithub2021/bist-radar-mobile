import { File, Paths } from "expo-file-system";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import { languageLocale, normalizeLanguage, translate, type Language } from "./messages";

type Context = {
  language: Language; locale: string; t: (message: string) => string;
  setLanguage: (language: Language) => void;
  acknowledged: boolean; acknowledge: () => void;
};

const LanguageContext = createContext<Context | null>(null);
const filename = "interface-language.txt";

function savedLanguage(): Language {
  try {
    if (Platform.OS === "web") return normalizeLanguage(globalThis.localStorage.getItem(filename));
    const file = new File(Paths.document, filename);
    return file.exists ? normalizeLanguage(file.textSync()) : "tr";
  } catch {
    return "tr";
  }
}

function persistLanguage(language: Language) {
  try {
    if (Platform.OS === "web") {
      globalThis.localStorage.setItem(filename, language);
      return;
    }
    const file = new File(Paths.document, filename);
    if (!file.exists) file.create();
    file.writeSync(language);
  } catch {
    // Preference still works for this session if storage is unavailable.
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setValue] = useState<Language>(savedLanguage);
  // Deliberately not persisted: each cold launch requires acknowledgement.
  const [acknowledged, setAcknowledged] = useState(false);
  const setLanguage = useCallback((value: Language) => {
    const safe = normalizeLanguage(value);
    setValue(safe);
    persistLanguage(safe);
  }, []);
  const acknowledge = useCallback(() => setAcknowledged(true), []);
  const value = useMemo(() => ({
    language, locale: languageLocale(language),
    t: (message: string) => translate(language, message),
    setLanguage, acknowledged, acknowledge,
  }), [language, setLanguage, acknowledged, acknowledge]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("LanguageProvider missing");
  return context;
}
