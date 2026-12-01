function defaultKeyFromJson(environmentVariable: string) {
  const raw = Deno.env.get(environmentVariable);
  if (!raw) return undefined;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && 'default' in parsed && typeof parsed.default === 'string') {
      return parsed.default;
    }
    console.error(`A variável ${environmentVariable} não contém uma chave padrão válida.`);
  } catch (error) {
    console.error(`Não foi possível ler ${environmentVariable}:`, error);
  }
  return undefined;
}

export const supabaseUrl = Deno.env.get('SUPABASE_URL');
export const publicKey = Deno.env.get('SUPABASE_ANON_KEY') ?? defaultKeyFromJson('SUPABASE_PUBLISHABLE_KEYS');
export const adminKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? defaultKeyFromJson('SUPABASE_SECRET_KEYS');
