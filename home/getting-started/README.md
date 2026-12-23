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

Download the ZIP in the [latest release](https://github.com/itsmateo20/Cloud/releases/latest) named "cloud-source-\<version>.zip" or use git to clone the repository (not recommended - it may be under development).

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

If the automatic install fails and you don't see thumbnails for video files, try installing FFmpeg manually.
{% endhint %}
{% endstep %}

{% step %}
### Powering up Cloud Storage in developer mode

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

{% hint style="info" %}
The port 3000 may already be in use on your device. If it is, change the port in the `.env` file.
{% endhint %}
{% endstep %}

{% step %}
### Making the admin account

Check the console output in the running terminal for a "Local" or "Network" section which will show you the local IP of the device you're running it on.

The first page that you should see is [http://\<localhost or local IP>:3000/setup](http://localhost:3000/setup) which will allow you to sign up.

{% hint style="info" %}
The first account created becomes the admin account.
{% endhint %}
{% endstep %}

{% step %}
### Building Cloud Storage into Production

Power down `npm run dev` or `bun run dev` and run:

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
This might take a while and might look frozen, but just be patient.
{% endhint %}

Once the build succeeds go to the next step.
{% endstep %}

{% step %}
### Running Cloud Storage into Production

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

You're now running Cloud Storage in production mode. With the files prebuilt and preloaded, pages will load much faster and feel alot more responsive than in developer mode.

{% hint style="info" %}
After powering Cloud Storage down, the startup sequence is the same as after the initial build.
{% endhint %}
{% endstep %}

{% step %}
### Enjoy Cloud Storage
{% endstep %}
{% endstepper %}
