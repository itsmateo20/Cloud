"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/utils/api";
import { useAuth } from "@/context/AuthProvider";
import en from "@/i18n/locales/en";
import pl from "@/i18n/locales/pl";

const translations = { en, pl };
const LanguageContext = createContext(null);

export const normalizeLanguage = (language) => {
    const value = String(language || "").toLowerCase();
    return value === "pl" || value.startsWith("pl_") || value.startsWith("pl-") ? "pl_PL" : "en_UK";
};

export function LanguageProvider({ children }) {
    const { user } = useAuth();
    const [language, setLanguageState] = useState("en_UK");

    useEffect(() => {
        const savedLanguage = window.localStorage.getItem("cloud-language");
        if (savedLanguage) {
            const nextLanguage = normalizeLanguage(savedLanguage);
            document.documentElement.lang = nextLanguage === "pl_PL" ? "pl-PL" : "en-GB";
            setLanguageState(nextLanguage);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        const savedLanguage = window.localStorage.getItem("cloud-language");
        if (!user && savedLanguage) return;

        const settingsEndpoint = user ? "/api/user/settings" : "/api/app/settings";
        api.get(settingsEndpoint).then((response) => {
            const configuredLanguage = user
                ? response?.settings?.language
                : response?.settings?.defaultLanguage;
            if (cancelled || !response?.success || !configuredLanguage) return;
            const nextLanguage = normalizeLanguage(configuredLanguage);
            document.documentElement.lang = nextLanguage === "pl_PL" ? "pl-PL" : "en-GB";
            setLanguageState(nextLanguage);
            if (user) window.localStorage.setItem("cloud-language", nextLanguage);
        });
        return () => {
            cancelled = true;
        };
    }, [user]);

    useEffect(() => {
        document.documentElement.lang = language === "pl_PL" ? "pl-PL" : "en-GB";
    }, [language]);

    const setLanguage = useCallback(async (nextValue) => {
        const nextLanguage = normalizeLanguage(nextValue);
        const previousLanguage = language;
        document.documentElement.lang = nextLanguage === "pl_PL" ? "pl-PL" : "en-GB";
        setLanguageState(nextLanguage);
        window.localStorage.setItem("cloud-language", nextLanguage);

        if (!user) return true;

        try {
            const response = await api.post("/api/user/settings", {
                language: nextLanguage
            });
            if (!response?.success) throw new Error(response?.message || "Unable to save language preference");
            return true;
        } catch (error) {
            document.documentElement.lang = previousLanguage === "pl_PL" ? "pl-PL" : "en-GB";
            setLanguageState(previousLanguage);
            window.localStorage.setItem("cloud-language", previousLanguage);
            throw error;
        }
    }, [language, user]);

    const value = useMemo(() => ({
        language,
        setLanguage,
        getAuthError: (code, { detailed = false } = {}) => {
            const catalog = language === "pl_PL" ? translations.pl : translations.en;
            const error = catalog.authErrors[code] || translations.en.authErrors[code] || catalog.authErrors.unknown_error;
            return {
                message: error[detailed ? "long" : "short"],
                code
            };
        },
        t: (key) => {
            const catalog = language === "pl_PL" ? translations.pl : translations.en;
            return catalog[key] ?? translations.en[key] ?? key;
        }
    }), [language, setLanguage]);

    return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (!context) throw new Error("useLanguage must be used within a LanguageProvider");
    return context;
}
