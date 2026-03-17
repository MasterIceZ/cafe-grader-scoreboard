import * as cheerio from "cheerio";
import { client } from "./client.js";
import { env } from "./env.js";

const BASE_URL = env.GRADER_URL.replace(/\/$/, "");

let sessionValid = false;

async function csrfToken(url: string): Promise<string> {
  const res = await client.get<string>(url);
  const token = cheerio.load(res.data)('meta[name="csrf-token"]').attr("content");
  if (!token) throw new Error(`No CSRF token at ${url}`);
  return token;
}

export async function login(): Promise<void> {
  const token = await csrfToken(`${BASE_URL}/login/login`);
  const res = await client.post<string>(
    `${BASE_URL}/login/login`,
    new URLSearchParams({
      authenticity_token: token,
      login: env.ADMIN_LOGIN,
      password: env.ADMIN_PASSWORD,
    }),
    { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
  );
  const body = typeof res.data === "string" ? res.data : "";
  if (body.includes("Wrong password") || body.includes("login_form")) {
    throw new Error("Login failed");
  }
  sessionValid = true;
  console.log("Logged in");
}

export async function fetchScores(): Promise<unknown> {
  if (!sessionValid) await login();

  let token: string;
  try {
    token = await csrfToken(`${BASE_URL}/report/max_score`);
  } catch {
    sessionValid = false;
    await login();
    token = await csrfToken(`${BASE_URL}/report/max_score`);
  }

  const params = new URLSearchParams({
    authenticity_token: token,
    "probs[use]": env.PROBS_USE,
    "users[use]": env.USERS_USE,
    "sub_range[use]": env.SUB_RANGE_USE,
  });

  if (env.PROBS_USE === "ids") {
    if (env.PROBS_IDS.length === 0) throw new Error("PROBS_USE=ids but PROBS_IDS is empty");
    env.PROBS_IDS.forEach((id) => params.append("probs[ids][]", id));
  }

  if (env.USERS_GROUP_IDS) {
    params.append("users[group_ids]", env.USERS_GROUP_IDS);
  }

  if (env.USERS_ONLY_USERS) {
    params.append("users[only_users]", "true");
  }

  if (env.SUB_RANGE_FROM_ID) params.append("sub_range[from_id]", env.SUB_RANGE_FROM_ID);
  if (env.SUB_RANGE_TO_ID) params.append("sub_range[to_id]", env.SUB_RANGE_TO_ID);
  params.append("sub_range[from_time]", env.SUB_RANGE_FROM_TIME);
  params.append("sub_range[to_time]", env.SUB_RANGE_TO_TIME);

  const res = await client.post<unknown>(`${BASE_URL}/report/max_score_query`, params, {
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
  });

  if (res.status === 422) throw new Error("CSRF validation failed");
  if (typeof res.data !== "object" || res.data === null) {
    sessionValid = false;
    throw new Error("Non-JSON response — session may have expired");
  }

  return res.data;
}

export function invalidateSession(): void {
  sessionValid = false;
}
