# Cardare TCG Shop — V6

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

No modo local, login, catálogo, cadastro, dados institucionais, pedidos e fluxo de pagamento ficam no armazenamento do navegador (`localStorage`). TCG Finder consulta TCGdex diretamente mesmo sem backend. Nenhuma conta bancária, cobrança real ou Supabase é acessado. Limpar os dados do site reinicia a demonstração.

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

## Atualizações V6

- TCG Finder corrigido: busca no backend com filtro TCGdex, tenta pt/en e fallback `like:`, cache de 10 minutos e endpoint separado para detalhes da impressão. No modo `npm start` offline do backend, a demonstração consulta TCGdex diretamente.
- Produtos lacrados usam Scrydex (`/pokemon/v1/sealed`) com `SCRYDEX_API_KEY` e `SCRYDEX_TEAM_ID`, que retorna nome, tipo, expansão e imagens. Não existe catálogo oficial público da Pokémon Company para todos os ETBs/decks; Scrydex é terceiro e exige credenciais.
- Cotação Melhor Envio no checkout, com CEP de origem Cardare `72871-061`, CEP destino, embalagem de referência e escolha de serviço. O pedido valida novamente a modalidade/preço no servidor antes de gravar. Requer `MELHOR_ENVIO_TOKEN`; inicia em sandbox.
- Endereço da loja atualizado para Rua 61, Quadra 83, Lote 27B, Sala 5 (Sobreloja Jardim Céu Azul, 2ª Etapa), Valparaíso de Goiás - GO, 72871-061.
- Microinterações, foco de teclado, respeito a `prefers-reduced-motion` e ajustes de toque em celular.

## Atualizações V5

- Identidade visual oficial da Cardare aplicada a partir dos dois arquivos de imagem fornecidos: logo circular no cabeçalho/login/painel e mascote na página inicial.
- Cadastro verifica formato de e-mail, duplicidade, nome, senha e telefone brasileiro (DDD + 10 ou 11 dígitos), tanto no frontend quanto na API.
- Chat com atualização automática enquanto a conversa estiver aberta, pesquisa por cliente/assunto, indicador de mensagens novas, data/hora e rolagem automática para a última mensagem.
- Edição de produto com agrupamento dos campos, validação de preço/custo/promoção/estoque e opção para remover ou substituir a imagem.
- Busca opcional de produtos lacrados (Elite Trainer Box, Starter Deck, Booster Box, tins e coleções) por catálogo externo. A fonte não é uma API oficial da The Pokémon Company; serve como catálogo auxiliar para preencher nome, edição, imagem e metadados. O preço e o estoque da Cardare continuam definidos manualmente.

### APIs externas e credenciais necessárias

**TCGdex (cartas avulsas):** sem chave. A integração consulta primeiro português e depois inglês, com fallback de filtro. Endpoints `https://api.tcgdex.net/v2/{lang}/cards?name=...` e `/cards/{id}`. A fonte é comunitária/open-source, não afiliada à Pokémon Company. Documentação: https://tcgdex.dev/pt-br/rest/cards.

**Scrydex (ETBs, boosters, booster boxes, tins e outros lacrados):** configure `SCRYDEX_API_KEY` e `SCRYDEX_TEAM_ID` no ambiente do backend. Usa `GET https://api.scrydex.com/pokemon/v1/sealed` com `q`, `page`, `page_size` e cabeçalhos `X-Api-Key`/`X-Team-ID`. Documentação: https://scrydex.com/docs/pokemon/sealed. É um catálogo de terceiros; confirme plano, limites e licença para imagens antes de publicar.

**Melhor Envio (frete):** configure `MELHOR_ENVIO_TOKEN` no backend e `MELHOR_ENVIO_MODE=sandbox` para testes. O checkout consulta `POST /api/v2/me/shipment/calculate`, exibe modalidades/preços/prazos e o backend recalcula a opção selecionada ao criar o pedido. Origem configurada: `SHIPPING_ORIGIN_ZIP=72871061`. A embalagem atual é referência inicial (20 × 15 × 4 cm, 350 g por item); ajuste dimensões/peso reais no código antes de cobrar frete real. Gere token e faça OAuth conforme portal oficial: https://melhorenvio.com.br/painel/cliente/aplicativos.

**Correios direto:** API Preço e API Prazo são oficiais, porém restritas a clientes com contrato e serviços de API habilitados. A Cardare ainda não usa essas rotas diretamente; Melhor Envio é o agregador recomendado para iniciar. Documentação oficial: https://www.correios.com.br/atendimento/developers/manuais/manual-api-preco-1 e https://www.correios.com.br/atendimento/developers/manuais/manual-api-prazo.

**Importante:** nenhuma chave privada pode ser criada ou ativada por este ZIP. Cadastre as credenciais nos secrets do Render/servidor, nunca no GitHub ou no frontend. Sem credenciais, o checkout mantém frete provisório e as buscas externas que exigem chave informam que precisam ser configuradas. Não use valores de cotação de teste em produção.

## Supabase (PostgreSQL)

1. Abra o projeto Supabase e entre em **SQL Editor**.
2. Cole e execute o conteúdo de [`supabase/001_cardare_schema.sql`](supabase/001_cardare_schema.sql). O script cria o esquema, ativa RLS sem liberar consultas públicas e remove apenas SKUs conhecidos de demonstração das versões antigas. Itens de pedidos antigos preservam nome e preço gravados no pedido.
3. Copie a connection string PostgreSQL do Supabase para `DATABASE_URL` no ambiente em que o backend FastAPI vai rodar. O frontend não deve receber `DATABASE_URL`, senha do banco ou `service_role`.
4. Configure secrets do backend (`INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD` e `JWT_SECRET_KEY`) com valores próprios.

O backend usa SQLAlchemy via `DATABASE_URL`; não usa login Supabase Auth nem consulta o banco diretamente pelo navegador. As tabelas têm RLS ativado sem políticas públicas. As operações são intermediadas pelo backend.

Para o chat com imagens, configure também `SUPABASE_URL` e `SUPABASE_KEY` como secrets somente no backend e crie um bucket público chamado `chat-images` no Supabase Storage. O endpoint autenticado valida o tipo e o limite de 5 MB, grava a mensagem no banco e devolve a URL da imagem. Use `.env.example` como referência; nunca exponha `SUPABASE_KEY` ou `DATABASE_URL` no frontend.

## Rodar backend conectado ao banco

Em um segundo terminal, configure `backend/.env` com os valores necessários (use o arquivo `.env.example` na raiz como referência) e rode:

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
- Com `MELHOR_ENVIO_TOKEN` configurado, o envio nacional passa a mostrar cotação ao vivo e revalidar a opção no servidor. Sem token, mantém o valor provisório configurável.

## Imagens e comprovantes

Para facilitar o protótipo, os uploads são otimizados e enviados como data URL no campo de texto correspondente. Em produção com volume, o recomendado é mover imagens e comprovantes para um bucket privado do Supabase Storage e guardar no banco somente o caminho do objeto. Nunca compartilhe o comprovante em área pública.

## Verificações

```bash
npm run build
PYTHONPATH=backend pytest -q backend/tests
```

A suíte do backend cobre catálogo vazio, cadastro, exclusão, pedidos, pagamentos Pix manuais e cartão na retirada. O build TypeScript/Vite deve ser executado no ambiente local com dependências instaladas.
