import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations need a direct (non-pooled) connection; Vercel's Neon integration provides it as DATABASE_URL_UNPOOLED.
    url: process.env.DATABASE_URL_UNPOOLED || env("DATABASE_URL"),
  },
});
