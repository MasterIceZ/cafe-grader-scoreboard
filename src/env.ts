import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  server: {
    GRADER_URL: z.url(),
    ADMIN_LOGIN: z.string().min(1),
    ADMIN_PASSWORD: z.string().min(1),
    REFRESH_INTERVAL: z.coerce.number().int().positive().default(30),
    PROBS_USE: z.enum(["all", "ids"]).default("all"),
    PROBS_IDS: z
      .string()
      .default("")
      .transform((s) => s.split(",").map((x) => x.trim()).filter(Boolean)),
    USERS_USE: z.enum(["all", "enabled"]).default("enabled"),
    PORT: z.coerce.number().int().positive().default(3001),
  },
  runtimeEnv: process.env,
});
