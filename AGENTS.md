# Agent contract

- The site is static. Runtime fetches are limited to the static data file and the public GitHub issues endpoint.
- Read data from the local `data/` directory at build time only.
- Public data only: no secrets, private wiki issues, or binary records.
- Never edit data outside a pull request.
- Keep the build deterministic.
