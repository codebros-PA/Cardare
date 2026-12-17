# Cardare TCG Shop — V5

Loja de Pokémon TCG mobile-first, com frontend em React + TypeScript e backend FastAPI. O catálogo não traz produtos fictícios: começa vazio para você cadastrar as cartas reais da Cardare.

## Testar sem Supabase ou Python (modo demonstração)

Requer Node.js 20+ e npm 10+.

```bash
npm install
npm start
```

Acesse `http://localhost:5173`.

**Login de demonstração**
- E-mail: `admin@cardare.demo`
- Senha: `CardareDemo2026!`

No modo local, login, catálogo, cadastro, dados institucionais, pedidos e fluxo de pagamento ficam no armazenamento do navegador (`localStorage`). Nenhuma conta bancária, cobrança real ou Supabase é acessado. Limpar os dados do site reinicia a demonstração.

## Funcionalidades V4

- Botão para sair da conta no cabeçalho e no painel administrativo.
- Catálogo vazio por padrão, pronto para inserir o estoque real.
- Exclusão definitiva de produto com confirmação antes da ação. Os snapshots de pedidos antigos são preservados.
- Cadastro com busca TCG Finder/TCGdex, preenchimento auxiliar e revisão de dados.
- Imagem de produto e foto do proprietário por URL ou upload do computador; imagens são otimizadas no navegador.
- Custo de aquisição por produto e snapshot do custo no momento da compra para estimar lucro bruto.
- Painel com faturamento, lucro bruto estimado, clientes, produtos e gráfico de faturamento dos últimos sete dias.
- Pix com instruções cadastradas pelo administrador, prazo visual de 30 minutos e renovação de instrução após vencer.
- Envio de comprovante por imagem ou PDF (até 2 MB) e conferência manual pela loja.
- Opção de cartão na maquininha no momento da entrega ou retirada, sem coletar dados de cartão no site.

## Atualizações V5

- Identidade visual oficial da Cardare aplicada a partir dos dois arquivos de imagem fornecidos: logo circular no cabeçalho/login/painel e mascote na página inicial.
- Cadastro verifica formato de e-mail, duplicidade, nome, senha e telefone brasileiro (DDD + 10 ou 11 dígitos), tanto no frontend quanto na API.
- Chat com atualização automática enquanto a conversa estiver aberta, pesquisa por cliente/assunto, indicador de mensagens novas, data/hora e rolagem automática para a última mensagem.
- Edição de produto com agrupamento dos campos, validação de preço/custo/promoção/estoque e opção para remover ou substituir a imagem.
- Busca opcional de produtos lacrados (Elite Trainer Box, Starter Deck, Booster Box, tins e coleções) por catálogo externo. A fonte não é uma API oficial da The Pokémon Company; serve como catálogo auxiliar para preencher nome, edição, imagem e metadados. O preço e o estoque da Cardare continuam definidos manualmente.

### Habilitar a busca de produtos lacrados

1. Crie uma chave gratuita/trial na [documentação do catálogo Pokémon TCG](https://pokemontcgapi.com/docs/api/sealed). A documentação informa 800 créditos por 30 dias no trial após confirmação do e-mail, sem cartão; consulte os termos e limites vigentes antes de usar.
2. No ambiente do backend, configure `POKEMON_TCG_API_KEY` como secret/variável de ambiente. Não coloque a chave em `frontend/.env`, no código TypeScript ou no GitHub.
3. Reinicie o backend. No cadastro de produtos, abra **Produtos lacrados** e pesquise `Elite Trainer Box`, `Starter Deck`, `Booster Box`, ou o nome de uma coleção.

Sem chave configurada, a busca avisa que precisa do backend e a loja continua funcionando com cadastro manual e TCG Finder/TCGdex para cartas avulsas.

## Supabase (PostgreSQL)

1. Abra o projeto Supabase e entre em **SQL Editor**.
2. Cole e execute o conteúdo de [`supabase/001_cardare_schema.sql`](supabase/001_cardare_schema.sql). O script cria o esquema, ativa RLS sem liberar consultas públicas e remove apenas SKUs conhecidos de demonstração das versões antigas. Itens de pedidos antigos preservam nome e preço gravados no pedido.
3. Copie a connection string PostgreSQL do Supabase para `DATABASE_URL` no ambiente em que o backend FastAPI vai rodar. O frontend não deve receber `DATABASE_URL`, senha do banco ou `service_role`.
4. Configure secrets do backend (`INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD` e `JWT_SECRET_KEY`) com valores próprios.

O backend usa SQLAlchemy via `DATABASE_URL`; não usa login Supabase Auth nem consulta o banco diretamente pelo navegador. As tabelas têm RLS ativado sem políticas públicas. As operações são intermediadas pelo backend.

## Rodar backend conectado ao banco

Em um segundo terminal, configure `backend/.env` com os valores necessários (use `.env.example` como referência) e rode:

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Configure `VITE_API_URL` no frontend para apontar à API ou use o proxy do Vite conforme `frontend/vite.config.ts`. Em produção, publique frontend e backend com uma origem/API acessível e HTTPS.

## Pagamentos: limitações importantes

- **Pix:** a tela mostra a chave inserida em Admin → Pagamentos e aceita comprovante. O cronômetro é um prazo de instrução visual de 30 minutos; não é uma expiração bancária emitida pelo PSP. A Cardare precisa conferir a entrada no extrato para aprovar o pedido.
- **Cartão:** é pagamento presencial na maquininha durante entrega/retirada. O administrador confirma no painel depois de receber.
- Não há gateway de cartão, Pix automático, webhook ou conciliação bancária configurados. Para cobrança online automática, será necessário escolher um provedor e configurar credenciais e webhooks.
- A taxa de envio continua sendo estimativa configurável, não cotação ao vivo de transportadora.

## Imagens e comprovantes

Para facilitar o protótipo, os uploads são otimizados e enviados como data URL no campo de texto correspondente. Em produção com volume, o recomendado é mover imagens e comprovantes para um bucket privado do Supabase Storage e guardar no banco somente o caminho do objeto. Nunca compartilhe o comprovante em área pública.

## Verificações

```bash
npm run build
PYTHONPATH=backend pytest -q backend/tests
```

A suíte do backend cobre catálogo vazio, cadastro, exclusão, pedidos, pagamentos Pix manuais e cartão na retirada. O build TypeScript/Vite deve ser executado no ambiente local com dependências instaladas.
