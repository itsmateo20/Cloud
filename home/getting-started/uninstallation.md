---
description: >-
  This page will help you uninstall Cloud Storage and applications required to
  run it.
---

# ❌ Uninstallation

{% stepper %}
{% step %}
### Make sure Cloud Storage is shutdown
{% endstep %}

{% step %}
### Uninstallation

{% tabs %}
{% tab title="Node.js" icon="npm" %}
```bash
npm run uninstall
```
{% endtab %}

{% tab title="Bun" icon="bowl-chopsticks-noodles" %}
```bash
bun run uninstall
```
{% endtab %}
{% endtabs %}

{% hint style="info" %}
This will remove the `.next` and `node_modules` folders and their contents, after which you will be prompted whether you want to uninstall Chocolatey alongside FFmpeg.
{% endhint %}
{% endstep %}

{% step %}
### Users data

The users uploaded files are in the `uploads` folder at the root of Cloud Storage unless you have changed the folder location in the `.env` file.

[#upload-folder](../configuration/dotenv.md#upload-folder "mention")
{% endstep %}

{% step %}
### Database

The database is in the `prisma` folder at the root of Cloud Storage, as a file named `database.sqlite` unless you have changed the file location in the `.env` file.

[#database-url](../configuration/dotenv.md#database-url "mention")
{% endstep %}
{% endstepper %}

