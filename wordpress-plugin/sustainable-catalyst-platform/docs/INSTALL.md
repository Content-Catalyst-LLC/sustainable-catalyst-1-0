# Sustainable Catalyst Platform — Install Guide

## Fast install

1. In WordPress, go to **Plugins → Add New → Upload Plugin**.
2. Upload `sustainable-catalyst-platform.zip`.
3. Activate the plugin.
4. Go to **Pages → All Pages** and publish the draft page titled **Platform**.
5. Go to **Appearance → Menus** or the Site Editor navigation area and point the top navigation item **Platform** to `/platform/`.

## Shortcodes

Use this on the Platform page:

```text
[sustainable_catalyst_platform]
```

Use this on the homepage where you want to advertise the platform and the open knowledge library:

```text
[sustainable_catalyst_platform_cta]
```

## Optional AI setup

1. Go to **Settings → Sustainable Catalyst Platform**.
2. Check **Enable AI enhancement**.
3. Add your OpenAI API key.
4. Set the model available to your account.
5. Save settings.

The plugin sends AI requests through a server-side WordPress REST endpoint. The API key is not exposed in the browser.

## Recommended launch setup

Use the Platform navigation page as the public prototype:

- Page title: `Platform`
- Page content: `[sustainable_catalyst_platform]`
- URL: `/platform/`

Homepage recommendation:

- Add a section near the top or just below the main hero using `[sustainable_catalyst_platform_cta]`.
- Keep the open knowledge library visible as the second half of the site identity.

## Production notes

This v0.1.1 prototype is suitable for public demonstration and continued iteration. Before using it for real corporate work, add:

- source citation retrieval
- saved projects
- stronger security hardening
- project-specific data upload controls
- audited calculator tests
- privacy policy language
- PDF export
- user accounts and permissions
- model logs and reproducibility records
