// Drizzle Kit configuration.
// The connection string is read from the environment at run time and is never
// committed. Set DATABASE_URL in your shell or in a gitignored .env before
// running drizzle-kit.
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set; drizzle-kit needs it to reach the database");
}

export default {
  dialect: "postgresql",
  schema: "./db/schema.ts",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
};
