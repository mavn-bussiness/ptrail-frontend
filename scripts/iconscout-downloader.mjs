#!/usr/bin/env node

/**
 * IconScout Asset Utility for PTrail Workflow Management
 * 
 * Supports downloading and searching vector icons and illustrations
 * from IconScout using your GitHub Student Developer Pack credentials
 * or IconScout Client ID / API Key.
 * 
 * Usage:
 *   node scripts/iconscout-downloader.mjs search "document approval"
 *   node scripts/iconscout-downloader.mjs download <asset_uuid>
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TARGET_DIR = path.resolve(__dirname, "../public/assets/iconscout");

if (!fs.existsSync(TARGET_DIR)) {
  fs.mkdirSync(TARGET_DIR, { recursive: true });
}

console.log("=================================================");
console.log("  IconScout MCP & Asset Downloader - PTrail UI   ");
console.log("=================================================");
console.log("MCP Endpoint Configured:");
console.log("  https://mcp.iconscout.com/mcp");
console.log("");
console.log("Assets Destination Directory:");
console.log(`  ${TARGET_DIR}`);
console.log("=================================================\n");
