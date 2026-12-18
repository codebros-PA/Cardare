# SQL do Supabase

Abra Supabase → SQL Editor e execute `001_cardare_schema.sql`. Ele cria as tabelas PostgreSQL usadas pelo backend FastAPI, ativa RLS sem políticas públicas e remove apenas os SKUs conhecidos de catálogo fictício das versões anteriores, preservando os dados textuais dos pedidos antigos.

Se o esquema já foi criado, execute também `002_chat_message_image_url.sql` para adicionar a coluna das imagens às mensagens existentes.

Para imagens do chat, crie no Supabase Storage um bucket público chamado `chat-images` (o endpoint limita uploads a 5 MB e aceita JPEG, PNG, WebP, GIF e AVIF). Configure `SUPABASE_URL` e `SUPABASE_KEY` no ambiente do backend; use uma chave secreta com permissão de escrita no Storage. Configure também `DATABASE_URL` com a connection string PostgreSQL do Supabase.

Não coloque senha do banco, `service_role`, `SUPABASE_KEY` ou `DATABASE_URL` no frontend nem no repositório Git.
