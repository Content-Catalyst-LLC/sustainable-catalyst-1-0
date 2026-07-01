# Sustainable Catalyst 1.0

**Sustainable Catalyst 1.0** is an open-source WordPress plugin and research prototype for AI-assisted sustainability decision support.

It helps users evaluate sustainability decisions across four pillars:

1. **Environmental** — emissions, energy, water, waste, climate, land, biodiversity, and ecological constraint.
2. **Social** — stakeholders, labor, community effects, access, equity, safety, and public value.
3. **Economic** — costs, savings, payback, incentives, risk exposure, opportunity cost, and resilience.
4. **Governance** — accountability, implementation capacity, reporting readiness, procurement, compliance context, and institutional trust.

The tool combines structured intake, calculator-backed reasoning, scenario comparison, risk review, SDG mapping, and auditable decision-brief generation.

> **Institutional principle:** AI in the toolkit, never in control.

---

## What this project is

Sustainable Catalyst 1.0 is a **public research prototype**, not a compliance product or certified ESG reporting system. It is designed to help users reason more clearly about sustainability decisions while keeping assumptions, calculations, model limits, and human judgment visible.

The project is part of [Sustainable Catalyst](https://sustainablecatalyst.com), an independent open knowledge lab built by Content Catalyst.

---

## Main features

- WordPress-native plugin
- Shortcode-based installation
- Four-pillar sustainability decision workflow
- Environmental, social, economic, and governance analysis
- Emissions calculator
- NPV/payback calculator
- Weighted four-pillar scorecard
- Scenario comparison
- Monte Carlo-style uncertainty simulation
- Risk matrix
- SDG mapping
- Model-backed decision brief generator
- Copy/export workflow
- Audit-trail section
- Optional AI enhancement through a server-side WordPress endpoint
- Site-owner customization settings

---

## Installation

### Option 1 — Upload plugin ZIP in WordPress

1. Download the plugin ZIP from this repository's `dist/` folder or release page.
2. In WordPress, go to **Plugins → Add New → Upload Plugin**.
3. Upload the ZIP.
4. Activate the plugin.
5. Add the shortcode to any page:

```text
[sustainable_catalyst_platform]
```

For a homepage promotional block, use:

```text
[sustainable_catalyst_platform_cta]
```

### Option 2 — Manual installation

1. Copy the plugin folder into:

```text
wp-content/plugins/sustainable-catalyst-platform/
```

2. Activate it in WordPress.
3. Add the shortcode to a page.

---

## Recommended WordPress placement

Use Sustainable Catalyst 1.0 as the flagship live module on a Platform page:

```text
/platform/#sustainable-catalyst-1-0
```

Suggested page order:

1. Platform hero
2. Sustainable Catalyst 1.0 live prototype
3. Architecture
4. Platform modules
5. Methodology / boundaries
6. Support / GitHub links

---

## AI setup

The plugin works without AI keys using local calculator and brief-generation logic.

To enable AI enhancement:

1. Go to **Settings → Sustainable Catalyst Platform**.
2. Enable AI enhancement.
3. Add your OpenAI API key.
4. Choose the model available to your account.
5. Save settings.

**Do not commit API keys to GitHub.** API keys belong only in your private WordPress settings or environment variables.

---

## Repository structure

```text
sustainable-catalyst-1-0/
  wordpress-plugin/
    sustainable-catalyst-platform/
      assets/
      includes/
      docs/
      sustainable-catalyst-platform.php
      readme.txt
  docs/
    INSTALL.md
    CUSTOMIZATION.md
    METHODOLOGY.md
    AI_USAGE.md
    SECURITY.md
    ROADMAP.md
  examples/
    sample-briefs/
    screenshots/
  dist/
    sustainable-catalyst-platform.zip
  README.md
  CHANGELOG.md
  LICENSE
```

---

## Customization overview

Site owners can customize:

- Organization name
- Platform title
- Intro copy
- Accent color
- Disclosure text
- Report footer
- AI enablement
- AI model name
- Enabled calculator modules
- Default sector
- Default location
- Methodology text
- Links to GitHub, support, methodology, and contact pages

See [`docs/CUSTOMIZATION.md`](docs/CUSTOMIZATION.md).

---

## Use cases

Sustainable Catalyst 1.0 can support early-stage analysis for questions such as:

- Should a company electrify part of its fleet?
- How should a building retrofit be evaluated across cost, emissions, tenants, and governance?
- What sustainability tradeoffs exist in supplier selection?
- How can a project be evaluated across environmental, social, economic, and governance dimensions?
- What assumptions and uncertainties should be visible before a decision is made?

---

## Boundaries

This project is educational and research-oriented. It does **not**:

- certify ESG compliance
- replace legal, financial, engineering, scientific, medical, or sustainability advice
- guarantee outcomes
- provide investment advice
- provide audit assurance
- remove the need for human judgment

---

## License

MIT License. See [`LICENSE`](LICENSE).

---

## Built by

**Content Catalyst LLC**  
Website: https://sustainablecatalyst.com  
GitHub: https://github.com/Content-Catalyst-LLC
