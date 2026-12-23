---
description: This page will tell you about every setting in the .env file
---

# 🔒 dotenv

<details>

<summary>Port</summary>

> default: 3000

The port that the site runs on.

</details>

<details>

<summary>Next public site URL</summary>

> default: "[http://localhost:3000](http://localhost:3000)"

The URL passed to OAuth (for redirects), site metadata, and the internal API.

</details>

<details>

<summary>Next public base path</summary>

> default: "/"

Use this if you are running nginx to serve multiple services on one domain under different paths, for example:

* `https://<domain>/mcsmpanel` → MCSManager service
* `https://<domain>/jellyfin` → Jellyfin service
* `https://<domain>/cloud` → Cloud Storage (if the base path is set to `/cloud`)

</details>

<details>

<summary>Next allowed dev origins</summary>

> default: "localhost"

Local or remote IPs allowed to access the developer-mode version of Cloud Storage.

</details>

***

<details>

<summary>Auth secret</summary>

> default: "\<filled in automatically when running the setup command>"

A random string of letters, numbers, and symbols used to hash user's passwords and other sensitive information before storing them in the database so they can't be exposed without the auth secret.

</details>

<details>

<summary>Auth cookie secure</summary>

> default: "false"

When serving the site over HTTPS, consider setting this to `true` - otherwise, the site won't save the auth token cookie properly, preventing login.

</details>

<details>

<summary>Share passcode hash rounds</summary>

> default: "12", min/max: "4–15"

Securely converts a share passcode into a bcrypt hash before storing it in the database.

{% hint style="info" %}
Higher rounds mean stronger protection, but slower hashing.
{% endhint %}

</details>

***

<details>

<summary>Upload folder</summary>

> default: "uploads"

The path for uploaded user files and thumbnails.

</details>

***

<details>

<summary>Database URL</summary>

> default: "file:prisma/database.sqlite"

The path for the Cloud Storage database, which stores user information/settings, file structure, share details, admin settings, and more.

</details>

