# Fluxo de pagamento manual — Cardare

## Pix
1. O administrador acessa **Admin > Pagamentos** e informa chave Pix, tipo, nome do recebedor, instituição e instruções.
2. O cliente escolhe Pix no checkout e recebe os dados cadastrados, além do total do pedido.
3. Depois de transferir, o cliente informa valor, referência/ID da transação e observação opcional.
4. O status fica **Aguardando conferência**. O cliente não consegue aprovar o pagamento.
5. O administrador abre a fila, localiza o crédito no aplicativo/extrato bancário, compara o valor e toca em **Confirmar recebimento**. A ação grava o administrador responsável e o horário, aprova o pagamento e confirma a reserva de estoque.
6. Se não localizar o crédito, o administrador rejeita a informação. O pedido continua aguardando pagamento e o cliente pode enviar nova referência.

## Cartão por link
1. O cliente escolhe **Cartão por link** no checkout.
2. O lojista cria a cobrança diretamente no serviço/maquininha que já utiliza.
3. No painel **Admin > Pagamentos**, seleciona o pedido, cola a URL HTTPS e envia.
4. O backend registra o link e publica uma mensagem na conversa vinculada ao pedido.
5. Após o cliente pagar, ele informa a referência/identificação. A loja confere o crédito no extrato antes de aprovar.

## Controles implementados
- Clientes não acessam a fila administrativa nem endpoints de revisão.
- A aprovação exige um registro de confirmação enviado pelo cliente.
- O valor informado deve ser exatamente igual ao total do pedido antes de permitir aprovação.
- O backend registra quem revisou e quando.
- O admin não consegue aprovar comprovante já analisado.
- A rejeição não libera estoque por si só; o pedido permanece pendente. As reservas seguem a regra de expiração configurada.
- Links externos devem usar HTTPS.

## Limitações assumidas
- O site não acessa a conta bancária e não usa API do Mercado Pago ou de outro gateway.
- O site não interpreta imagem, print ou PDF de comprovante; nesta versão o cliente fornece referência/ID e observação textual.
- A verificação real é feita por uma pessoa no extrato bancário. A referência digitada pelo cliente nunca é tratada como prova suficiente de pagamento.
- A plataforma não processa dados de cartão; links de cartão são externos e criados pelo lojista.
