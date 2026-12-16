export function getCurrentLocale() {
    if (typeof document === "undefined") return "en-GB";
    return document.documentElement.lang || "en-GB";
}
