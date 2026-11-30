import "dotenv/config";
import { defineConfig, env } from "prisma/config";

const configuredDatasourceUrl = process.env.VERCEL
  ? process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "postgresql://localhost:5432/postgres"
  : env("DIRECT_URL");

const datasourceUrl = new URL(configuredDatasourceUrl);
const sslMode = datasourceUrl.searchParams.get("sslmode")?.toLowerCase();
if (sslMode === "prefer" || sslMode === "require" || sslMode === "verify-ca") {
  datasourceUrl.searchParams.set("sslmode", "verify-full");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: datasourceUrl.toString(),
  },
});
