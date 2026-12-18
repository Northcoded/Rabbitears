# Security and privacy

Rabbit Ears is intended for a trusted household network. Do not expose its HTTP API directly to the internet. The grown-ups PIN protects selected household settings; it is not comprehensive authentication or authorization. Use a trusted VPN or an authenticated reverse proxy and firewall.

Persistent data may include household profiles, configuration, viewing progress, ratings, station caches, SQLite records, screen names and generated announcer audio. Protect backups and configuration files. External requests can include media queries, programme metadata, weather location and browser media requests. Optional Ollama processing sends prompts to the configured endpoint. Review that endpoint before enabling AI. No independent telemetry or credential audit has yet been completed.

## Reporting

A private reporting route has not yet been confirmed. Do not disclose vulnerabilities, credentials or household data in public issues. A maintainer must establish and verify a private reporting route before launch.
