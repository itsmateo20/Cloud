# App languages

UK English (`en_UK`) is the initial default language and is rendered with the standard `en-GB` locale. An administrator can set the app-wide default to UK English or Polish (`pl_PL`). That default applies to visitors without a saved choice and to newly created user settings; existing user preferences and visitor choices take precedence. Translation catalogs are in `locales/`; their catalog identifiers are `en` and `pl`, and each catalog uses the English UI text as its key. Existing `en_US` settings are normalised to `en_UK`.

To add a language:

1. Copy `locales/template.js` to a new locale file and translate its values, keeping every key.
2. Register the catalog in `context/LanguageProvider.js` and add the locale to `normalizeLanguage`.
3. Allow its persisted language code in both user settings API routes: `app/api/user/settings/route.js` and `app/api/admin/users/[userId]/settings/route.js`.
4. Map the locale to its stored language code in `LanguageProvider` and the settings routes.

When adding or changing UI copy, update the English, Polish, and template catalogs together.

Authentication errors are grouped under `authErrors` in each catalog and keyed by the server error code. Keep each code's `short` and `long` values aligned across the catalogs, and use `getAuthError(code, { detailed: true })` from `useLanguage()` when displaying a detailed message.
