import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { resolve, sep } from "node:path";

const root = process.cwd();
const standaloneDir = resolve(root, ".next/standalone");
const deployDir = resolve(root, "cpanel-deploy");

if (!deployDir.startsWith(`${root}${sep}`)) {
  throw new Error("Refusing to prepare a deployment outside the project directory.");
}

try {
  await readFile(resolve(standaloneDir, "server.js"));
} catch (error) {
  if (error?.code === "ENOENT") {
    console.error("Standalone build not found. Run `npm run build` first.");
    process.exitCode = 1;
  } else {
    throw error;
  }
}

if (process.exitCode) process.exit();

// Always start clean so deleted assets or old manifests cannot leak into a new package.
await rm(deployDir, { recursive: true, force: true });
await mkdir(deployDir, { recursive: true });
await cp(standaloneDir, deployDir, { recursive: true, force: true });
for (const name of await readdir(deployDir)) {
  if (name === ".env" || name.startsWith(".env.")) {
    await rm(resolve(deployDir, name), { recursive: true, force: true });
  }
}
await mkdir(resolve(deployDir, ".next"), { recursive: true });
await cp(resolve(root, ".next/static"), resolve(deployDir, ".next/static"), {
  recursive: true,
  force: true,
});

try {
  await cp(resolve(root, "public"), resolve(deployDir, "public"), {
    recursive: true,
    force: true,
  });
} catch (error) {
  if (error?.code !== "ENOENT") throw error;
}

// Ship the schema and migrations so cPanel can apply schema updates before serving traffic.
await cp(resolve(root, "prisma"), resolve(deployDir, "prisma"), {
  recursive: true,
  force: true,
});
await cp(resolve(root, "prisma7.config.ts"), resolve(deployDir, "prisma7.config.ts"));

// Next's standalone output carries the source package manifest, including dev-only
// postinstall hooks. Replace it with a small runtime manifest that is safe for cPanel's
// production `npm install --omit=dev` command and still exposes the migration command.
const sourcePackage = JSON.parse(await readFile(resolve(root, "package.json"), "utf8"));
const lock = JSON.parse(await readFile(resolve(root, "package-lock.json"), "utf8"));
const exactVersion = (name, fallback) => lock.packages[`node_modules/${name}`]?.version ?? fallback;
const runtimeDependencies = Object.fromEntries(
  Object.entries(sourcePackage.dependencies).map(([name, version]) => [name, exactVersion(name, version)]),
);
runtimeDependencies.dotenv = exactVersion("dotenv", sourcePackage.devDependencies.dotenv);
runtimeDependencies.prisma = exactVersion("prisma", sourcePackage.devDependencies.prisma);

const deploymentPackage = {
  name: sourcePackage.name,
  version: sourcePackage.version,
  private: true,
  engines: sourcePackage.engines,
  scripts: {
    start: "node server.js",
    postinstall: "prisma generate --config=prisma7.config.ts",
    "db:migrate": "prisma migrate deploy --config=prisma7.config.ts",
  },
  dependencies: runtimeDependencies,
};

await writeFile(resolve(deployDir, "package.json"), `${JSON.stringify(deploymentPackage, null, 2)}\n`);

console.log(`cPanel package prepared at ${deployDir}`);
console.log("Upload the contents of this directory to the cPanel application root.");
