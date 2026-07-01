# Installation Guide

This guide explains how to install Sustainable Catalyst 1.0 on a WordPress site.

## Requirements

- WordPress installation
- Administrator access
- Modern browser
- Optional: OpenAI API key for AI-enhanced brief generation

The plugin's local calculators and local decision-brief logic work without an AI key.

---

## Install from ZIP

1. Download the plugin ZIP.
2. In WordPress, open **Plugins → Add New → Upload Plugin**.
3. Upload the ZIP.
4. Activate the plugin.
5. Go to the page where the platform should appear.
6. Add this shortcode:

```text
[sustainable_catalyst_platform]
```

7. Publish or update the page.

---

## Homepage CTA shortcode

To advertise the platform on a homepage or landing page, use:

```text
[sustainable_catalyst_platform_cta]
```

---

## Recommended page structure

For a serious public implementation, create or update a page named **Platform**.

Suggested URL:

```text
/platform/
```

Suggested section order:

1. Hero: Platform overview
2. Sustainable Catalyst 1.0 live prototype
3. Architecture
4. Platform modules
5. Methodology
6. Roadmap
7. Boundaries and disclaimers

---

## AI configuration

If AI enhancement is available in the plugin build:

1. Go to **Settings → Sustainable Catalyst Platform**.
2. Enable AI enhancement.
3. Add your API key.
4. Set the model name.
5. Save.

Never paste the API key into page HTML, JavaScript, GitHub, or public documentation.
