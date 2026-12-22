import { createClient } from "npm:@supabase/supabase-js@2";

export const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
export const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
export const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
export const aiKey = Deno.env.get("GEMINI_API_KEY");
export const aiModel = Deno.env.get("GEMINI_MODEL") ?? "gemini-3.8-flash";
export const aiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${aiModel}:generateContent`;
