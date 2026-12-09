# Termux Setup

This scaffold is intended to be initialized from Termux on Android. No desktop computer is required.

## 1. Install prerequisites

Update Termux packages, then install Git, Node.js and pnpm using the current Termux package repositories and pnpm's official installation guidance.

Check:
```bash
node --version
npm --version
git --version
pnpm --version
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

## 3. Install dependencies and create the lockfile

```bash
pnpm install
```

This resolves the package manifest's `latest` tags and creates `pnpm-lock.yaml`. Review the resolved versions, then commit the lockfile so subsequent installs are reproducible.

## 4. Configure local environment

```bash
cp .env.example .env.local
```

The scaffold does not require live provider credentials to render its placeholder homepage. Do not paste secrets into chat or commit `.env.local`.

## 5. Run checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## 6. Start local development

```bash
pnpm dev
```

Open `http://localhost:3000` in a browser on the same device.

## Termux notes

- Android background process management and memory limits can affect long builds.
- Keep the project in Termux's private home directory for better filesystem performance; use shared storage mainly for importing/exporting archives.
- Do not install dependencies with `sudo`; Termux does not use a conventional Linux sudo workflow.
- Browser E2E testing may require additional Playwright browser/runtime setup and may be better run in CI. It is configured but not claimed to work on Android until verified.
