import { createClient } from "@supabase/supabase-js"
import { SUPABASE } from "./config"

export const supabase = createClient(SUPABASE.url, SUPABASE.anonKey)
