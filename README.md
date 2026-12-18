# Rabbit Ears

Turn on the TV and find something already playing. Rabbit Ears is a self-hosted retro cable box for households that miss channel surfing, scheduled cartoons and the atmosphere of old television.

![Made by Northkind](https://raw.githubusercontent.com/Northkind/brand/main/badges/made-by-northkind.svg)

## What you can do

- Tune into synchronized channels: every household screen joins the same moment in a broadcast.
- Browse a programme guide, change channels with a phone remote, keyboard or controller, and return to live TV.
- Build weekly programming blocks, add commercial breaks and revisit tapes in the virtual video store.
- Customize the CRT appearance, station marks and household profiles.
- Optionally use local Ollama for programme metadata and Piper for announcements.

## Quick start

Docker with Compose, or Node.js 22.13 or newer. Build from this checkout to avoid relying on a registry image that may have moved.

```sh
git clone https://github.com/Northkind/Rabbitears.git
cd Rabbitears
docker compose up -d --build
```

Open http://localhost:8790/home on the host. Allow time for the first channel discovery. For other household devices, follow [installation and network guidance](docs/installation.md).

## Data and privacy

Rabbit Ears stores configuration and application data locally. Media and metadata requests can reach external providers; optional AI processing uses your configured Ollama endpoint. The household PIN is not internet-facing authentication. Keep the service on a trusted network.

Use only recordings you are authorized to access. Rabbit Ears does not host the source recordings.

## Documentation

- [Installation, updates and recovery](docs/installation.md)
- [Detailed configuration, controls and API reference](docs/reference.md)
- [Security and privacy](SECURITY.md)
- [Contribution guidance](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)

## Project

Built with AI assistance. Report ordinary bugs through [GitHub Issues](https://github.com/Northkind/Rabbitears/issues); do not post sensitive information there. See the security policy for reporting limitations.

---

<p align="center">
  <a href="https://github.com/Northkind">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Northkind/brand/main/logos/northkind-light.svg">
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/Northkind/brand/main/logos/northkind-dark.svg">
      <img src="https://raw.githubusercontent.com/Northkind/brand/main/logos/northkind.png" width="200" alt="Made by Northkind">
    </picture>
  </a>
  <br>
  Making your homelab feel like home.
  <br>
  <a href="https://github.com/Northkind?tab=repositories">Explore more Northkind projects</a>
</p>
