# Contributing to Cloud Storage

Thanks for helping improve Cloud. Bug fixes, thoughtful features, documentation, and translations are all welcome.

## Before you start

- Check the [open issues](https://github.com/itsmateo20/Cloud/issues) for existing discussions or report a bug before beginning a large change.
- Keep each change focused, and preserve existing behavior unless the issue calls for a change.
- For installation, configuration, and local development instructions, use the [Cloud setup guide](https://itsmateo20.gitbook.io/cloud).

## Make a change

1. Fork the repository or create a branch for your work.
2. Make the smallest change that addresses the issue.
3. Follow the patterns already used in the affected area:
   - UI components live primarily in [`components/app/`](./components/app/) and use CSS Modules.
   - Use the existing API helper, [`utils/api.js`](./utils/api.js), for browser-side requests.
   - Keep file access behind the ownership and path helpers in [`lib/folderAuth.js`](./lib/folderAuth.js) and [`lib/paths.js`](./lib/paths.js).
   - Use shared responsive sizing tokens from [`public/styles/globals.css`](./public/styles/globals.css) and keep interactive layouts usable on mobile.
   - Do not add credentials, private configuration, or generated build output.

## Add or update a language

Cloud currently supports UK English (`en_UK`) and Polish (`pl_PL`). Their catalog files are [`i18n/locales/en.js`](./i18n/locales/en.js) and [`i18n/locales/pl.js`](./i18n/locales/pl.js); [`i18n/locales/template.js`](./i18n/locales/template.js) is the catalog template.

Catalog identifiers (`en`, `pl`), persisted language codes (`en_UK`, `pl_PL`), and document language tags (`en-GB`, `pl-PL`) are separate values. Keep their mappings consistent.

To add a language:

1. Copy the template to a new catalog file and translate its values. Keep the English UI text keys unchanged and preserve the catalog's structure.
2. Keep the new catalog's keys in sync with English, Polish, and the template. The language provider falls back to English for missing entries, so verify the new catalog has translations for all visible UI text.
3. Register the catalog and its language normalization, document language tag, and catalog selection in [`context/LanguageProvider.js`](./context/LanguageProvider.js). Include both regular translations and authentication errors.
4. Add the language to the user language selector in [`components/app/Settings.js`](./components/app/Settings.js) and the administrator selector in [`components/app/AdminUsersPanel.js`](./components/app/AdminUsersPanel.js).
5. Update supported-language validation and normalization in [`app/api/admin/settings/route.js`](./app/api/admin/settings/route.js) and [`app/api/admin/users/[userId]/settings/route.js`](./app/api/admin/users/[userId]/settings/route.js). Choose a persisted language code and a matching BCP 47 document language tag.
6. Verify the language selector, persistence of a signed-in user's choice, and the administrator's default-language setting.

Authentication messages are grouped under `authErrors` and keyed by server error code. Keep each code's `short` and `long` messages aligned across catalogs. Use `getAuthError(code, { detailed: true })` from `useLanguage()` when a detailed message is needed.

When adding interface copy, update all supported language catalogs and the template in the same change.

## Validate your work

Run the production build and check the diff before opening a pull request:

```sh
npm run build
git diff --check
```

For interface changes, also check the affected flow at a narrow mobile width and a desktop width. Include screenshots when they help reviewers understand a visual change.

## Open a pull request

Include:

- A concise description of what changed and why.
- The related issue, if there is one.
- The validation commands you ran and their results.
- Any screenshots or notes reviewers need to verify the change.

For security-sensitive reports, follow [`SECURITY.md`](./SECURITY.md) rather than posting exploit details in a public issue.
