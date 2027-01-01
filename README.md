<p align="center">
  <img src="./public/assets/logo/rounded-512x512.png" alt="Cloud logo" width="112">
</p>

<h1 align="center">Cloud Storage v2</h1>
<p align="center"><a href="https://github.com/itsmateo20/Cloud/commit/main"><img src="https://img.shields.io/github/last-commit/itsmateo20/Cloud/main?style=for-the-badge&labelColor=white&color=gray" alt="Last Commit"/></a></p>

<p align="center">
  Your own space for files, folders, and sharing.
  <br>
  A self-hosted Cloud Storage app built to keep your digital life organised in your hands.
</p>

<p align="center">
  <a href="https://itsmateo20.gitbook.io/cloud"><strong>Explore the docs</strong></a>
  ·
  <a href="https://www.figma.com/design/Nh5xaQlZEsJm8IMBb3ZCtk/Cloud"><strong>Check out the design sheet</strong></a>
</p>

<p align="center">
  <a href="https://github.com/itsmateo20/Cloud/issues">Report an issue</a>
  ·
  <a href="./LICENSE.md">MIT License</a>
</p>

---

Cloud is a responsive private file-storage workspace for desktop and mobile with sharing, previews, settings, and admin controls. Built with Next.js App Router, React, Prisma, and a custom Socket.IO server, it stores files on disk, keeps metadata and auth (OAuth and passkeys) in the database, and pushes real-time updates.

## Automatic updates

In the admin panel, automatic updates can be enabled or disabled and the GitHub release-check interval can be set from 1 to 365 days (default: daily). In production, Cloud checks the latest release from `itsmateo20/Cloud`, waits for active file transfers to finish, then observes a 20-minute cooldown before installing, rebuilding, and restarting. The existing runtime determines whether dependencies are installed with Bun or npm. Updates preserve the local environment, uploads, and SQLite database; the first administrator is emailed after the updated server passes its startup health check. SMTP must be configured for email notifications. This in-place updater expects a writable source checkout launched directly with Cloud's Bun/Node server scripts; immutable containers or deployment platforms that control process restarts should use their platform's update mechanism instead. If updating manually, run `npm run dbsetup` once to add the new settings columns; the automatic installer does this itself. The safe environment template is stored in `maintenance/.env.example`.

---

<div align="center" style="display: flex; align-items: center; align-content: space-around; justify-content: center; flex-direction: row;">
  <img src="https://github.com/user-attachments/assets/7a146b55-2921-42a9-83bb-c4f87445d665" width="48%" height="auto" alt="Login Design"/>
  <img src="https://github.com/user-attachments/assets/c8f64b7a-bc94-43da-850c-ca3b38f80db2" width="48%" height="auto" alt="Login Design"/>
</div>

<div align="center" style="display: flex; align-items: center; align-content: space-around; justify-content: center; flex-direction: row;">
 <img src="https://github.com/user-attachments/assets/acafba6f-dfda-44c3-a2b1-dbe7b3a08c31" width="48%" height="auto" alt="Sign up Design"/>
 <img src="https://github.com/user-attachments/assets/a48756c5-7b98-4ea6-ae05-42d670ef2731" width="48%" height="auto" alt="Sign up Design"/>
</div>

## Built with

Next.js · React · Prisma · SQLite · Socket.IO

## Help out

Have an idea, found a bug, or want to help improve Cloud? Open up a [issue](https://github.com/itsmateo20/Cloud/issues).
