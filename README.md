<p align="center">
  <img src="./public/assets/logo/rounded-512x512.png" alt="Cloud logo" width="112">
</p>

<h1 align="center">Cloud Storage v2</h1>

<p align="center">
  Your own space for files, folders, and sharing.
  <br>
  A self-hosted cloud storage app built to keep your digital life organised and in your hands.
</p>

<p align="center">
  <a href="https://itsmateo20.gitbook.io/cloud"><strong>Explore the setup and hosting guide →</strong></a>
  ·
  <a href="https://github.com/itsmateo20/Cloud/issues">Report an issue</a>
  ·
  <a href="./LICENSE.md">MIT License</a>
</p>

---

## Find your way

| If you want to... | Start here |
| --- | --- |
| Run or host Cloud | [Cloud setup guide](https://itsmateo20.gitbook.io/cloud) |
| Explore what Cloud can do | [Made for the way you work](#made-for-the-way-you-work) |
| Find a part of the codebase | [Explore the project](#explore-the-project) |
| Help translate Cloud | [Language notes](./i18n/README.md) |
| Report a problem | [GitHub issues](https://github.com/itsmateo20/Cloud/issues) |

## A cloud that feels like yours

Cloud brings everyday file storage into one clean, private workspace. Organise your files, pick up where you left off, and share what matters—all from a responsive interface designed for desktop and mobile.

## Made for the way you work

| | |
| --- | --- |
| **A place for everything** | Browse folders, favourites, shared items, private storage, and the bin from one workspace. |
| **Sharing without the hassle** | Share files and folders, manage access, and use QR codes for convenient mobile transfers. |
| **Your files stay yours** | Self-host Cloud and keep control of your storage, accounts, and deployment choices. |
| **Always in sync** | Real-time updates keep connected views in step with file and folder changes. |
| **Comfortable on any screen** | Responsive layouts make file management work across desktop and mobile. |
| **Speak your language** | Use the interface in UK English or Polish. |

## A quick look under the hood

Cloud combines the Next.js App Router with React for the interface, Prisma for structured data, and a custom Socket.IO server for real-time updates. File contents are stored on disk, while the database holds account, folder, sharing, and preference metadata.

The project also includes credentials and OAuth sign-in, passkeys, user settings, file previews, upload and download tools, and administrative controls.

## Help Cloud speak your language

Cloud currently includes UK English and Polish. Translation catalogs live in [`i18n/locales/`](./i18n/locales), with English UI text as the key. To add a language, create a catalog from the template, register it with the language provider, and add its language code to the settings and API handling. Keep authentication error codes and their short and long messages aligned across catalogs.

See [`i18n/README.md`](./i18n/README.md) for the contributor checklist.

## Want to run your own Cloud?

All installation, configuration, database, security, backup, and hosting instructions live in the **[Cloud setup guide](https://itsmateo20.gitbook.io/cloud)**. Follow that guide for the current, step-by-step instructions.

## Explore the project

| Looking for... | Start here |
| --- | --- |
| Main file browser | [`app/page.js`](./app/page.js) |
| Reusable app components | [`components/app/`](./components/app) |
| API routes | [`app/api/`](./app/api) |
| Authentication and sessions | [`context/AuthProvider.js`](./context/AuthProvider.js), [`lib/auth.js`](./lib/auth.js), [`lib/session.js`](./lib/session.js) |
| File ownership and paths | [`lib/folderAuth.js`](./lib/folderAuth.js), [`lib/paths.js`](./lib/paths.js) |
| Database models | [`prisma/schema.prisma`](./prisma/schema.prisma) |
| Languages and translations | [`context/LanguageProvider.js`](./context/LanguageProvider.js), [`i18n/locales/`](./i18n/locales) |
| Security policy | [`SECURITY.md`](./SECURITY.md) |

## A few good habits

- Reuse [`utils/api.js`](./utils/api.js) for browser-side API requests.
- Keep file operations behind the ownership and path helpers in [`lib/folderAuth.js`](./lib/folderAuth.js) and [`lib/paths.js`](./lib/paths.js).
- Keep English, Polish, and template translation catalogs in sync when adding interface copy.
- Use the custom server entry points so the app and Socket.IO stay together.

## Built with

Next.js · React · Prisma · SQLite/libSQL · Socket.IO

## Join in

Have an idea, found a bug, or want to help improve Cloud? Browse the [open issues](https://github.com/itsmateo20/Cloud/issues) or check out the [source repository](https://github.com/itsmateo20/Cloud).

For design inspiration, visit the [Cloud Figma file](https://www.figma.com/design/Nh5xaQlZEsJm8IMBb3ZCtk/Cloud).
