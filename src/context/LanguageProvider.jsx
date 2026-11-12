
import { useEffect, useState } from "react";
import { LanguageContext } from "./LanguageContext";

import en from "../i18n/eng.js";
import ar from "../i18n/arb.js";

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem("language") || "en";
  });

  const translations = language === "ar" ? ar : en;

  useEffect(() => {
    localStorage.setItem("language", language);

    document.documentElement.lang = language;
    document.documentElement.dir =
      language === "ar" ? "rtl" : "ltr";
  }, [language]);

  const toggleLanguage = () => {
    setLanguage((current) =>
      current === "en" ? "ar" : "en"
    );
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        t: translations,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}
