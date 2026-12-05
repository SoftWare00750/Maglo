#!/usr/bin/env node
/**
 * Maglo – Appwrite backend setup
 *
 * Creates (idempotently) everything the Maglo frontend expects:
 *   - Database            (id: "maglo")
 *   - Collection          (id: "invoices") with all attributes
 *   - Index on userId     (required by Query.equal("userId", ...))
 *   - Permissions         (Users can create; Document security ON so owners
 *                          get access only to their own invoices)
 *   - Web platform(s)     (so the browser is allowed to call Appwrite)
 *
 * Usage:
 *   APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1 \
 *   APPWRITE_PROJECT_ID=xxxx \
 *   APPWRITE_API_KEY=standard_xxx \
 *   WEB_HOSTNAMES=localhost,maglo-three.vercel.app \
 *   node setup.mjs
 */
import { Client, Databases, Project, Permission, Role, DatabasesIndexType } from "node-appwrite";
import { existsSync, writeFileSync } from "node:fs";

const {
  APPWRITE_ENDPOINT = "https://cloud.appwrite.io/v1",
  APPWRITE_PROJECT_ID,
  APPWRITE_API_KEY,
  WEB_HOSTNAMES = "localhost",
  DATABASE_ID = "maglo",
  COLLECTION_ID = "invoices",
} = process.env;

if (!APPWRITE_PROJECT_ID || !APPWRITE_API_KEY) {
  console.error("Missing APPWRITE_PROJECT_ID or APPWRITE_API_KEY. See the usage notes at the top of setup.mjs.");
  process.exit(1);
}

const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID)
  .setKey(APPWRITE_API_KEY);

const databases = new Databases(client);
const project = new Project(client);

// Run a step; treat "already exists" (409) as success so the script can be re-run.
async function step(label, fn) {
  try {
    await fn();
    console.log(`  ✓ ${label}`);
    return true;
  } catch (err) {
    if (err?.code === 409) {
      console.log(`  • ${label} (already exists)`);
      return true;
    }
    console.error(`  ✗ ${label}: ${err?.message || err}`);
    return false;
  }
}

const db = { databaseId: DATABASE_ID, collectionId: COLLECTION_ID };

// [key, type, size|null, required]
const ATTRIBUTES = [
  ["userId", "string", 64, true],
  ["clientName", "string", 255, true],
  ["clientEmail", "email", null, true],
  ["clientAddress", "string", 500, false], // sent by the create-invoice form
  ["clientAvatar", "string", 10, false],
  ["amount", "float", null, true],
  ["vat", "float", null, true],
  ["vatAmount", "float", null, true],
  ["total", "float", null, true],
  ["dueDate", "string", 50, true],
  ["issuedDate", "string", 50, true],
  ["status", "string", 20, true],
  ["invoiceNumber", "string", 50, true],
  ["items", "string", 100000, false], // JSON array of line items
];

async function waitForAttributes(timeoutMs = 120000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const { attributes } = await databases.listAttributes(db);
    const failed = attributes.filter((a) => a.status === "failed");
    if (failed.length) throw new Error(`Attributes failed: ${failed.map((a) => a.key).join(", ")}`);
    if (attributes.length >= ATTRIBUTES.length && attributes.every((a) => a.status === "available")) return;
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error("Timed out waiting for attributes to become available");
}

let ok = true;

console.log("\n1/4  Database");
ok = (await step(`database "${DATABASE_ID}"`, () =>
  databases.create({ databaseId: DATABASE_ID, name: "Maglo" })
)) && ok;

console.log("\n2/4  Collection + permissions");
ok = (await step(`collection "${COLLECTION_ID}" (Users: create, document security on)`, () =>
  databases.createCollection({
    databaseId: DATABASE_ID,
    collectionId: COLLECTION_ID,
    name: "Invoices",
    permissions: [Permission.create(Role.users())],
    documentSecurity: true,
  })
)) && ok;

console.log("\n3/4  Attributes + index");
for (const [key, type, size, required] of ATTRIBUTES) {
  ok = (await step(`attribute ${key} (${type}${required ? ", required" : ""})`, () => {
    if (type === "string") return databases.createStringAttribute({ ...db, key, size, required });
    if (type === "email") return databases.createEmailAttribute({ ...db, key, required });
    if (type === "float") return databases.createFloatAttribute({ ...db, key, required });
  })) && ok;
}

try {
  process.stdout.write("  … waiting for attributes to become available\n");
  await waitForAttributes();
  console.log("  ✓ all attributes available");
  ok = (await step("index idx_userId", () =>
    databases.createIndex({
      ...db,
      key: "idx_userId",
      type: DatabasesIndexType.Key,
      attributes: ["userId"],
    })
  )) && ok;
} catch (err) {
  console.error(`  ✗ ${err.message}`);
  ok = false;
}

console.log("\n4/4  Web platforms");
const hosts = WEB_HOSTNAMES.split(",").map((h) => h.trim()).filter(Boolean);
for (const host of hosts) {
  const platformId = host.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 36);
  const done = await step(`web platform ${host}`, () =>
    project.createWebPlatform({ platformId, name: host, hostname: host })
  );
  if (!done) {
    console.log(`    → Add it manually: Console → Overview → Add platform → Web → "${host}"`);
  }
}

const env = [
  `NEXT_PUBLIC_APPWRITE_ENDPOINT=${APPWRITE_ENDPOINT}`,
  `NEXT_PUBLIC_APPWRITE_PROJECT_ID=${APPWRITE_PROJECT_ID}`,
  `NEXT_PUBLIC_APPWRITE_DATABASE_ID=${DATABASE_ID}`,
  `NEXT_PUBLIC_APPWRITE_INVOICES_COLLECTION_ID=${COLLECTION_ID}`,
].join("\n");

console.log("\nEnvironment variables for the frontend:\n");
console.log(env + "\n");

const envPath = ".env.local.generated";
if (!existsSync(envPath)) {
  writeFileSync(envPath, env + "\n");
  console.log(`Also saved to ${envPath} (copy it to maglo/.env.local).`);
}

console.log(ok ? "\nDone ✅" : "\nFinished with errors ⚠️  – see ✗ lines above.");
process.exit(ok ? 0 : 1);
