# SQL do Supabase

Abra Supabase → SQL Editor e execute `001_cardare_schema.sql`. Ele cria as tabelas PostgreSQL usadas pelo backend FastAPI, ativa RLS sem políticas públicas e remove apenas os SKUs conhecidos de catálogo fictício das versões anteriores, preservando os dados textuais dos pedidos antigos.

Depois configure a variável `DATABASE_URL` no ambiente do backend com a connection string PostgreSQL do Supabase. Não coloque senha do banco, `service_role` ou `DATABASE_URL` no frontend nem no repositório Git.
