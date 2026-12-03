"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import {
  resolveStaffLocale,
  staffLanguageCookie,
  staffLanguages,
  staffMessage,
  type StaffLocale,
} from "./index";

const StaffLanguage = createContext({
  locale: "en" as StaffLocale,
  selectLocale: (_locale: StaffLocale) => {},
});

export function StaffLanguageProvider({
  initialLocale,
  children,
}: {
  initialLocale: StaffLocale;
  children: ReactNode;
}) {
  const [locale, setLocale] = useState(initialLocale);
  function selectLocale(next: StaffLocale) {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${staffLanguageCookie}=${next}; Path=/staff; Max-Age=31536000; SameSite=Lax${secure}`;
    setLocale(next);
  }
  return (
    <StaffLanguage.Provider value={{ locale, selectLocale }}>
      <div lang={locale} dir={staffLanguages[locale].direction} style={{ display: "contents" }}>
        {children}
      </div>
    </StaffLanguage.Provider>
  );
}

export function useStaffLanguage() {
  const { locale, selectLocale } = useContext(StaffLanguage);
  return { locale, selectLocale, t: staffMessage.bind(null, locale) };
}

export function StaffLanguagePicker() {
  const { locale, selectLocale, t } = useStaffLanguage();
  return (
    <label>
      <span>{t("Staff language")}</span>{" "}
      <select
        value={locale}
        onChange={(event) => selectLocale(resolveStaffLocale(event.currentTarget.value))}
      >
        {Object.entries(staffLanguages).map(([code, pack]) => (
          <option key={code} value={code} lang={code}>
            {pack.label}
          </option>
        ))}
      </select>
    </label>
  );
}
