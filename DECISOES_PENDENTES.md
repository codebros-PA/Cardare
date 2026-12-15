# DECISÕES PENDENTES E PREMISSAS PROVISÓRIAS (SEÇÃO 18 DO ESCOPO)

Este arquivo registra os pontos comerciais que ainda devem ser confirmados com o proprietário da **Cardare TCG Shop** antes de ativar cobranças reais em produção. O sistema já funciona integralmente com valores provisórios editáveis no Painel Administrativo (`Dados da Loja`).

| Tema | Pergunta a Confirmar com o Proprietário | Premissa Provisória Adotada no Código |
|---|---|---|
| **Estoque** | Só vende o que está fisicamente na loja ou aceita encomendas? | Venda exclusiva de estoque físico controlado (`stock_qty`), com botão "Tenho interesse" quando esgotado. |
| **Entrega e Frete** | Retirada local, entrega local, envio nacional ou todos? | Retirada grátis habilitada + Entrega local (R$ 15,00) + Envio nacional (R$ 29,90), todos editáveis no painel admin. |
| **Pagamento online** | Qual serviço a loja usará para gerar links de cartão, se oferecer cartão? | Fora do site: o administrador gera o link no provedor/maquininha escolhido e o cola no painel para envio ao chat. Não há API de gateway nesta versão. |
| **Pix** | Qual chave Pix, tipo, nome do recebedor e banco deverão aparecer? | Configurar em Admin > Pagamentos após confirmação do proprietário. |
| **Fotos Reais** | O proprietário fornecerá fotos reais das cartas/produtos? | Catálogo suporta URL de foto própria e exibe visual tipográfico elegante quando não há foto cadastrada. |
| **Dados Legais** | Razão Social, CNPJ, horário exato e instruções de acesso (andar/sala)? | Placeholders explícitos exibidos e editáveis em `/admin` -> `Dados da Loja`. |
