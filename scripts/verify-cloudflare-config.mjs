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
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "YCS_SESSION_SECRET",
];

for (const key of requiredSecrets) {
  if (!process.env[key]?.trim()) {
    issues.push(`Environment / Worker secret "${key}" is not currently set.`);
  }
}

if (issues.length > 0) {
  console.error("Cloudflare deployment preflight incomplete:\n");
  for (const issue of issues) {
    console.error(`- ${issue}`);
  }
  process.exit(1);
}

console.log("Cloudflare Workers configuration verified cleanly.");
