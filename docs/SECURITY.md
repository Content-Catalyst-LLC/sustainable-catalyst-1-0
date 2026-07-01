# Security Notes

This project is a public research prototype. Site owners are responsible for securing their own WordPress installations and API keys.

## Key practices

- Never commit API keys.
- Keep WordPress, themes, and plugins updated.
- Use HTTPS.
- Restrict admin access.
- Sanitize and validate all user input.
- Escape output in WordPress templates.
- Use nonces for admin forms and REST actions.
- Rate-limit AI endpoints if exposed to public users.
- Do not expose server-side secrets to the browser.

## AI endpoint security

If the plugin calls an AI provider:

- route requests server-side
- store keys in private settings
- validate permissions
- avoid sending sensitive information unless necessary
- disclose AI use to users

## Reporting issues

Use GitHub issues for non-sensitive bugs.

For security-sensitive issues, contact the repository owner privately before public disclosure.
