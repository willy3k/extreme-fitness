import { createClient } from '@supabase/supabase-js';

// A chave "anon" do Supabase é pública por natureza: quem protege os dados são as regras (RLS) de supabase/schema.sql.
// Nunca coloque a chave service_role aqui nem em nenhum arquivo do navegador.
const url = import.meta.env.VITE_SUPABASE_URL;
const chave = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Sem as variáveis, o site roda em modo demonstração (nada é salvo).
export const supabase = url && chave ? createClient(url, chave) : null;
