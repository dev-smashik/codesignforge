#!/usr/bin/env node
/**
 * One-off legacy image migration: converts stored JPEG/PNG assets to WebP.
 *
 *   node scripts/convert-legacy-images.mjs                         # dry run (default)
 *   node scripts/convert-legacy-images.mjs --backup [--backup-dir DIR]
 *   node scripts/convert-legacy-images.mjs --verify-backup <file>
 *   node scripts/convert-legacy-images.mjs --apply --backup-file <file>
 *   node scripts/convert-legacy-images.mjs --rollback <file>       # dry run
 *   node scripts/convert-legacy-images.mjs --rollback <file> --apply
 *
 * Never runs at application startup or during deployment. Each row is updated
 * atomically and only after conversion + validation succeed; already-converted
 * rows are skipped, so an interrupted run can be resumed safely.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import "dotenv/config";
import sharp from "sharp";
import pg from "pg";

const MAX_DIMENSION = 2560;
const MAX_PIXELS = 100_000_000;
const JPEG_QUALITY = 85;
const PNG_QUALITY = 90;
const LEGACY_TYPES = ["image/jpeg", "image/png"];
const BACKUP_KIND = "codesignforge-image-backup";

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const option = (flag) => {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
};

const sha256 = (buffer) => crypto.createHash("sha256").update(buffer).digest("hex");
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

function client() {
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DIRECT_URL or DATABASE_URL must be set.");
  return new pg.Client({ connectionString, connectionTimeoutMillis: 20_000 });
}

function decode(bytes) {
  return sharp(bytes, { limitInputPixels: MAX_PIXELS });
}

/** Plans the conversion for one row without writing anything. */
async function planConversion(row) {
  const input = Buffer.from(row.data);
  const meta = await decode(input).metadata();
  const expectedFormat = row.mimeType === "image/jpeg" ? "jpeg" : "png";
  if (meta.format !== expectedFormat) throw new Error(`stored type ${row.mimeType} but decoded ${meta.format}`);
  const hasAlpha = Boolean(meta.hasAlpha);
  const sourceWidth = meta.width ?? 0;
  const sourceHeight = meta.height ?? 0;
  if (!sourceWidth || !sourceHeight) throw new Error("missing dimensions");

  // An alpha channel can be fully opaque; only real transparency must survive.
  let sourceTransparency = false;
  if (hasAlpha) {
    const alpha = (await decode(input).stats()).channels[3];
    sourceTransparency = Boolean(alpha && alpha.min < 255);
  }

  const pipeline = () => decode(input)
    .rotate()
    .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: "inside", withoutEnlargement: true });

  let output;
  let mode;
  if (expectedFormat === "png") {
    // Evaluate lossless for graphics where the size penalty is modest.
    const lossy = await pipeline().webp({ quality: PNG_QUALITY }).toBuffer();
    const lossless = await pipeline().webp({ lossless: true, effort: 4 }).toBuffer();
    if (lossless.length <= lossy.length * 1.3 && lossless.length <= 1_000_000) {
      output = lossless;
      mode = "lossless";
    } else {
      output = lossy;
      mode = `q${PNG_QUALITY}`;
    }
  } else {
    output = await pipeline().webp({ quality: JPEG_QUALITY }).toBuffer();
    mode = `q${JPEG_QUALITY}`;
  }

  // Validate the produced file fully before it can be stored.
  const outMeta = await decode(output).metadata();
  if (outMeta.format !== "webp") throw new Error(`output is ${outMeta.format}, expected webp`);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(sourceWidth, sourceHeight));
  const expectedWidth = Math.round(sourceWidth * scale);
  const expectedHeight = Math.round(sourceHeight * scale);
  if (Math.abs((outMeta.width ?? 0) - expectedWidth) > 1 || Math.abs((outMeta.height ?? 0) - expectedHeight) > 1) {
    throw new Error(`unexpected dimensions ${outMeta.width}x${outMeta.height}, expected ~${expectedWidth}x${expectedHeight}`);
  }
  const outStats = await decode(output).stats(); // full decode: proves the file is not corrupt
  if (sourceTransparency) {
    const alpha = outStats.channels[3];
    if (!alpha || alpha.min >= 255) throw new Error("transparency was lost");
  }

  if (output.length >= input.length) return { skip: `WebP would not be smaller (${kb(output.length)} >= ${kb(input.length)})` };

  const baseName = row.fileName.replace(/\.[^.]+$/, "").slice(0, 100) || "image";
  return {
    id: row.id,
    fileName: row.fileName,
    nextFileName: `${baseName}.webp`,
    mimeType: row.mimeType,
    mode,
    hasAlpha,
    sourceTransparency,
    sourceWidth,
    sourceHeight,
    width: outMeta.width,
    height: outMeta.height,
    sourceBytes: input.length,
    outputBytes: output.length,
    output,
  };
}

async function legacyRows(db) {
  return (await db.query(
    `select id, "fileName", "mimeType", "createdAt", data from image_assets
     where "mimeType" = any($1) order by octet_length(data) desc`,
    [LEGACY_TYPES],
  )).rows;
}

async function dryRun() {
  const db = client();
  await db.connect();
  try {
    const rows = await legacyRows(db);
    console.log(`Dry run - ${rows.length} legacy image(s). Nothing is written.\n`);
    let sourceTotal = 0;
    let outputTotal = 0;
    const skipped = [];
    for (const row of rows) {
      try {
        const plan = await planConversion(row);
        if (plan.skip) { skipped.push(`${row.id} ${row.fileName}: ${plan.skip}`); continue; }
        sourceTotal += plan.sourceBytes;
        outputTotal += plan.outputBytes;
        console.log(
          `${plan.id}  ${plan.fileName.slice(0, 34).padEnd(34)} ${plan.mimeType.padEnd(10)} -> webp ${plan.mode.padEnd(8)} ` +
          `${kb(plan.sourceBytes).padStart(10)} -> ${kb(plan.outputBytes).padStart(9)}  ` +
          `${plan.sourceWidth}x${plan.sourceHeight} -> ${plan.width}x${plan.height}  alpha=${plan.sourceTransparency ? "transparent" : plan.hasAlpha ? "opaque-channel" : "no"}`,
        );
      } catch (error) {
        skipped.push(`${row.id} ${row.fileName}: ${error.message}`);
      }
    }
    console.log(`\nTotal: ${kb(sourceTotal)} -> ${kb(outputTotal)} (${(100 - (outputTotal / Math.max(sourceTotal, 1)) * 100).toFixed(1)}% smaller)`);
    if (skipped.length) {
      console.log(`\nSkipped (${skipped.length}):`);
      for (const item of skipped) console.log(`  - ${item}`);
    }
  } finally {
    await db.end();
  }
}

async function createBackup() {
  const dir = option("--backup-dir") || path.join(os.homedir(), "codesignforge-backups");
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = path.join(dir, `image-assets-backup-${stamp}.jsonl`);
  const db = client();
  await db.connect();
  try {
    const rows = await legacyRows(db);
    const stream = fs.createWriteStream(file, { flags: "wx" });
    const write = (line) => new Promise((resolve, reject) => stream.write(`${line}\n`, (error) => error ? reject(error) : resolve()));
    await write(JSON.stringify({ kind: BACKUP_KIND, version: 1, createdAt: new Date().toISOString(), records: rows.length }));
    for (const row of rows) {
      const data = Buffer.from(row.data);
      await write(JSON.stringify({ id: row.id, fileName: row.fileName, mimeType: row.mimeType, createdAt: row.createdAt, bytes: data.length, sha256: sha256(data), data: data.toString("base64") }));
    }
    await write(JSON.stringify({ kind: `${BACKUP_KIND}-end`, records: rows.length }));
    await new Promise((resolve, reject) => stream.end((error) => error ? reject(error) : resolve()));
    const fileHash = sha256(fs.readFileSync(file));
    console.log(`Backup written: ${file}`);
    console.log(`Records: ${rows.length} | File SHA-256: ${fileHash}`);
    console.log(`Verify with: node scripts/convert-legacy-images.mjs --verify-backup "${file}"`);
  } finally {
    await db.end();
  }
}

async function readBackup(file) {
  const records = [];
  let header = null;
  let footer = null;
  const lines = readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity });
  for await (const line of lines) {
    if (!line.trim()) continue;
    const parsed = JSON.parse(line);
    if (parsed.kind === BACKUP_KIND) header = parsed;
    else if (parsed.kind === `${BACKUP_KIND}-end`) footer = parsed;
    else records.push(parsed);
  }
  if (!header || !footer) throw new Error("backup is missing its header or footer");
  if (header.records !== records.length || footer.records !== records.length) throw new Error("backup record count does not match the manifest");
  const ids = new Set();
  for (const record of records) {
    const data = Buffer.from(record.data, "base64");
    if (data.length !== record.bytes) throw new Error(`${record.id}: byte count mismatch`);
    if (sha256(data) !== record.sha256) throw new Error(`${record.id}: checksum mismatch`);
    if (ids.has(record.id)) throw new Error(`${record.id}: duplicate id in backup`);
    ids.add(record.id);
  }
  return { header, footer, records };
}

async function verifyBackup(file) {
  const { records } = await readBackup(file);
  console.log(`Backup parsed and ${records.length} record checksum(s) verified.`);

  const db = client();
  await db.connect();
  try {
    // Confirm the backup still matches the live rows (nothing changed since).
    let mismatched = 0;
    for (const record of records) {
      const row = (await db.query('select md5(data) as hash from image_assets where id = $1', [record.id])).rows[0];
      if (!row) { mismatched += 1; console.log(`  ! ${record.id} no longer exists`); continue; }
      if (row.hash !== crypto.createHash("md5").update(Buffer.from(record.data, "base64")).digest("hex")) { mismatched += 1; console.log(`  ! ${record.id} differs from the live row`); }
    }
    if (mismatched) throw new Error(`${mismatched} backup record(s) do not match the database`);

    // Recoverability check: restore into a TEMP table inside a transaction and roll back.
    await db.query("begin");
    try {
      await db.query("create temp table backup_restore (like image_assets including defaults) on commit drop");
      for (const record of records) {
        await db.query(
          'insert into backup_restore (id, "fileName", "mimeType", data, "createdAt") values ($1,$2,$3,$4,$5)',
          [record.id, record.fileName, record.mimeType, Buffer.from(record.data, "base64"), record.createdAt],
        );
      }
      const check = (await db.query('select count(*)::int as n, sum(octet_length(data))::bigint as bytes from backup_restore')).rows[0];
      let hashesOk = true;
      for (const record of records) {
        const row = (await db.query('select md5(data) as hash from backup_restore where id = $1', [record.id])).rows[0];
        if (row?.hash !== crypto.createHash("md5").update(Buffer.from(record.data, "base64")).digest("hex")) { hashesOk = false; break; }
      }
      if (check.n !== records.length || !hashesOk) throw new Error("temp-table restore verification failed");
      console.log(`Recoverability check passed: ${check.n} row(s), ${kb(Number(check.bytes))} restored into a temporary table.`);
    } finally {
      await db.query("rollback");
    }
    console.log("Backup verified and recoverable. The transaction was rolled back; nothing was stored.");
  } finally {
    await db.end();
  }
}

async function apply(file) {
  const { records } = await readBackup(file);
  console.log(`Verifying backup against the live database first…`);
  await verifyBackupQuiet(file);
  const db = client();
  await db.connect();
  let converted = 0;
  let skipped = 0;
  let failed = 0;
  let beforeBytes = 0;
  let afterBytes = 0;
  try {
    const sourceRows = await legacyRows(db);
    console.log(`Applying - ${sourceRows.length} legacy row(s) remain. Backup contains ${records.length}.\n`);
    for (const row of sourceRows) {
      const backup = records.find((record) => record.id === row.id);
      if (!backup) { console.log(`  ! ${row.id} is not in the backup - skipped`); skipped += 1; continue; }
      const currentData = Buffer.from(row.data);
      if (sha256(currentData) !== backup.sha256) { console.log(`  ! ${row.id} changed since the backup - skipped`); skipped += 1; continue; }
      try {
        const plan = await planConversion(row);
        if (plan.skip) { console.log(`  - ${row.id}: ${plan.skip}`); skipped += 1; continue; }
        const updated = await db.query(
          'update image_assets set data = $1, "mimeType" = $2, "fileName" = $3 where id = $4 and "mimeType" = any($5)',
          [plan.output, "image/webp", plan.nextFileName, row.id, LEGACY_TYPES],
        );
        if (updated.rowCount !== 1) { console.log(`  ! ${row.id} was changed concurrently - skipped`); skipped += 1; continue; }
        converted += 1;
        beforeBytes += plan.sourceBytes;
        afterBytes += plan.outputBytes;
        console.log(`  ✓ ${row.id} ${plan.fileName} -> ${plan.nextFileName} ${kb(plan.sourceBytes)} -> ${kb(plan.outputBytes)} (${plan.mode})`);
      } catch (error) {
        failed += 1;
        console.log(`  ✗ ${row.id}: ${error.message}`);
      }
    }
  } finally {
    await db.end();
  }
  console.log(`\nConverted: ${converted} | Skipped: ${skipped} | Failed: ${failed}`);
  console.log(`Bytes: ${kb(beforeBytes)} -> ${kb(afterBytes)}`);
  if (failed) process.exitCode = 1;
}

async function verifyBackupQuiet(file) {
  const { records } = await readBackup(file);
  const db = client();
  await db.connect();
  try {
    for (const record of records) {
      const row = (await db.query('select data from image_assets where id = $1', [record.id])).rows[0];
      if (!row) throw new Error(`${record.id} no longer exists`);
      if (sha256(Buffer.from(row.data)) !== record.sha256) throw new Error(`${record.id} differs from the backup`);
    }
  } finally {
    await db.end();
  }
  console.log(`Backup matches ${records.length} live record(s).`);
}

async function rollback(file) {
  const { records } = await readBackup(file);
  const applyNow = has("--apply");
  const db = client();
  await db.connect();
  try {
    let restored = 0;
    for (const record of records) {
      const row = (await db.query('select md5(data) as hash, "mimeType", "fileName" from image_assets where id = $1', [record.id])).rows[0];
      if (!row) { console.log(`  ! ${record.id} no longer exists - skipped`); continue; }
      if (row.hash === crypto.createHash("md5").update(Buffer.from(record.data, "base64")).digest("hex")) continue; // already original
      // Only touch rows that still look like this migration's output, so a
      // later legitimate re-upload is never overwritten.
      const migratedName = `${record.fileName.replace(/\.[^.]+$/, "")}.webp`;
      if (row.mimeType !== "image/webp" || row.fileName !== migratedName) {
        console.log(`  ! ${record.id} was modified after the migration (${row.fileName}, ${row.mimeType}) - skipped`);
        continue;
      }
      if (!applyNow) { console.log(`  would restore ${record.id} ${row.fileName} (${row.mimeType}) -> ${record.fileName} (${record.mimeType})`); continue; }
      await db.query(
        'update image_assets set data = $1, "mimeType" = $2, "fileName" = $3 where id = $4 and "mimeType" = $5 and "fileName" = $6',
        [Buffer.from(record.data, "base64"), record.mimeType, record.fileName, record.id, "image/webp", migratedName],
      );
      restored += 1;
    }
    console.log(applyNow ? `Rollback restored ${restored} row(s).` : "Rollback dry run - nothing written. Add --apply to restore.");
  } finally {
    await db.end();
  }
}

/**
 * Exercises the real rollback path on one record inside a transaction that is
 * always rolled back, so the guard and the restore UPDATE are proven without
 * changing production data.
 */
async function validateRollback(file) {
  const { records } = await readBackup(file);
  const record = records[0];
  const db = client();
  await db.connect();
  try {
    await db.query("begin");
    const row = (await db.query('select id, "fileName", "mimeType", data from image_assets where id = $1', [record.id])).rows[0];
    if (!row) throw new Error("record missing");
    const plan = await planConversion(row);
    if (plan.skip) throw new Error(plan.skip);
    await db.query('update image_assets set data = $1, "mimeType" = $2, "fileName" = $3 where id = $4', [plan.output, "image/webp", plan.nextFileName, record.id]);

    const migratedName = `${record.fileName.replace(/\.[^.]+$/, "")}.webp`;
    const current = (await db.query('select "mimeType", "fileName" from image_assets where id = $1', [record.id])).rows[0];
    if (current.mimeType !== "image/webp" || current.fileName !== migratedName) throw new Error("converted row does not match the rollback guard");
    await db.query(
      'update image_assets set data = $1, "mimeType" = $2, "fileName" = $3 where id = $4 and "mimeType" = $5 and "fileName" = $6',
      [Buffer.from(record.data, "base64"), record.mimeType, record.fileName, record.id, "image/webp", migratedName],
    );
    const after = (await db.query('select md5(data) as hash from image_assets where id = $1', [record.id])).rows[0];
    const expected = crypto.createHash("md5").update(Buffer.from(record.data, "base64")).digest("hex");
    if (after.hash !== expected) throw new Error("rollback did not restore the original bytes");
    console.log(`Rollback simulation passed for ${record.id} (${record.fileName}): converted to WebP, then restored byte-for-byte.`);
  } finally {
    await db.query("rollback");
    await db.end();
    console.log("Transaction rolled back - production data is unchanged.");
  }
}

async function main() {
  const backupFile = option("--backup-file") ?? option("--rollback");
  if (has("--validate-rollback")) return validateRollback(args[args.indexOf("--validate-rollback") + 1]);
  if (has("--verify-backup")) return verifyBackup(args[args.indexOf("--verify-backup") + 1]);
  if (has("--backup")) return createBackup();
  if (has("--rollback")) return rollback(backupFile);
  if (has("--apply")) {
    if (!backupFile) throw new Error("--apply requires --backup-file <file> created by --backup.");
    return apply(backupFile);
  }
  return dryRun();
}

main().catch((error) => { console.error("MIGRATION ERROR:", error.message); process.exit(1); });
