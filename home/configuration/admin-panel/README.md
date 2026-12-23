---
description: This page will tell you about every setting in the admin panel
---

# 👨‍💼 Admin Panel

{% hint style="info" %}
This panel is in the user dropdown menu and is only visible to admin users.
{% endhint %}

<details>

<summary>Registration</summary>

> Control whether anyone can create accounts on their own.
>
> default: true

* [x] Allow public sign up

</details>

<details>

<summary>Default Language</summary>

> Choose the default language for visitors and new user profiles. Existing user language choices remain unchanged.
>
> default: English (UK)

* English (UK)
* Polish

</details>

***

#### Authentication Providers (OAuth)

> Disabled providers are removed from login and sign-up and blocked from starting OAuth.

* Google
* Github
* Discord

{% hint style="info" %}
Client secrets are write-only. Leave a secret blank to keep the current value.
{% endhint %}

#### SMTP Email Delivery

> Configure the mail server used to send emails related to Cloud Storage.

* SMTP Host
* SMTP Port
* SMTP Username
* SMTP Password
* From Address `(The same as SMTP Username)`

- [ ] Use secure SMTP (TLS)

***

{% content-ref url="manage-users.md" %}
[manage-users.md](manage-users.md)
{% endcontent-ref %}

{% content-ref url="manage-share-links.md" %}
[manage-share-links.md](manage-share-links.md)
{% endcontent-ref %}

{% content-ref url="shared-access-folders.md" %}
[shared-access-folders.md](shared-access-folders.md)
{% endcontent-ref %}
