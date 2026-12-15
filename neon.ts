import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  // Declare your Neon services here
  preview: {
    realtime: {
      // Vercel preview deployments use a fresh *.vercel.app origin on every
      // commit, so browsers from any origin are allowed to subscribe. The
      // only browser-accessible query is the sealed, read-only, public content
      // query; all writes still require the admin session on our own API.
      allowedOrigins: ["*"],
    },
  },
  auth: false,
  // Branch policy: per-branch tuning
  branch: (branch) => {
    if (branch.isDefault) {
      // Default branch: no overrides, uses project defaults
      return {};
    }
    if (!branch.exists) {
      // New non-default branches: auto-expire
      // Run `neon checkout <name>` to create a new branch with these settings
      return { ttl: "7d" };
    }
    // Existing branch: no changes
    return {};
  },
});
