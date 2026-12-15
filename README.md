# Cardare TCG Shop

Loja online de Pokémon TCG com frontend React + TypeScript + Vite, visual mobile-first e API FastAPI/SQLAlchemy para o modo conectado.

## Testar apenas com Node (sem Supabase e sem Python)

Requisitos: Node.js 20+ e npm 10+. Na raiz do repositório:

```bash
npm install
npm start
```

Abra `http://localhost:5173` e entre em `/login`. No ambiente local de desenvolvimento aparece o acesso de demonstração:

- **E-mail:** `admin@cardare.demo`
- **Senha:** `CardareDemo2026!`

O protótipo usa armazenamento local do navegador quando o backend não está conectado. Cadastro de produtos, conteúdo da loja, foto/biografia do proprietário e credenciais de demonstração ficam salvos no `localStorage` daquele navegador. Isso permite apresentar e testar o fluxo sem configurar Supabase. Limpar os dados do site no navegador reinicia a demonstração. Esses dados locais não são enviados para um banco online.

A busca TCG Finder consulta a API pública TCGdex diretamente pelo navegador, não exige chave e carrega a lista de impressões encontradas. Ao escolher uma carta, busca os detalhes da impressão e sugere nome, número, coleção, raridade, descrição e URL da imagem. **Preço, estoque, idioma e condição da cópia física devem ser conferidos e preenchidos pela loja.**

## Modo conectado (API e banco)

Para usar autenticação real, persistência multiusuário, pedidos e administração centralizada, inicie a API em outro terminal:

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

O frontend encaminha `/api` para `http://localhost:8000`. Em ambiente conectado, a conta inicial é criada pelas variáveis `INITIAL_ADMIN_EMAIL` e `INITIAL_ADMIN_PASSWORD`. Depois do login, o administrador pode mudar o próprio e-mail e senha na aba **Dados da Loja**.

## Build e testes

```bash
npm run build
```

```bash
cd backend
pytest -v
```

## Deploy Render + Supabase

O `render.yaml` define o serviço Docker. Configure no Render `DATABASE_URL` com a connection string PostgreSQL do Supabase, `JWT_SECRET_KEY`, `INITIAL_ADMIN_EMAIL` e `INITIAL_ADMIN_PASSWORD` como secrets privados. Nunca publique `.env`, tokens, senhas ou chaves no Git. O SQLite local não é persistência adequada para produção.

## Integrações e limites atuais

- **TCGdex / TCG Finder:** pesquisa e metadados de Pokémon TCG; base externa pública sem autenticação. A disponibilidade depende do serviço TCGdex e da conexão.
- **Pagamentos:** fluxo manual (Pix por chave cadastrada e link externo de cartão inserido pelo admin); ainda não há integração automática de gateway nem confirmação bancária.
- **Frete:** taxas locais/nacionais configuráveis servem como estimativas comerciais; não são cotação autenticada de Correios/transportadora. Cotação real depende de provedor, credenciais, CEP de origem e dados de embalagem.
- **Supabase:** no modo conectado é utilizado como PostgreSQL por `DATABASE_URL`; Auth, Storage e Edge Functions não são usados por esta versão.

## Prévia visual V3

Abra `PREVIEW_CARDARE_V3.html` diretamente no navegador para ver a apresentação da página **Sobre Nós**, o espaço reservado do proprietário, o painel administrativo e o fluxo de busca TCG Finder. Essa prévia é visual/estática; a busca real e o salvamento de dados funcionam no aplicativo React iniciado com `npm start`.
