import "server-only";

// Secret settings. Importing this file from browser code is a build error.

export const serverEnv = {
  /** Lets the server write across row-level security (AI replies, online payments). */
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  paystackSecretKey: process.env.PAYSTACK_SECRET_KEY ?? "",
  /** Any OpenAI-compatible chat endpoint. The default is Groq. */
  aiApiUrl: process.env.AI_API_URL ?? "https://api.groq.com/openai/v1/chat/completions",
  aiApiKey: process.env.AI_API_KEY ?? "",
  aiModel: process.env.AI_MODEL ?? "llama-3.3-70b-versatile",
};

export const hasServiceRole: boolean = serverEnv.supabaseServiceRoleKey !== "";
export const hasPaystack: boolean = serverEnv.paystackSecretKey !== "";
export const hasAi: boolean = serverEnv.aiApiKey !== "";
