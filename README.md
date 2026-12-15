# Cardare TCG Shop — Loja Virtual Mobile-First (React + TypeScript + Python FastAPI)

Sistema e-commerce completo desenvolvido conforme o **Escopo Técnico e Funcional (v1.0)** para loja especializada em **Pokémon TCG** em Valparaíso de Goiás — GO.

## Arquitetura e Tecnologias
- **Frontend:** React 18 + TypeScript + Vite + React Router (`frontend/`) — desenhado mobile-first (360px, 390px, 430px) com navegação inferior fixa, filtros em Bottom Sheet no celular, tema claro/escuro e dados estruturados SEO (`JSON-LD`).
- **Backend:** Python 3.11 + FastAPI + SQLAlchemy (`backend/`) — API REST segura com autenticação JWT, controle de acesso por papel (`customer` vs `admin`), reserva transacional/atômica de estoque, snapshot histórico imutável de pedidos, chat privado e fluxo de **pagamento manual**, com envio de referência pelo cliente e aprovação auditável pelo administrador após conferência no extrato bancário.

---

## Como Executar Localmente (Desenvolvimento)

### Opção 1: Script Automático
- **Linux / macOS:** `chmod +x start.sh && ./start.sh`
- **Windows:** clique duas vezes em `start.bat`

### Opção 2: Manual (2 terminais)
**Terminal 1 — Backend Python:**
```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # No Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Terminal 2 — Frontend React + TypeScript:**
```bash
cd frontend
npm install
npm run dev -- --port 5173
```
Acesse `http://localhost:5173`.

---

## Como Subir para Produção (Deploy Fácil)

### Via Docker Compose (VPS / Servidor)
```bash
cp .env.example .env
# Edite o .env com suas credenciais reais
docker compose up -d --build
```
A aplicação ficará disponível na porta `8000` servindo tanto a API quanto o Frontend compilado.

### Via Render.com + Supabase
O arquivo `render.yaml` contém a configuração base do serviço. No Render, conecte o repositório e informe `DATABASE_URL` com a connection string PostgreSQL do projeto Supabase (inclua `sslmode=require` quando fornecido pelo painel). Informe também `INITIAL_ADMIN_EMAIL` e `INITIAL_ADMIN_PASSWORD`, escolhendo uma senha forte e exclusiva. Não use o SQLite local como banco persistente no plano gratuito do Render.

Após o primeiro deploy, entre com o administrador configurado, cadastre os dados oficiais do Pix em **Admin > Pagamentos** e revise os dados comerciais e políticas antes de divulgar a loja. O backend cria as novas tabelas manuais ao iniciar (`create_all`); isso não substitui uma estratégia formal de migrações para alterações futuras de colunas.

---

## Executar Testes Automatizados
```bash
cd backend
pytest -v
```
A suíte valida: visibilidade de catálogo, bloqueio RBAC de clientes no painel admin, reserva atômica impedindo compra duplicada da mesma carta, preservação de snapshot de preço, conferência manual de pagamentos, bloqueio de aprovação com valor divergente e isolamento de privacidade no chat.


## Pagamentos nesta versão (sem API de gateway)

- **Pix:** cadastre a chave, tipo de chave, nome do recebedor e instituição em Admin > Pagamentos. O cliente visualiza os dados e informa a referência da transação após pagar.
- **Cartão:** gere o link diretamente no serviço/maquininha escolhido pela loja. Cole uma URL HTTPS no painel Admin > Pagamentos; o sistema registra a ação e envia o link na conversa vinculada ao pedido.
- **Conferência:** o cliente não consegue aprovar o próprio pedido. O admin consulta o extrato da conta, confere o valor informado com o total do pedido e só então confirma. A aprovação é registrada com administrador e horário. Se o recebimento não for localizado, o comprovante é rejeitado e o pedido continua aguardando pagamento.
- **Limite importante:** a plataforma não consulta o banco e não valida automaticamente um comprovante ou print. O procedimento é manual e depende da conferência humana no aplicativo/extrato bancário.

A confirmação manual não integra nenhuma API do Mercado Pago ou de outro provedor. O site não coleta dados de cartão.
