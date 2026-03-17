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
    USERS_USE: z.string(),
    USERS_GROUP_IDS: z.string().default(""),
    USERS_ONLY_USERS: z.coerce.boolean().default(false),
    SUB_RANGE_USE: z.string().default("sub_time"),
    SUB_RANGE_FROM_ID: z.string().default(""),
    SUB_RANGE_TO_ID: z.string().default(""),
    SUB_RANGE_FROM_TIME: z.string().default("01/Jan/2000 00:00"),
    SUB_RANGE_TO_TIME: z.string().default("31/Dec/2099 23:59"),
    PORT: z.coerce.number().int().positive().default(3001),
  },
  runtimeEnv: process.env,
});
