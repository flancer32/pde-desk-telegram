# Telegram Deployment Preparation

- Path: `ctx/docs/environment/deployment.md`
- Changed: `20261113`

The prepared `.github/workflows/live.yaml` is manually dispatched only. Do not invoke it or modify the host without separate human authorization. The target origin is `https://telegram.the.desk.pde.network/`; Telegram uses the same server as Echo with an independent application root, service, listener, origin and browser storage.

The workflow requires repository secrets `PDE_PACKAGES_READ_TOKEN` and `SSH_KEY`, plus variables `HOST` and `SSH_HOST_FINGERPRINT`. The host service is fixed as `pde-desk-telegram.service`; the application listener is read from the active release `.env` and must remain `127.0.0.2:4062`. The workflow verifies the active service, release endpoint, rollback target and required configuration before creating a release. It connects as `pde-desk`, requires `/home/pde-desk/tmp/deploy` owned by `pde-desk:pde-desk` with mode 700, and expects `/home/pde-desk/app/telegram/releases` to exist. It creates an independent release there, switches `/home/pde-desk/app/telegram/current`, invokes `sudo -n /usr/bin/systemctl restart pde-desk-telegram.service` and checks the release endpoint. The host must therefore have an appropriately scoped noninteractive service restart authorization, provided by its administrator. Do not change or assume Echo services or installations.

For each release, the workflow copies the active release `.env` as a private file and does not print or otherwise expose its contents. This preserves the effective application configuration, including trusted Office origins and any future settings; the preflight checks the required host, port, template engine and currently verified origin. Keep application configuration in `.env`, not GitHub Action variables. The independent service launches the release from `current` with Node 24. Configure HTTPS reverse proxy and DNS separately for the target origin. The default local listener is `127.0.0.2:4060` and must not be assumed available on the server.

CI uses `.github/workflows/ci.yaml`; local release assembly uses `.github/deployment/build-release.mjs`. The archive test exercises a controlled local release and is not deployment evidence. Record actual validation results separately; no production or real Telegram acceptance is implied.
