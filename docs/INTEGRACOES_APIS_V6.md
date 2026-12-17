# Integrações Cardare V6

## Cartas individuais — TCGdex

- Base: `https://api.tcgdex.net/v2/{pt|en}/cards`
- Busca: `GET /cards?name={termo}`; o serviço tenta `pt`, depois `en`, e também o operador `like:` quando necessário.
- Detalhe: `GET /cards/{id}`.
- Não requer chave. O serviço backend tem timeout e cache de 10 minutos. O modo demonstração local faz consulta pública pelo navegador.
- Fonte comunitária, não afiliada à The Pokémon Company. Não preenche preço/estoque comercial.

## Produtos lacrados — Scrydex

- Lista: `GET https://api.scrydex.com/pokemon/v1/sealed`
- Busca Lucene-like: `q=name:"Elite Trainer Box"` ou `q=name:booster`.
- Cabeçalhos privados: `X-Api-Key` e `X-Team-ID`.
- Secrets: `SCRYDEX_API_KEY`, `SCRYDEX_TEAM_ID`.
- Campos usados: `id`, `name`, `type`, `images[].large`, `expansion.id`, `expansion.name`, `expansion.release_date`.
- Fonte de terceiro; confirme termos, cobertura regional, preço/plano e licença de imagens.

## Frete — Melhor Envio

- Cotação: `POST /api/v2/me/shipment/calculate` no servidor.
- Variáveis: `MELHOR_ENVIO_TOKEN`, `MELHOR_ENVIO_MODE=sandbox|production`, `SHIPPING_ORIGIN_ZIP=72871061`.
- O frontend consulta `POST /api/shipping/quote`; o backend revalida a modalidade escolhida ao criar o pedido.
- Embalagem padrão atual de referência: 20 × 15 × 4 cm, 350 g por unidade. Ajustar ao material real de envio; a loja deve manter peso, dimensões e valor segurado reais.
- O token deve ser criado no painel do Melhor Envio, seguindo OAuth2. Não guardar token em variáveis `VITE_*`, no GitHub ou no navegador.
- Começar em sandbox; produção requer conta aprovada e token de produção.

## Correios direto

A API oficial de Preço/Prazo é restrita a clientes com contrato e habilitação dos serviços correspondentes. A integração inicial usa Melhor Envio como agregador; não há credenciais Correios configuradas neste repositório.

## Limitações de ativação

O código e os pontos de integração estão preparados, mas as chaves e tokens pertencem à conta da loja e não podem ser inventados nem preenchidos sem autorização/acesso ao painel do provedor. Sem `SCRYDEX_API_KEY` + `SCRYDEX_TEAM_ID`, a busca de lacrados retorna instrução de configuração; sem `MELHOR_ENVIO_TOKEN`, a cotação ao vivo não fica ativa. TCGdex é a única dessas fontes que funciona sem credenciais.
