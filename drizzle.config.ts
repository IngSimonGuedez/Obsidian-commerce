import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/shared/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      "postgresql://obsidian_user:obsidian_local_dev_password@localhost:5432/obsidian_commerce",
  },
  strict: true,
  verbose: true,
});
