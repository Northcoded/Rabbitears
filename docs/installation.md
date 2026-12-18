# Installation and maintenance

Requires Docker Compose or a compatible Podman Compose implementation. The source build uses Node 22 and optionally installs Piper. Internet access is needed for the build and external media discovery.

Copy .env.example to .env if customization is needed. Run `docker compose up -d --build` from the repository. Visit http://localhost:8790/home. Check `docker compose logs -f rabbitears` and the Behind the Scenes page while channels gather.

The example binds to loopback and disables optional AI. For LAN televisions, set BIND_ADDRESS to the host's trusted LAN address and restrict port 8790 with the host firewall. Do not forward this port to the internet. Use an authenticated VPN for remote access. The household PIN is not a substitute for network authentication.

For Podman on SELinux hosts, the data bind mount may need :Z. Use the existing Arcane stack and data mount when updating an existing installation; do not create a second empty data directory by accident. Synology compatibility has not been tested.

## Updates and recovery

Stop the service before copying the entire data directory, including SQLite sidecar files and configuration. Store the backup securely. For a source-based update, record the current commit, back up data, pull the desired revision and rebuild. To restore, stop the service, preserve the failed data directory separately, restore the complete backup and start the matching application revision. Do not delete data to troubleshoot.

## Troubleshooting

Check container logs, DNS resolution from the container, outbound HTTPS, and the health endpoint at /api/health. If playback stutters, open the browser console and run rabbitPlaybackHealth() to inspect buffering and dropped frames. Try CRT off for comparison.

The commands above are proposed installation instructions; a clean runtime installation has not yet been verified.
