# Termux Setup

This scaffold is intended to be initialized from Termux on Android. No desktop computer is required.

## 1. Install prerequisites

Update Termux packages, then install Git, Node.js, and Bun.

Check:
```bash
node --version
git --version
bun --version
```

Node.js must satisfy the `engines.node` requirement in `package.json`.

## 2. Extract the project

Place `ycs-platform-foundation.zip` in your Termux-accessible storage, then:

```bash
termux-setup-storage
cd ~/storage/downloads
unzip ycs-platform-foundation.zip
cd ycs-platform
```

If you extracted it elsewhere, change to that directory instead.

## 3. Install dependencies

```bash
bun install --frozen-lockfile
```

Dependencies are locked in `bun.lock` so installs remain reproducible across local workstations and CI.

## 4. Configure local environment

```bash
cp .env.example .env.local
```

Do not paste secrets into chat or commit `.env.local`.

## 5. Run checks

```bash
bun run lint
bun run typecheck
bun run test
bun run build
```

## 6. Start local development

```bash
bun run dev
```

Open `http://localhost:3000` in a browser on the same device.

## Termux notes

- Android background process management and memory limits can affect long builds.
- Keep the project in Termux's private home directory for better filesystem performance; use shared storage mainly for importing/exporting archives.
- Do not install dependencies with `sudo`; Termux does not use a conventional Linux sudo workflow.
- Browser E2E testing may require additional Playwright browser/runtime setup and may be better run in CI. It is configured but not claimed to work on Android until verified.
