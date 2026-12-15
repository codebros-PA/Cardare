# GUIA RÁPIDO DO PROPRIETÁRIO — CARDARE TCG SHOP

## 1. Acesso ao Painel Administrativo
1. Acesse `/login` no celular ou computador.
2. Entre com o e-mail e senha de administrador configurados no `.env` (padrão inicial: `admin@cardaretcg.com` / `Admin@Cardare2026` — **altere antes de publicar**).
3. Toque em **Admin** no menu inferior (celular) ou **Painel Admin** no topo (computador).

## 2. Como Cadastrar um Produto ou Carta Avulsa
1. Na aba **Produtos**, toque em **+ Cadastrar produto**.
2. *(Opcional)* Digite o nome da carta na caixa **Busca auxiliar TCGdex** e toque em **Buscar** para preencher automaticamente o nome e número da carta.
3. Preencha **SKU**, **Preço**, **Estoque disponível**, **Condição** (ex.: Near Mint) e **Idioma** (ex.: Português).
4. Toque em **Salvar produto**.

## 3. Como Gerenciar Pedidos
1. Abra a aba **Pedidos**.
2. Abra **Pagamentos** para cadastrar a chave Pix, nome do recebedor e banco da loja.
3. Quando o cliente informar que pagou, confira a transação no aplicativo/extrato bancário. A referência que o cliente digitou não é prova automática de crédito.
4. Na fila de conferência, confira cliente, pedido, valor e referência. Só toque em **Confirmar recebimento** depois de localizar o crédito na conta da loja. A aprovação grava o administrador e o horário da conferência.
5. Se não localizar a entrada, toque em **Não localizado**. O pedido permanece aguardando pagamento; o cliente poderá reenviar a referência depois.
6. Para cartão, gere o link diretamente no serviço ou maquininha escolhidos pela loja. Cole a URL HTTPS em **Pagamentos > Gerar / enviar link**. O sistema registra e envia o link no chat do pedido.
7. Quando o pagamento estiver aprovado, abra **Pedidos** e clique em **Gerenciar etapa** para avançar para `Em preparação`, `Pronto para retirada` ou `Enviado` (informando o código de rastreio).

**Importante:** esta versão não consulta bancos nem chama a API do Mercado Pago. Ela não valida automaticamente prints ou comprovantes. A confirmação é humana, no extrato da conta. Não peça senhas, tokens ou dados completos de cartão ao cliente.

## 4. Como Responder Clientes e Códigos Digitais
1. Abra a aba **Chat** no painel administrativo.
2. Selecione a conversa do cliente (ou a conversa vinculada ao pedido) e envie a resposta em texto. Para produtos de **Códigos digitais**, envie o código por aqui após a confirmação manual do recebimento no banco.
