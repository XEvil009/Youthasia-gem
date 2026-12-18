import fs from "node:fs";
import path from "node:path";

const wranglerPath = path.resolve(process.cwd(), "wrangler.jsonc");
const raw = fs.readFileSync(wranglerPath, "utf8");
const stripComments = raw.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
const config = JSON.parse(stripComments);

const issues = [];

const hyperdriveList = Array.isArray(config.hyperdrive) ? config.hyperdrive : [];
const privateBinding = hyperdriveList.find((item) => item.binding === "HYPERDRIVE_PRIVATE");

if (!privateBinding || !privateBinding.id || privateBinding.id.includes("REPLACE_WITH_")) {
  issues.push(
    'wrangler.jsonc binding "HYPERDRIVE_PRIVATE" still uses placeholder "REPLACE_WITH_HYPERDRIVE_ID". Provision it with: bunx wrangler hyperdrive create ycs-supabase-private --connection-string="<SUPABASE_POSTGRES_POOLER_URL>"',
  );
}

const requiredSecrets = [
  "NEXT_PUBLIC_APP_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "YCS_SESSION_SECRET",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "TURNSTILE_SECRET_KEY",
  "RAZORPAY_KEY_ID",
  "RAZORPAY_KEY_SECRET",
  "RAZORPAY_WEBHOOK_SECRET",
  "RESEND_API_KEY",
  "YCS_EMAIL_FROM",
];

for (const key of requiredSecrets) {
  if (!process.env[key]?.trim()) {
    issues.push(`Environment / Worker secret "${key}" is not currently set.`);
  }
}

const sessionSecret = process.env.YCS_SESSION_SECRET?.trim() ?? "";
if (sessionSecret && sessionSecret.length < 32) {
  issues.push('Environment secret "YCS_SESSION_SECRET" must be at least 32 characters.');
}

if (process.env.YCS_ALLOW_DEMO_SEED?.trim().toLowerCase() === "true") {
  issues.push('"YCS_ALLOW_DEMO_SEED=true" is strictly forbidden in Cloudflare production deployments.');
}

if (process.env.YCS_ADMIN_PASSCODE?.trim()) {
  issues.push('"YCS_ADMIN_PASSCODE" must not be set in Cloudflare production deployments.');
}

if (issues.length > 0) {
  console.error("Cloudflare deployment preflight incomplete:\n");
  for (const issue of issues) {
    console.error(`- ${issue}`);
  }
  process.exit(1);
}

console.log("Cloudflare Workers configuration verified cleanly.");
