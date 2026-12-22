---
description: This page will help you set up Cloud Storage for the first time.
---

# 🖥️ Getting Started

### Required Applications

* [Node.js](https://nodejs.org/en/download) or [Bun](https://bun.sh/get) (recommended for running and developing)
* FFmpeg (downloaded automatically via Chocolatey (`choco`) if not installed manually)





{% stepper %}
{% step %}
### Downloading Cloud Storage on your system

Download the [latest release](https://github.com/itsmateo20/Cloud/releases/latest) or use git to clone the repository (not recommended - it may be under development)

Extract the downloaded ZIP file and open a terminal in the extracted folder.
{% endstep %}

{% step %}
### Setting up Cloud Storage

{% tabs %}
{% tab title="Node.js" icon="npm" %}
```bash
npm run setup
```
{% endtab %}

{% tab title="Bun" icon="bowl-chopsticks-noodles" %}
```bash
bun run setup
```
{% endtab %}
{% endtabs %}

This script installs the project's required dependencies and checks for FFmpeg. If it's missing, it installs it automatically (required for video thumbnails).

{% hint style="warning" %}
If you don't have Chocolatey (`choco`) installed, the script will try to install it automatically as well (administrator approval may be required).
{% endhint %}
{% endstep %}

{% step %}
### Powering up Cloud Storage

{% tabs %}
{% tab title="Node.js" icon="npm" %}
```bash
npm run dev2
```
{% endtab %}

{% tab title="Bun" icon="bowl-chopsticks-noodles" %}
```bash
bun run dev
```
{% endtab %}
{% endtabs %}
{% endstep %}

{% step %}
### Making the admin account

Go to [http://localhost:3000/](http://localhost:3000/) or check the console output in the running terminal for a "Network" section which will show you the local IP of the device you're running it on

The first page that you should see is [http://\<localhost or local IP>:3000/setup](http://localhost:3000/setup) which will allow you to sign up.

{% hint style="info" %}
The first account created becomes the admin account.
{% endhint %}
{% endstep %}

{% step %}
### Powering up Cloud Storage into production

Power down `npm run dev` or `bun run dev` and run

{% tabs %}
{% tab title="Node.js" icon="npm" %}
```bash
npm run build
```
{% endtab %}

{% tab title="Bun" icon="bowl-chopsticks-noodles" %}
```bash
bun run build
```
{% endtab %}
{% endtabs %}

{% hint style="info" %}
This might take awhile and might look frozen, but just be patient.
{% endhint %}

Once the project has built successfully run

{% tabs %}
{% tab title="Node.js" icon="npm" %}
```bash
npm run start2
```
{% endtab %}

{% tab title="Bun" icon="bowl-chopsticks-noodles" %}
```bash
bun run start
```
{% endtab %}
{% endtabs %}

And now your running Cloud Storage in production mode and with all the files prebuilt/preloaded makes the page load alot faster and more responsive than in developer mode
{% endstep %}

{% step %}
### Enjoy Cloud Storage
{% endstep %}
{% endstepper %}
