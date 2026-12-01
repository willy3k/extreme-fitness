# Xtreme Fitness — site, app do aluno e painel (React + Vite + Supabase)

## Como rodar (3 comandos)

Precisa do **Node 18 ou mais novo** (`node -v`).

```bash
npm install
npm run dev
```

Abra http://localhost:5173. Pronto. Para gerar a versão de publicar: `npm run build` (sai na pasta `dist/`).

Sem as chaves do Supabase, tudo roda em **modo demonstração**: o formulário não salva e o painel mostra pedidos de exemplo. Para ligar o banco, veja o passo 1.

## O que tem

Projeto React + Vite padrão (SPA com `react-router-dom`):

| Rota | Tela | Arquivo |
|---|---|---|
| `/` | Site com fundo 3D (three.js), unidades, planos, aulas, formulário de **aula grátis**, calculadoras e dúvidas | `src/pages/Site/Site.jsx` |
| `/app` | App do aluno instalável (PWA): login por convite, mural, agenda/reservas, treinos, recordes e perfil ligados ao Supabase | `src/pages/AppAluno/AppAluno.jsx` |
| `/admin` | Painel do dono: login, pedidos de aula grátis, status, WhatsApp, planilha CSV | `src/pages/Admin/Admin.jsx` |
| `/privacidade` | Política de privacidade (texto de exemplo) | `src/pages/Privacidade/Privacidade.jsx` |

```
index.html                 página única (o Vite injeta o React)
src/main.jsx               entrada: BrowserRouter
src/App.jsx                rotas (cada página carrega sob demanda, com o próprio CSS)
src/pages/Site/            Site.jsx, FormAula.jsx, Calculadoras.jsx, cena3d.js (3D), efeitos.js (rolagem/animações), site.css
src/pages/AppAluno/        AppAluno.jsx (telas), apiSupabase.js (dados do aluno), app.css
src/pages/Admin/           Admin.jsx, admin.css
src/pages/Privacidade/     Privacidade.jsx
src/lib/                   dados.js (unidades, planos, aulas: fonte única), validacao.js, supabase.js
supabase/schema.sql        banco e regras de acesso (RLS)
public/                    logo, ícone, fontes, manifest, _headers e _redirects (hospedagem)
vite.config.js             configuração Vite e geração do service worker PWA
vercel.json                rotas e cabeçalhos de segurança na Vercel
```

## 1. Supabase (banco)

1. Crie um projeto em supabase.com.
2. **SQL Editor** → cole e rode exclusivamente o arquivo `supabase/schema.sql`. Ele cria as tabelas do site, painel e app do aluno e configura as permissões (RLS). Pode executá-lo novamente para reaplicar regras e permissões.

   **Atenção:** não cole o conteúdo deste `LEIA-ME.md` no SQL Editor. Este arquivo é documentação Markdown; o SQL correto começa com `-- Xtreme Fitness — banco no Supabase.` e fica em `supabase/schema.sql`.
3. **Authentication → Sign In / Providers**: deixe o login por e-mail ligado e **desligue "Allow new users to sign up"**, para ninguém criar conta sozinho.
4. **Authentication → Users → Add user**: crie o usuário do dono (e-mail + senha forte). Copie o **User UID**.
5. No **SQL Editor**, libere esse usuário no painel:
   ```sql
   insert into public.admins (user_id, nome) values ('COLE-O-USER-UID-AQUI', 'Dono');
   ```
6. **Project Settings → API**: copie a **Project URL** e a chave **anon public**.
7. Na raiz do projeto, copie `.env.example` para `.env` e cole os dois valores. Rode `npm run dev` de novo.
8. (Opcional, LGPD) apagar pedidos com mais de 12 meses todo dia: ative a extensão **pg_cron** e rode a linha `cron.schedule` do fim do `schema.sql`.

Quem pode o quê: o visitante do site só **envia** pedido e não lê nada. Só usuário cadastrado na tabela `admins` lê, muda o status e apaga. A chave **anon** vai para o navegador e é pública por natureza: quem protege os dados são as regras do `schema.sql`. **Nunca** use a chave `service_role` no projeto.

### Liberar alunos no app

1. Em **Authentication → URL Configuration**, defina o endereço publicado como **Site URL** e adicione o endereço de redirecionamento `https://SEU-DOMINIO/app/` (e `http://localhost:5173/app/` para desenvolvimento).
2. Em **Authentication → Users**, convide o aluno pelo e-mail. Não habilite cadastro público.
3. Copie o UID do usuário convidado e, no **Table Editor → alunos**, crie um perfil com esse `user_id`, nome, plano, situação e vencimento. O UID precisa ser exatamente o mesmo do usuário no Auth.
4. Cadastre avisos, aulas, treinos, exercícios e avaliações nas tabelas correspondentes pelo Table Editor. O app não vem com dados fictícios; sem dados reais, as respectivas telas aparecem vazias.
5. O aluno acessa `/app`, usa **Primeiro acesso / esqueci a senha** para receber o link por e-mail e define sua senha. Depois, pode instalar pelo menu do navegador ou pelo botão de instalação no Perfil (quando o navegador oferecer).

O service worker e o manifesto PWA são publicados pelo build. Arquivos do app podem ser servidos do cache, mas login e dados do Supabase precisam de internet. O check-in continuará indisponível até integrar a API oficial da catraca; o QR fictício foi removido.

## 2. GitHub

```bash
git init
git add .
git commit -m "Xtreme Fitness: site, app e painel"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/xtreme-fitness.git
git push -u origin main
```

O `.gitignore` deixa de fora `node_modules/`, `dist/` e o `.env`.

## 3. Hospedagem (escolha uma)

Em todas: **build** `npm run build`, **pasta de saída** `dist`, **variáveis** `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.

| Serviço | Como | Rotas (/app, /admin) |
|---|---|---|
| **Vercel** | New Project → importar o repositório → Framework "Vite" → variáveis → Deploy | `vercel.json` já manda tudo para o `index.html` |
| **Netlify** | Import from Git → build/pasta acima → variáveis → Deploy | `public/_redirects` já faz isso |
| **Cloudflare Pages** | Connect to Git → preset "Vite" → variáveis → Deploy | automático |

Depois de publicar, envie um pedido de teste pelo site e confira em `/admin`.

## Integração com a catraca

O app já usa o Supabase para autenticação e dados dos alunos; não depende de um software externo de academia. Reservas são processadas no banco para evitar exceder as vagas. O check-in digital só poderá ser ativado quando a academia fornecer uma API oficial da catraca. Credenciais de qualquer API externa devem ficar no servidor/Edge Function, nunca no navegador.

## Pendências antes de usar de verdade

- Confirmar com a academia: aula experimental grátis, telefone/WhatsApp, CEPs, horários e professores das aulas coletivas.
- Revisar a política de privacidade com o dono (e, se possível, com um advogado).
- Se aparecer spam no formulário: adicionar Cloudflare Turnstile ou hCaptcha (hoje há armadilha anti-robô e validação no banco).
- Fotos reais das unidades.
