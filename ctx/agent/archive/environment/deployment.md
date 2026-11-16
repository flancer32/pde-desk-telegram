# Telegram Deployment Preparation

- Path: `ctx/agent/archive/environment/deployment.md`
- Changed: `20261113`

The prepared `.github/workflows/live.yaml` is manually dispatched only. Do not invoke it or modify the host without separate human authorization. The target origin is `https://telegram.the.desk.pde.network/`; Telegram uses the same server as Echo with an independent application root, service, listener, origin and browser storage. The server is prepared; no application release has been deployed.

The workflow requires repository secret `PDE_PACKAGES_READ_TOKEN` for dependency access, secret `SSH_KEY`, and variables `HOST` and `SSH_HOST_FINGERPRINT`. The service name is fixed as `pde-desk-telegram.service`. Independently verify the host fingerprint; the configured listener port is 4062. It connects as `pde-desk`, requires `/home/pde-desk/tmp/deploy` owned by `pde-desk:pde-desk` with mode 700, and expects `/home/pde-desk/app/telegram/releases` to exist. It creates an independent release there, switches `/home/pde-desk/app/telegram/current`, invokes `sudo -n /usr/bin/systemctl restart` for `pde-desk-telegram.service` and checks the release endpoint at `127.0.0.2:4062`. The host must therefore have an appropriately scoped noninteractive service restart authorization, provided by its administrator. Do not change or assume Echo services or installations.

The independent service must launch the release from `current` with Node 24 and compatible `DELIVERY_HOST=127.0.0.2`, `DELIVERY_PORT=4062` matching the workflow, and `DELIVERY_ORIGIN=https://telegram.the.desk.pde.network`. Configure HTTPS reverse proxy and DNS separately for that origin. The host, service, proxy and TLS certificate have been configured; a release has not yet been deployed. The default local delivery is `127.0.0.2:4060` and must not be assumed available on the server.

CI uses `.github/workflows/ci.yaml`; local release assembly uses `.github/deployment/build-release.mjs`. The archive test exercises a controlled local release and is not deployment evidence. Record actual validation results separately; no production or real Telegram acceptance is implied.
