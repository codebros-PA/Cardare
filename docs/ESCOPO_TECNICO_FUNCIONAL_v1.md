# ESCOPO TÉCNICO E FUNCIONAL
## Loja virtual especializada em Pokémon TCG

**Documento de briefing e pedido de desenvolvimento para uso com Gemini**  
**Versão:** 1.0  
**Data de referência:** 14 de dezembro de 2026  
**Status:** Escopo inicial do MVP — sujeito à validação comercial com o proprietário da loja  
**Nome da loja:** `[NOME DA LOJA — preencher quando confirmado]`


## COMO USAR ESTE DOCUMENTO

Este documento deve ser entregue ao Gemini como briefing principal do projeto. Ele descreve o produto a construir, os limites da primeira versão, as jornadas de uso, as regras de negócio, os requisitos mobile, a integração de pagamento e os critérios de aceite.

**Instrução central ao Gemini:** atue como engenheiro de software full-stack sênior, arquiteto de aplicações e designer de produto digital. Use este documento como fonte de verdade. Antes de escrever ou alterar código, inspecione o repositório existente e identifique o que já está implementado. Não recomece o projeto nem substitua tecnologias sem explicar a necessidade. Não gere apenas telas ilustrativas: implemente fluxos funcionais, com validações, persistência, estados de carregamento, tratamento de erros e segurança.

Quando uma informação comercial ainda não estiver confirmada pelo proprietário, não invente. Use uma configuração provisória claramente identificada, deixe o dado editável e registre a decisão pendente. Faça perguntas apenas quando a resposta for realmente necessária para continuar com segurança; nos demais casos, prossiga com a opção mais simples e documente a premissa.

Trabalhe em etapas pequenas e verificáveis. Ao final de cada etapa, informe os arquivos criados/alterados, o que está funcionando, como testar e o que ainda depende de credenciais ou decisões externas. Não declare uma integração como concluída sem executar testes reais no ambiente de teste do fornecedor.


# 1. VISÃO DO PRODUTO

## 1.1 Objetivo

Construir uma loja virtual própria, responsiva e mobile-first para uma loja física de TCG localizada em Valparaíso de Goiás, inicialmente especializada em Pokémon Trading Card Game.

O site deverá permitir que visitantes conheçam a loja, pesquisem o catálogo, consultem disponibilidade e preço, criem uma conta, façam pedidos, paguem online e acompanhem o andamento da compra. O proprietário deverá conseguir administrar os produtos, o estoque, os pedidos e as conversas com clientes sem precisar editar código.

O site é uma loja de um único vendedor. Não é um marketplace com vários lojistas.

## 1.2 Objetivos principais do MVP

1. Dar à loja uma presença digital profissional e confiável.
2. Tornar o catálogo pesquisável e fácil de usar, especialmente em celulares.
3. Permitir a venda de cartas avulsas, produtos lacrados, decks, acessórios e códigos digitais.
4. Permitir que o proprietário cadastre e atualize produtos e estoque por um painel administrativo.
5. Permitir que o cliente faça pedidos e pague online por meios habilitados pelo provedor — com objetivo de oferecer Pix, cartão de crédito e cartão de débito.
6. Dar ao cliente uma área para acompanhar pedidos e conversar com a loja.
7. Reduzir erros de estoque e impedir que a mesma unidade seja vendida para dois clientes.

## 1.3 Princípios do produto

- **Mobile primeiro:** desenhar primeiro para telas de 360–430 px de largura e adaptar para tablets e desktop.
- **Compra simples:** poucas etapas, linguagem clara e sem exigir cadastro para navegar.
- **Confiança:** apresentar fotos reais, condição das cartas, idioma, preço, disponibilidade, informações da loja e formas de contato.
- **Administração simples:** o proprietário deve conseguir cadastrar um produto sem conhecimento técnico.
- **Estoque verdadeiro:** preço e quantidade devem ser validados no servidor no momento da compra.
- **Segurança por padrão:** nenhum segredo, token privado ou dado de cartão pode ficar exposto no navegador.
- **Evolução sem reconstrução:** permitir novos jogos e categorias no modelo de dados, mesmo que a primeira operação seja centrada em Pokémon.

## 1.4 O que caracteriza uma primeira versão bem-sucedida

O MVP estará pronto quando o proprietário conseguir cadastrar produtos, atualizar estoque, receber e administrar pedidos, responder clientes e quando um cliente conseguir pesquisar, adicionar produtos ao carrinho, concluir um pedido e visualizar seu status. A confirmação de pagamento deverá ocorrer de forma confiável, e a interface deverá funcionar bem em celular.


# 2. ESCOPO E LIMITES DA PRIMEIRA ENTREGA

## 2.1 Incluído no MVP

- Site institucional e loja virtual em português do Brasil.
- Página inicial com apresentação da loja, destaques e produtos recentes.
- Catálogo de produtos com categorias, busca, filtros e ordenação.
- Página individual de produto.
- Carrinho persistente durante a navegação.
- Cadastro, login, logout e recuperação de senha.
- Área do cliente com perfil básico, pedidos e conversas.
- Checkout integrado a um provedor de pagamento.
- Pix e cartões, conforme disponibilidade efetiva na conta comercial e na solução escolhida.
- Painel administrativo protegido.
- Cadastro, edição, publicação, desativação e controle de estoque dos produtos.
- Gestão de pedidos e atualização de etapas de atendimento.
- Chat textual simples entre cliente e loja.
- Registro de interesse por produto indisponível, para o proprietário medir a procura.
- Página Sobre/Contato com endereço, horários, WhatsApp e instruções para encontrar a loja.
- SEO técnico básico, metadados e sitemap.
- Políticas e informações obrigatórias fornecidas e aprovadas pelo proprietário.

## 2.2 Não incluído na primeira entrega

Não desenvolver neste MVP, a menos que haja contratação e aprovação de novo escopo:

- Marketplace com múltiplos vendedores.
- Aplicativo Android ou iOS nativo.
- Sistema de torneios, inscrições, ligas, rankings ou pareamento competitivo.
- Construtor de decks ou simulador de partidas.
- Leitor de cartas por câmera, OCR ou reconhecimento automático.
- Precificação automática de cartas por mercado externo.
- Compra automática de cartas de fornecedores ou integração com distribuidores.
- Gestão de consignação, troca, leilão ou compra de coleção de clientes.
- Sistema fiscal/ERP, emissão de nota fiscal ou contabilidade.
- Integração completa com transportadoras, geração automática de etiquetas e rastreamento em tempo real.
- Programa de pontos, cashback, assinatura ou clube de vantagens.
- Cupons avançados, campanhas automatizadas e recuperação de carrinho por e-mail/SMS.
- Notificações push, aplicativo instalável com recursos avançados ou central omnichannel.
- Chat com áudio, chamadas, envio de arquivos, fotos ou múltiplos atendentes.
- Importação em massa de centenas de produtos por planilha, salvo se aprovada como melhoria.
- Entrega automática de códigos digitais por cofre de códigos. No MVP, códigos poderão ser cadastrados como produtos, mas o envio do código ao comprador será manual pelo proprietário após a confirmação do pagamento.

## 2.3 Premissas provisórias

Como o modelo comercial ainda será confirmado com o proprietário, adotar temporariamente estas premissas:

1. A loja vende apenas produtos que controla e possui em estoque. Não há venda sob encomenda nem estoque de terceiros no MVP.
2. O catálogo público mostra somente produtos publicados e disponíveis; produtos esgotados podem continuar visíveis com indicação de indisponibilidade e botão “Tenho interesse”.
3. O cliente pode navegar sem login. Para finalizar compra, acompanhar pedidos e usar o chat, deverá entrar ou criar uma conta.
4. A primeira versão terá retirada na loja e uma modalidade de entrega configurada pelo proprietário. O valor e a regra de entrega devem estar claros antes do pagamento.
5. A loja é responsável pela conta do provedor de pagamento, pelo catálogo, pelas fotos, pelos preços, pelas condições das cartas, pelo estoque, pelo envio e pelo atendimento.
6. O proprietário fornecerá nome comercial, logotipo (se houver), endereço completo, horário, WhatsApp, fotos, políticas e dados comerciais necessários.

Não tratar essas premissas como decisões confirmadas. Registrar as respostas no arquivo `DECISOES_PENDENTES.md` ou em seção equivalente do projeto.


# 3. TECNOLOGIA E ORGANIZAÇÃO DA APLICAÇÃO

## 3.1 Frontend

- Utilizar **React com TypeScript**.
- Utilizar **Vite** para a aplicação web, salvo se o repositório existente já tiver uma estrutura equivalente e funcional.
- Criar componentes reutilizáveis para cabeçalho, navegação, cards de produto, filtros, formulários, alertas, modais, carrinho, estados vazios e carregamento.
- Organizar as páginas por rota, evitando concentrar todo o sistema em um único componente.
- Utilizar roteamento para páginas públicas, páginas do cliente e painel administrativo.
- Usar tipagem explícita para produtos, variantes, pedidos, pagamento, mensagens e respostas de API.
- Centralizar chamadas à API em serviços/hooks organizados. Não espalhar `fetch` e regras de negócio em componentes visuais.
- Utilizar validação de formulários no cliente para boa experiência, repetindo validações essenciais no servidor.
- Evitar dependências desnecessárias e não instalar bibliotecas sem explicar sua função.

Bibliotecas que podem ser consideradas, sem obrigação de uso: React Router para rotas; TanStack Query para consultas e cache; React Hook Form e Zod para formulários e validação. O Gemini deverá justificar qualquer dependência adicional.

## 3.2 Backend e persistência

O projeto precisa de uma camada de servidor/API para operações privilegiadas, como criar pedidos, validar preços e estoque, criar cobranças, receber webhooks e verificar permissões administrativas.

O frontend nunca deve ser a autoridade para:

- preço final;
- quantidade disponível;
- total do pedido;
- aprovação de pagamento;
- permissão de administrador;
- cancelamento ou liberação de estoque.

Persistir os dados em banco relacional. A implementação pode utilizar o serviço de banco/autenticação escolhido pelo desenvolvedor, mas deve preservar as regras deste documento. Regras de acesso precisam ser aplicadas no servidor e, quando disponível, também no banco.

## 3.3 Organização sugerida do código

Separar, no mínimo:

- `components/`: componentes visuais reutilizáveis.
- `pages/` ou `routes/`: páginas e rotas.
- `features/catalog/`: catálogo, busca e filtros.
- `features/cart/`: carrinho.
- `features/auth/`: autenticação e sessão.
- `features/orders/`: pedidos e histórico.
- `features/chat/`: conversas e mensagens.
- `features/admin/`: painel administrativo.
- `services/`: comunicação com APIs externas.
- `schemas/`: validações e contratos.
- `types/`: tipos compartilhados.
- `server/` ou `api/`: endpoints seguros e webhooks.
- `tests/`: testes automatizados.

A estrutura final pode mudar se houver uma razão técnica clara, mas deve continuar modular e legível.

## 3.4 Qualidade de implementação

- TypeScript sem uso indiscriminado de `any`.
- Componentes pequenos e com responsabilidade clara.
- Tratamento de erros de rede e erros de validação.
- Estados de carregamento, vazio, sucesso e falha.
- Variáveis sensíveis apenas no ambiente de servidor.
- Arquivo de exemplo de variáveis de ambiente sem segredos reais.
- README com instalação, execução, testes e configuração das integrações.
- Migrações/versionamento do esquema do banco.
- Logs úteis, sem registrar senhas, tokens privados, CVV ou dados completos de cartão.


# 4. EXPERIÊNCIA VISUAL E REQUISITOS MOBILE

## 4.1 Direção visual

Criar uma identidade visual própria para a loja, com aparência moderna, organizada e ligada ao universo de TCG. A interface deve valorizar as cartas e os produtos, sem competir visualmente com as imagens.

Direção recomendada:

- Base escura grafite ou azul-marinho profundo, com superfícies ligeiramente mais claras.
- Uma cor de destaque forte, preferencialmente amarelo/dourado ou outra cor alinhada ao logotipo da loja.
- Texto de alto contraste e tamanhos confortáveis.
- Cards com bordas discretas e cantos moderadamente arredondados.
- Ícones consistentes e rótulos claros.
- Animações leves, apenas quando ajudam a indicar uma ação.

Não copiar logotipos, ilustrações, textos, layout proprietário ou identidade visual de outras lojas. Usar as referências apenas para estudar organização de catálogo e jornada de compra.

## 4.2 Prioridade mobile

Projetar e validar primeiro em largura de 360 px, 390 px e 430 px. Depois adaptar para tablet e desktop. Não criar uma versão desktop que simplesmente encolhe no celular.

Requisitos mínimos:

- Layout sem rolagem horizontal da página.
- Botões importantes fáceis de alcançar com o polegar.
- Alvos de toque preferencialmente com 44–48 px de altura/largura; nunca ignorar as recomendações mínimas de acessibilidade da WCAG.
- Campos de formulário com altura, espaçamento e teclado apropriados.
- Evitar textos muito pequenos, especialmente preço, condição, idioma e estoque.
- Imagens com proporção reservada para evitar saltos de layout.
- Filtros em painel inferior/modal no celular, sem ocupar permanentemente a tela.
- Modais adaptados a telas pequenas, com botão de fechar sempre visível.
- Barra de ação inferior fixa apenas quando trouxer benefício real, respeitando a área segura do aparelho.
- Não depender de hover; toda ação deve funcionar por toque.

## 4.3 Navegação mobile — proposta concreta

**Cabeçalho superior (aprox. 56–64 px):**

- Logo/nome da loja alinhado à esquerda.
- Ícone de carrinho com contador alinhado à direita.
- Botão de menu ou conta, conforme espaço.

**Área de busca logo abaixo do cabeçalho:**

- Campo de busca quase na largura total.
- Placeholder: “Buscar cartas, coleções e produtos”.
- Ícone de lupa e botão para limpar a busca.

**Navegação principal no celular:**

- Barra inferior com quatro destinos: Início, Catálogo, Carrinho e Conta.
- O item ativo deve ter destaque visual e rótulo textual.
- O chat fica dentro da área Conta/Pedidos, não como uma quinta opção obrigatória.
- Páginas institucionais, categorias secundárias e contato ficam no menu.

**Navegação desktop:**

- Logo à esquerda.
- Links Início, Catálogo, Sobre a loja e Contato.
- Busca em posição destacada.
- Conta e Carrinho à direita.

Se a barra inferior prejudicar a área útil ou criar conflito com o CTA, propor alternativa e justificar antes de remover a navegação principal.

## 4.4 Catálogo mobile

- Grade de **duas colunas** em celulares comuns.
- Imagens de cartas em proporção vertical aproximada de carta colecionável; usar `object-fit: contain` para não cortar a carta.
- Nome com até duas linhas, categoria/coleção em texto secundário, condição/idioma quando aplicável, preço em destaque e disponibilidade.
- Botão de adicionar ao carrinho ou abrir detalhes com área de toque adequada.
- Filtros acionados por botão “Filtrar”, abrindo painel inferior.
- Ordenação por relevância/recente, menor preço e maior preço.
- Chips mostrando filtros ativos e ação “Limpar”.
- Paginação ou carregamento incremental; evitar renderizar catálogo inteiro de uma vez.

## 4.5 Página de produto mobile

- Imagem principal centralizada na parte superior.
- Nome do produto e preço próximos da imagem.
- Para carta avulsa, mostrar condição, idioma, coleção, número da carta, raridade e acabamento de forma explícita.
- Se houver uma única unidade, mostrar “1 unidade disponível”.
- Se esgotado, desativar compra e exibir “Avise-me quando estiver disponível” ou “Tenho interesse”.
- Seletor de quantidade com botões `–` e `+`, limitado ao estoque real.
- Botão principal “Adicionar ao carrinho”.
- Em telas pequenas, considerar uma barra fixa inferior com preço e CTA, sem esconder conteúdo nem cobrir campos.
- Detalhes adicionais em blocos recolhíveis: descrição, condição, idioma, envio/retirada e informações da loja.

## 4.6 Checkout mobile

- Uma coluna, sem banners ou promoções concorrentes.
- Resumo do pedido sempre acessível.
- Formulários com rótulos visíveis e teclado de entrada adequado.
- Endereço com preenchimento simples e validação de CEP quando aplicável.
- Mostrar frete, descontos (se existirem), subtotal e total antes do pagamento.
- Botão de confirmação grande e claro.
- Exibir claramente quando o pagamento será concluído em ambiente seguro do provedor.
- Não apagar o carrinho quando houver falha de pagamento.

## 4.7 Painel administrativo mobile

O administrador também pode usar o celular. Não entregar um painel que só funcione em desktop.

- Menu administrativo recolhível.
- Listas em formato de cards no celular, não tabelas espremidas.
- Formulário de produto dividido em seções curtas.
- Upload de foto por câmera/galeria do celular.
- Botões Salvar/Publicar fixos ou fáceis de encontrar.
- Pedidos com status em destaque e ações sem menus minúsculos.
- Caixa de entrada do chat com lista de conversas e tela de conversa em largura total.


# 5. PÁGINAS E FUNCIONALIDADES

## 5.1 Página inicial

Deve conter:

1. Cabeçalho e busca.
2. Banner compacto com nome da loja, foco em Pokémon TCG e CTA “Ver catálogo”.
3. Categorias rápidas: Cartas avulsas, Selados, Decks, Acessórios e Códigos.
4. Produtos em destaque, configuráveis pelo administrador.
5. Novidades/últimos produtos cadastrados.
6. Pequeno bloco de confiança: compra online, atendimento e retirada/entrega — somente prometer serviços realmente oferecidos.
7. Apresentação resumida da loja e link para “Sobre nós”.
8. Rodapé com contato, localização, horário, políticas e redes sociais.

Evitar carrosséis automáticos pesados. Preferir grades e seções simples. Se houver carrossel horizontal, deve permitir controle manual e não ser necessário para entender o conteúdo.

## 5.2 Catálogo

Categorias iniciais sugeridas:

- Cartas avulsas.
- Produtos lacrados.
- Boosters e blisters.
- Boxes/coleções especiais (por exemplo, caixas com carta promocional e boosters).
- Decks e produtos de Liga.
- Acessórios (Deck Box, sleeves, playmat etc.).
- Códigos digitais.
- Promoções.

As categorias devem ser editáveis ou extensíveis. Não fixar toda a lógica em nomes hardcoded.

### Busca

- Buscar por nome do produto/carta, coleção, número da carta e SKU.
- Ignorar diferenças de maiúsculas/minúsculas e espaços extras.
- Exibir sugestões ou resultados conforme o usuário digita, com atraso curto para evitar requisições excessivas.
- Mostrar estado “Nenhum produto encontrado” e sugerir limpar filtros.

### Filtros iniciais

Para cartas avulsas:

- Coleção/expansão.
- Raridade.
- Condição.
- Idioma.
- Acabamento (normal, holo, reverse holo e outros definidos pela loja).
- Faixa de preço.
- Disponibilidade.

Para produtos lacrados/acessórios:

- Categoria.
- Jogo.
- Faixa de preço.
- Disponibilidade.

Não mostrar filtros sem utilidade para a categoria selecionada.

## 5.3 Cadastro de produto — campos

O cadastro precisa aceitar diferentes tipos de produto, sem forçar todos a terem os mesmos campos.

**Campos comuns:**

- Nome/título.
- Descrição.
- Categoria.
- Jogo (começar com Pokémon TCG; permitir adicionar outro jogo no futuro).
- Preço em BRL.
- Quantidade disponível.
- SKU/código interno.
- Imagem principal e imagens adicionais opcionais.
- Status: rascunho, publicado, pausado ou esgotado.
- Destaque/promoção (opcional).

**Campos específicos de carta avulsa:**

- Nome da carta.
- Coleção/expansão.
- Número da carta e total da coleção, quando aplicável.
- Raridade.
- Idioma (Português, Inglês, Japonês, outro).
- Condição física, com escala definida pela loja (ex.: NM, LP, MP, HP, Danificada).
- Acabamento/variante (normal, holo, reverse holo, promo etc.).
- Observações sobre defeitos ou marcas, especialmente quando não estiver Near Mint.

**Campos específicos de lacrados/decks/acessórios:**

- Tipo do produto.
- Edição/coleção, quando aplicável.
- Idioma, quando aplicável.
- Estado de conservação/lacrado.
- Peso e dimensões, caso sejam necessários para frete futuro.

**Códigos digitais:**

- O produto pode aparecer no catálogo como item digital.
- Não exibir o código na página pública.
- No MVP, o administrador enviará o código manualmente pela conversa do pedido após o pagamento aprovado.
- Não implementar entrega automática nem expor uma lista de códigos no frontend.

## 5.4 Página individual do produto

Exibir:

- Fotos reais do item ou imagem autorizada.
- Nome.
- Preço.
- Disponibilidade.
- Descrição.
- Metadados pertinentes à categoria.
- Quantidade selecionável quando houver mais de uma unidade.
- CTA de adicionar ao carrinho.
- Informação de retirada/entrega.
- Link para perguntar sobre o produto.

Para cartas avulsas, a condição e o idioma devem aparecer antes do CTA, e não escondidos no fim da página.

## 5.5 Carrinho

- Mostrar imagem, nome, condição/idioma quando for carta, preço unitário, quantidade e subtotal por item.
- Permitir alterar quantidade respeitando o estoque.
- Permitir remover itens.
- Mostrar subtotal e estimativa de entrega quando disponível.
- Mostrar aviso se preço/estoque tiver mudado desde a inclusão.
- Manter carrinho durante navegação e após login, quando tecnicamente possível.
- Validar o carrinho novamente no servidor antes de gerar o pedido.

## 5.6 Conta do cliente e autenticação

Funcionalidades:

- Criar conta com nome, e-mail e senha.
- Login por e-mail e senha.
- Logout.
- Recuperação de senha.
- Exibir dados básicos do perfil.
- Atualizar nome e telefone, se coletado.
- Consultar pedidos anteriores.
- Abrir conversa com a loja.

Regras:

- Visitante pode ver e buscar produtos sem login.
- O login será solicitado ao avançar para concluir pedido ou acessar dados pessoais.
- Após autenticar, retornar o usuário ao fluxo que estava realizando.
- Não armazenar senha em texto puro.
- Proteger rotas e dados por usuário no servidor/banco.
- Criar papel/role de administrador separado do papel de cliente. A criação de administradores não pode ser aberta ao público.

Não incluir login social no MVP.

## 5.7 Minha conta / Meus pedidos

- Lista de pedidos com número, data, valor e status.
- Detalhe do pedido com itens, condição/idioma, quantidades, pagamento, entrega/retirada e histórico de status.
- Link “Conversar sobre este pedido”.
- Exibir estados em linguagem simples: Aguardando pagamento, Pagamento aprovado, Em preparação, Pronto para retirada, Enviado, Concluído, Cancelado ou Reembolsado.
- O status financeiro deve ser separado do status de atendimento/logística.

## 5.8 Sobre a loja / contato / como chegar

A loja física fica em um prédio e pode não ser óbvia para quem passa na rua. A página deve reduzir essa dificuldade.

Incluir, após receber informações do proprietário:

- Nome e breve apresentação da loja.
- Endereço completo.
- Andar, sala/conjunto e instruções de acesso.
- Foto da fachada/entrada ou referência visual autorizada.
- Ponto de referência para chegar ao prédio.
- Horários de funcionamento.
- Botão de abrir rota no Google Maps.
- Botão de contato pelo WhatsApp.
- Redes sociais oficiais.

Não inventar endereço, horário, telefone, redes ou instruções. Usar campos provisórios até o proprietário confirmar.

## 5.9 Rodapé e páginas institucionais

Links para:

- Sobre a loja.
- Contato.
- Como chegar.
- Política de privacidade.
- Termos de uso/compra.
- Política de entrega e retirada.
- Política de troca, devolução e arrependimento.

O conteúdo jurídico deve ser fornecido ou validado pelo proprietário. O desenvolvedor não deve inventar CNPJ, razão social, endereço, prazos ou promessas comerciais.


# 6. PAINEL ADMINISTRATIVO

## 6.1 Acesso

- Rota administrativa protegida.
- Somente usuários com papel `admin` podem entrar.
- Não mostrar links de administração para clientes.
- Validar permissão no servidor em cada operação; esconder botão no frontend não é segurança.

## 6.2 Visão geral

Exibir resumo enxuto:

- Pedidos novos/aguardando ação.
- Pedidos pagos.
- Conversas não lidas.
- Produtos com estoque baixo ou esgotados.
- Solicitações de interesse em produtos.

Não criar gráficos financeiros complexos ou relatórios contábeis no MVP.

## 6.3 Gerenciamento de produtos

O administrador poderá:

- Criar produto.
- Editar dados e preço.
- Enviar/substituir imagens.
- Publicar, pausar ou arquivar produto.
- Alterar quantidade disponível.
- Marcar como destaque/promoção.
- Filtrar por categoria, status e estoque.
- Ver histórico básico de alterações de estoque.

Ao excluir ou arquivar um produto já vendido, preservar o registro histórico associado a pedidos antigos. Preferir arquivamento lógico a exclusão definitiva.

## 6.4 Gerenciamento de pedidos

- Listar pedidos por data e status.
- Abrir detalhe com cliente, itens, valores, pagamento e entrega.
- Atualizar status operacional do pedido.
- Registrar código de rastreio manualmente quando aplicável.
- Marcar pedido como pronto para retirada ou enviado.
- Abrir conversa vinculada ao pedido.
- Não permitir que o administrador altere manualmente o status do pagamento para “aprovado” sem confirmação real do provedor. Exceções de pagamento presencial, se forem desejadas, exigem fluxo separado e registro auditável.

## 6.5 Caixa de entrada / chat

- Listar conversas por atividade recente.
- Indicar mensagens não lidas.
- Filtrar por conversa geral ou conversa ligada a pedido.
- Mostrar cliente e, quando houver, número do pedido/produto.
- Responder em texto.
- Marcar mensagens como lidas.
- Atualizar mensagens em tempo real ou com atualização frequente confiável.

## 6.6 Solicitações de produtos

Quando um produto estiver esgotado, o cliente logado poderá clicar em “Tenho interesse”. Registrar cliente, produto, data e status da solicitação. O administrador poderá consultar e marcar como atendida. Não prometer aviso automático no MVP, a menos que seja implementado e testado um mecanismo real de notificação.


# 7. CHAT ENTRE CLIENTE E LOJA

## 7.1 Objetivo

Oferecer um canal de confiança para perguntas sobre cartas, produtos, pedidos e entrega, sem substituir o WhatsApp.

## 7.2 Funcionamento

- Cliente precisa estar autenticado.
- O cliente pode iniciar uma conversa a partir de um produto ou de um pedido.
- Uma conversa pode estar vinculada a um produto, a um pedido ou ser geral.
- O cliente só pode visualizar as próprias conversas.
- O administrador pode visualizar e responder às conversas da loja.
- Mensagens devem mostrar autor, data/hora e conteúdo.
- Mostrar estado vazio, carregando, erro e mensagem enviada.
- Impedir envio de mensagem vazia e limitar tamanho.
- Guardar histórico.

## 7.3 Limites do MVP

Somente mensagens de texto. Não incluir anexos, áudio, chamadas, criptografia ponta a ponta própria, bots ou múltiplos departamentos. Disponibilizar também botão WhatsApp com link oficial informado pela loja.


# 8. PEDIDOS, ESTOQUE E REGRAS DE NEGÓCIO

## 8.1 Criação do pedido

No momento de finalizar:

1. O servidor recebe IDs dos produtos e quantidades.
2. O servidor consulta novamente preço, publicação e disponibilidade.
3. O servidor calcula subtotal, entrega e total; nunca confiar nos valores enviados pelo navegador.
4. O servidor cria um snapshot dos itens e preços no pedido.
5. O servidor reserva as quantidades de maneira atômica para impedir venda duplicada.
6. O servidor inicia o pagamento.
7. O cliente recebe o endereço/experiência de pagamento.

## 8.2 Reserva de estoque

A mesma unidade não pode ser comprada por duas pessoas ao mesmo tempo.

Implementar reserva de estoque por operação transacional/atômica. A reserva deve possuir prazo e ser liberada se o pagamento expirar, for cancelado ou definitivamente recusado. Se o pagamento estiver em análise, não liberar o estoque sem antes consultar o estado real da transação. Reprocessar notificações sem duplicar baixa ou devolução de estoque.

Para cartas únicas, quantidade disponível deve ser sempre inteira e não negativa. Para o MVP, não aceitar quantidade maior que a disponível.

## 8.3 Snapshot histórico

Guardar no item do pedido cópia do nome, SKU, preço, condição, idioma e demais características relevantes no momento da compra. Alterações futuras no produto não devem reescrever o histórico do pedido.

## 8.4 Estados separados

**Status do pagamento:** pendente, em processamento/análise, aprovado, recusado, cancelado, reembolsado.

**Status do pedido:** aguardando pagamento, confirmado, em preparação, pronto para retirada, enviado, concluído, cancelado.

Não misturar os dois campos. Um pagamento pode estar aprovado enquanto o pedido ainda está em preparação.

## 8.5 Histórico e auditoria

Registrar, no mínimo:

- Mudanças manuais de estoque.
- Mudanças de status operacional de pedidos.
- Criação/cancelamento de pedido.
- Eventos recebidos do provedor de pagamento.
- Administrador responsável por ações manuais.


# 9. PAGAMENTOS — INTEGRAÇÃO PRIORITÁRIA

## 9.1 Provedor indicado

Usar **Mercado Pago**, começando pela documentação oficial do Checkout Pro via Orders API, que atualmente apresenta esse fluxo como caminho recomendado em relação ao fluxo clássico de preferências. A integração deverá ser feita no servidor, e o navegador apenas iniciará a jornada de pagamento.

Documentação principal:  
https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-orders/overview

Referência de API:  
https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-pro-orders/overview

## 9.2 Meios desejados

O objetivo comercial é oferecer:

- Pix.
- Cartão de crédito.
- Cartão de débito.

A disponibilidade concreta pode variar de acordo com a solução de checkout, país, conta do vendedor, bandeiras e configuração do provedor. Antes de afirmar que os três meios estão ativos, verificar a documentação vigente e testar na conta comercial do proprietário. Não simular um método que o provedor não disponibiliza.

## 9.3 Experiência de pagamento recomendada para o MVP

Começar com Checkout Pro hospedado pelo Mercado Pago: o cliente monta o pedido no site, confirma os dados e é redirecionado para a página segura de pagamento do provedor. Depois retorna ao site para visualizar o resultado atualizado.

Essa opção reduz a necessidade de a loja coletar dados sensíveis de cartão e tende a ser mais simples de colocar em produção com segurança. Explicar visualmente que a etapa de pagamento será concluída no ambiente seguro do Mercado Pago.

Se o requisito comercial for que o formulário de cartão permaneça dentro do domínio da loja, avaliar como fase alternativa o Checkout Transparente/Checkout Bricks, com Card Payment Brick para cartão e integração de Pix conforme documentação oficial. Não construir campos próprios de número de cartão, validade e CVV. Não misturar duas estratégias sem necessidade.

Documentação Checkout Bricks:  
https://www.mercadopago.com.br/developers/pt/docs/checkout-bricks/overview

Card Payment Brick:  
https://www.mercadopago.com.br/developers/pt/docs/checkout-bricks/card-payment-brick/introduction

## 9.4 Fluxo técnico obrigatório

1. Criar pedido pendente no servidor com `order_id` interno.
2. Revalidar preços e estoque no servidor.
3. Criar cobrança/order no Mercado Pago pelo servidor, associando o ID interno como referência externa.
4. Utilizar chave de idempotência quando exigida pelo endpoint para evitar cobranças duplicadas em tentativas repetidas.
5. Redirecionar o cliente para o checkout seguro.
6. Receber notificação por webhook.
7. Validar a assinatura/origem do webhook conforme a documentação atual do Mercado Pago.
8. Consultar o pagamento/order no provedor para confirmar o status real.
9. Atualizar pagamento e pedido de forma idempotente.
10. Confirmar ou liberar a reserva de estoque conforme o estado final.
11. Exibir ao cliente um status claro e consistente.

Webhook e validação:  
https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-orders/resources/notifications/webhooks

## 9.5 Regras obrigatórias de segurança

- Nunca guardar número completo do cartão, CVV ou senha bancária.
- Nunca expor access token, chave secreta ou credencial privada no código frontend.
- Nunca confiar apenas na URL de retorno ou na tela “Pagamento aprovado”.
- Validar assinatura do webhook e consultar o status no provedor.
- Tratar webhooks repetidos sem duplicar atualizações.
- Registrar IDs de transação e referência interna, sem guardar dados de cartão.
- Testar pagamentos aprovados, recusados, pendentes, cancelados e notificações repetidas.
- As credenciais de produção devem pertencer à conta comercial do proprietário, não à conta pessoal do desenvolvedor.

## 9.6 Condição para liberar produção

A loja só deve anunciar Pix, crédito e débito como disponíveis depois de realizar compras de teste e confirmar que cada modalidade requerida aparece e é processada na configuração real do vendedor. Caso débito não esteja disponível no fluxo escolhido, registrar a limitação e apresentar a alternativa antes de publicar.


# 10. ENTREGA E RETIRADA

## 10.1 MVP

A implementação deverá suportar:

- Retirada gratuita na loja física, se confirmada pelo proprietário.
- Uma ou mais regras simples de entrega configuradas pelo administrador (por exemplo: valor fixo por região ou valor informado manualmente antes do pagamento).
- Exibição do custo de entrega antes de o cliente pagar.
- Endereço de entrega salvo no pedido como snapshot.
- Informações de retirada: endereço, horário e instruções.

Não permitir que o cliente pague sem conhecer o total, incluindo a entrega quando aplicável.

## 10.2 Integração futura possível

Avaliar **Melhor Envio** caso o proprietário queira cotação automática, compra de frete, etiqueta e rastreamento. Isso não deve ser presumido como requisito de lançamento, pois depende de conta, origem, dimensões/peso dos pacotes e operação definida.

Documentação oficial:  
https://docs.melhorenvio.com.br/reference/introducao-api-melhor-envio

Guia de integração:  
https://docs.melhorenvio.com.br/docs/introducao-a-integracao

## 10.3 Decisão pendente do proprietário

Confirmar se a loja fará apenas retirada local, entrega local, envio nacional ou uma combinação. Confirmar também quem embala, quem paga o frete, quais transportadoras serão utilizadas e de onde sairão os pacotes.


# 11. API DE DADOS DE CARTAS POKÉMON

## 11.1 Recomendação para o MVP

O catálogo comercial da loja deve ser a fonte de verdade para nome anunciado, preço, condição, idioma, quantidade, fotos e disponibilidade. Não usar preço externo como preço de venda e não importar estoque automaticamente.

Para facilitar cadastro e preenchimento de metadados, pode-se avaliar a **TCGdex API** como ferramenta auxiliar para pesquisar nome da carta, coleção, número e raridade. Endpoint base documentado para português:  
https://api.tcgdex.net/v2/pt/cards

Documentação REST:  
https://tcgdex.dev/rest  
Busca de cartas:  
https://tcgdex.dev/rest/cards  
Detalhe de uma carta:  
https://tcgdex.dev/rest/card

A TCGdex documenta respostas JSON, múltiplos idiomas e uso sem chave de API. A base é mantida pela comunidade e pode conter dados ou imagens ausentes/incorretos; os dados precisam ser conferidos pelo administrador.

## 11.2 Limites e direitos de uso

A API de cartas é opcional e não bloqueia o lançamento. Não usar imagens de cartas obtidas por API no catálogo comercial sem confirmar previamente as permissões e os direitos de uso aplicáveis. Imagens e marcas Pokémon pertencem aos respectivos titulares. Preferir fotos próprias dos produtos reais da loja ou materiais cuja utilização comercial tenha sido autorizada.

Não recomendar a antiga Pokémon TCG API (`pokemontcg.io`) como dependência de projeto novo: a própria documentação informa que ela foi descontinuada e direciona novos usuários para outra solução. Não integrar API descontinuada.

## 11.3 Comportamento desejado se a API for implementada

- A busca externa deve ser auxiliar no painel administrativo, nunca substituir cadastro manual.
- Ao selecionar uma carta, preencher apenas campos sugeridos.
- O administrador precisa revisar e confirmar todos os campos.
- Preço, condição, idioma real da cópia, acabamento, quantidade e SKU sempre serão informados pela loja.
- Guardar o identificador externo apenas como referência opcional.
- Se a API estiver indisponível, o cadastro manual deve continuar funcionando.


# 12. MODELO DE DADOS — ENTIDADES SUGERIDAS

O esquema final pode variar, mas deve representar claramente estas entidades:

| Entidade | Finalidade |
|---|---|
| `users/profiles` | Identidade e dados básicos do cliente/administrador |
| `roles` | Papel e permissões de acesso |
| `categories` | Categorias editáveis |
| `games` | Pokémon TCG e futuros jogos |
| `products` | Produto principal, descrição, tipo, preço e publicação |
| `product_variants` | Variações de carta/produto, condição, idioma, acabamento e SKU quando necessário |
| `product_images` | Fotos próprias/autorizadas |
| `inventory_movements` | Histórico de entradas, saídas e ajustes |
| `addresses` | Endereços do cliente |
| `orders` | Pedido, cliente, totais, entrega e status |
| `order_items` | Snapshot dos produtos, quantidades e preços comprados |
| `payments` | Referências e estados do pagamento |
| `payment_events` | Eventos/webhooks processados e deduplicação |
| `inventory_reservations` | Reservas temporárias de estoque durante checkout |
| `conversations` | Conversas gerais ou ligadas a pedido/produto |
| `messages` | Mensagens da conversa |
| `product_interest_requests` | Registro de interesse em produto esgotado |
| `store_settings` | Nome, contato, endereço, horários e regras de entrega |

Regras estruturais:

- Valores monetários devem ser armazenados em centavos inteiros ou tipo decimal apropriado, sem cálculos imprecisos com ponto flutuante no navegador.
- `order_items` deve preservar snapshot do item no momento da compra.
- Estoque nunca pode ficar negativo.
- SKU deve ser único quando usado para identificar uma unidade/variação.
- Cartas com condição/idioma/acabamento diferentes devem poder ser cadastradas como variações/listagens distintas.
- Produtos arquivados não devem desaparecer do histórico de pedidos.


# 13. SEO, DESEMPENHO E DESCOBERTA

## 13.1 SEO técnico básico

- URLs amigáveis por produto e categoria.
- Título e descrição únicos por página.
- Metadados Open Graph para compartilhamento.
- `robots.txt` e sitemap XML.
- Canonical URL quando aplicável.
- Páginas de produto com conteúdo legível e indexável.
- Dados estruturados `Product` e `Offer` em páginas individuais, somente com preço e disponibilidade reais.
- Configuração do Google Search Console após domínio e propriedade serem confirmados.

Documentação Google para dados estruturados de produtos/merchant listings:  
https://developers.google.com/search/docs/appearance/structured-data/merchant-listing

Documentação Google para product snippets:  
https://developers.google.com/search/docs/appearance/structured-data/product-snippet

SEO não garante primeira posição no Google. O objetivo é facilitar rastreamento, compreensão e exibição elegível quando as regras do Google forem atendidas.

## 13.2 Desempenho

- Imagens comprimidas e servidas em formatos modernos quando possível.
- Lazy loading em imagens fora da primeira tela.
- Dimensões de imagem definidas para evitar layout shift.
- Paginação/carregamento progressivo no catálogo.
- Evitar bibliotecas grandes sem necessidade.
- Estados de carregamento e feedback imediato em ações.
- Buscar boas métricas de Core Web Vitals: LCP até 2,5 s, INP abaixo de 200 ms e CLS abaixo de 0,1, como metas de boa experiência.

Referência:  
https://developers.google.com/search/docs/appearance/core-web-vitals

## 13.3 Acessibilidade

- Contraste adequado.
- Navegação por teclado.
- Foco visível.
- Labels associados aos campos.
- Texto alternativo em imagens relevantes.
- Mensagens de erro compreensíveis e próximas do campo.
- Alvos de toque confortáveis.
- Não usar apenas cor para transmitir status.

Referência: WCAG 2.2  
https://www.w3.org/TR/WCAG22/


# 14. SEGURANÇA, PRIVACIDADE E CONFORMIDADE

## 14.1 Segurança de aplicação

- Proteger rotas e operações administrativas no servidor.
- Validar toda entrada recebida pela API.
- Aplicar autorização por usuário e papel.
- Impedir que um usuário leia pedidos, endereços ou mensagens de outro usuário.
- Sanitizar conteúdo quando necessário e evitar XSS.
- Usar proteção contra abuso/rate limiting em login, cadastro, chat e endpoints sensíveis.
- Não retornar segredos nem detalhes internos de erro ao cliente.
- Manter dependências atualizadas e corrigir vulnerabilidades relevantes.
- Não deixar endpoints de administração acessíveis apenas por URL obscura.

## 14.2 Privacidade

Coletar apenas dados necessários para cadastro, pagamento, entrega, atendimento e obrigações da loja. Informar de forma clara quem controla os dados, para quais finalidades são utilizados, como exercer direitos e como entrar em contato.

A política de privacidade e os processos de tratamento de dados devem ser validados pelo proprietário, considerando a LGPD. Não inventar consentimentos genéricos nem coletar dados sem finalidade.

## 14.3 Comércio eletrônico

Antes da publicação, o proprietário deverá fornecer e validar as informações exigidas para o comércio eletrônico, incluindo identificação do fornecedor, endereço e contato, características dos produtos, preço, despesas adicionais, condições de pagamento, disponibilidade, entrega e política de arrependimento/troca/devolução.

Referências oficiais:

- Decreto nº 7.962/2013 — comércio eletrônico: https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm
- Lei nº 13.709/2018 — LGPD: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm

Este escopo técnico não substitui revisão jurídica ou contábil. O proprietário é responsável por fornecer informações comerciais corretas e validar políticas e obrigações aplicáveis.


# 15. TESTES E CRITÉRIOS DE ACEITE

O Gemini deverá criar e executar testes proporcionais ao projeto. Não considerar pronto apenas porque a página abre.

## 15.1 Catálogo e produtos

- [ ] Produto publicado aparece no catálogo.
- [ ] Produto em rascunho/pausado não aparece publicamente.
- [ ] Busca encontra por nome e número de carta.
- [ ] Filtros combinam sem quebrar resultados.
- [ ] Produto sem imagem mostra placeholder elegante.
- [ ] Carta avulsa exibe condição e idioma claramente.
- [ ] Produto esgotado não pode ser adicionado ao carrinho.

## 15.2 Carrinho e pedidos

- [ ] Cliente adiciona, remove e altera quantidade.
- [ ] Quantidade não ultrapassa estoque.
- [ ] Preço é recalculado no servidor.
- [ ] Pedido guarda snapshot do produto e preço.
- [ ] Dois clientes não conseguem comprar a mesma unidade única.
- [ ] Falha no pagamento não apaga o pedido/carrinho sem explicação.
- [ ] Cancelamento/expiração libera a reserva de estoque corretamente.

## 15.3 Autenticação e autorização

- [ ] Cliente consegue criar conta, entrar, sair e recuperar senha.
- [ ] Cliente não acessa painel administrativo.
- [ ] Cliente A não acessa pedidos, endereços ou conversas do Cliente B.
- [ ] Somente administrador cadastra/edita produtos.
- [ ] A proteção é feita no servidor/banco, não apenas visualmente.

## 15.4 Pagamentos

- [ ] Checkout é criado no servidor com total correto.
- [ ] Credenciais privadas não aparecem no navegador.
- [ ] Pagamento aprovado atualiza o sistema por webhook validado.
- [ ] Pagamento recusado/pendente/cancelado aparece corretamente.
- [ ] Webhook repetido não duplica baixa de estoque nem cria atualização repetida.
- [ ] Tela de retorno não marca pagamento como aprovado sem confirmação do provedor.
- [ ] Pix, crédito e débito são testados individualmente no ambiente de teste e confirmados com a conta do vendedor antes de produção.

## 15.5 Chat e administração

- [ ] Cliente envia mensagem e recebe resposta do administrador.
- [ ] Cliente não lê conversa de outro cliente.
- [ ] Administrador visualiza conversas e não lidas.
- [ ] Conversa vinculada a pedido exibe o número correto.
- [ ] Ajuste manual de estoque gera histórico.
- [ ] Pedido pode avançar entre status permitidos, sem misturar estado de pagamento com logística.

## 15.6 Responsividade e acessibilidade

- [ ] Validar em 360, 390, 430, 768 e 1280 px.
- [ ] Não há rolagem horizontal indevida.
- [ ] Barra fixa não cobre CTA/campos/conteúdo.
- [ ] Formulários são utilizáveis com teclado virtual.
- [ ] Navegação básica funciona com teclado.
- [ ] Foco visível e labels adequados.
- [ ] Estados de loading, vazio, sucesso e erro estão implementados.


# 16. ORDEM DE IMPLEMENTAÇÃO RECOMENDADA

Desenvolver em fatias pequenas, mantendo o projeto executável ao final de cada fase.

**Fase 0 — Leitura e planejamento**

- Inspecionar o repositório.
- Identificar stack existente e estado atual.
- Propor estrutura de diretórios, rotas e entidades.
- Registrar pendências e riscos.
- Não substituir o projeto sem justificativa.

**Fase 1 — Design system e estrutura pública**

- Tokens de cores, tipografia, espaçamentos e botões.
- Cabeçalho, navegação desktop/mobile e rodapé.
- Página inicial, Sobre/Contato e layout responsivo.

**Fase 2 — Catálogo**

- Modelo de categoria/produto/variante.
- Listagem, busca, filtros, ordenação e detalhe.
- Cadastro administrativo básico.

**Fase 3 — Conta e painel administrativo**

- Cadastro/login/recuperação.
- Perfis e papéis.
- Proteção real de rotas.
- CRUD de produtos e gestão de estoque.

**Fase 4 — Carrinho e pedidos**

- Carrinho persistente.
- Validação no servidor.
- Reservas de estoque.
- Criação do pedido e histórico.

**Fase 5 — Pagamento**

- Integrar Mercado Pago em ambiente de teste.
- Implementar webhooks validados.
- Testar estados e duplicidade de notificações.
- Só depois configurar produção.

**Fase 6 — Chat e solicitações**

- Conversas textuais.
- Inbox administrativa.
- Interesse em produto esgotado.

**Fase 7 — Entrega, SEO e acabamento**

- Regras de retirada/entrega.
- Como chegar e links de contato.
- SEO, sitemap e dados estruturados.
- Testes mobile, acessibilidade e desempenho.

**Fase 8 — Homologação e publicação**

- Testes ponta a ponta.
- Cadastro de produtos reais com autorização do proprietário.
- Teste de pedidos e pagamentos.
- Checklist de operação e treinamento curto do administrador.


# 17. ENTREGÁVEIS DO DESENVOLVIMENTO

Ao concluir, entregar:

1. Código-fonte organizado e executável.
2. Interface responsiva para celular, tablet e desktop.
3. Catálogo e páginas públicas.
4. Autenticação e área do cliente.
5. Painel administrativo.
6. CRUD de produtos e controle de estoque.
7. Carrinho, pedidos e fluxo de pagamento integrado em ambiente validado.
8. Webhook com validação e processamento idempotente.
9. Chat textual básico.
10. Configuração de retirada/entrega aprovada.
11. Políticas e informações institucionais inseridas a partir do conteúdo fornecido pelo proprietário.
12. Arquivo `.env.example` sem segredos.
13. Documentação de instalação, execução, testes e publicação.
14. Guia rápido para o proprietário: cadastrar produto, ajustar estoque, acompanhar pedido e responder conversa.
15. Lista de itens fora do escopo e melhorias sugeridas para uma segunda versão.
16. Arquivo `DECISOES_PENDENTES.md` com respostas ainda não confirmadas, premissas e decisões aprovadas durante o desenvolvimento.


# 18. DECISÕES QUE PRECISAM SER CONFIRMADAS COM O PROPRIETÁRIO

Não bloquear a construção das telas por estas perguntas. Desenvolver com configurações editáveis e registrar as respostas antes de ativar vendas reais.

| Decisão | Pergunta a confirmar | Efeito no projeto |
|---|---|---|
| Estoque | Só vende o que está fisicamente na loja ou aceita encomendas? | Define disponibilidade e fluxo de pedido |
| Entrega | Retirada, entrega local, envio nacional ou todos? | Define checkout e frete |
| Frete | Valor fixo, por região, cotação automática ou combinado? | Define integração e cálculo |
| Pagamento | Conta Mercado Pago do proprietário está disponível e verificada? | Necessário para produção |
| Débito | Quais modalidades de débito aparecem para a conta? | Confirma se o requisito pode ser cumprido |
| Cartas | Como a loja classifica condição e acabamento? | Define dados obrigatórios do catálogo |
| Fotos | O proprietário fornecerá fotos reais? | Define conteúdo do catálogo |
| Códigos | O código será enviado manualmente ou quer entrega automática? | Automação fica fora do MVP |
| Atendimento | Quem responderá o chat e em quais horários? | Define expectativa de resposta |
| Dados institucionais | Nome comercial, razão social/CNPJ aplicável, endereço, contato, horário e políticas? | Necessário para confiança e conformidade |
| Marca | Existe logotipo, paleta e redes sociais oficiais? | Define identidade visual |


# 19. INSTRUÇÕES FINAIS PARA O GEMINI

Use este documento como especificação de produto e de implementação. Siga estas regras durante todo o trabalho:

1. **Não simplifique removendo requisitos essenciais.** Se uma parte for complexa, explique o risco e proponha implementação em etapas.
2. **Não invente dados comerciais.** Use placeholders para nome, endereço, WhatsApp, horários, CNPJ/razão social e políticas até que sejam fornecidos.
3. **Não invente integrações ou endpoints.** Use a documentação oficial indicada e confirme nomes de endpoints, payloads, versões e eventos antes de codificar.
4. **Não use a antiga Pokémon TCG API.** Ela está descontinuada. A TCGdex é opcional e serve apenas como apoio de metadados; estoque, fotos próprias, preço e condição vêm da loja.
5. **Não copie design de concorrentes.** Use as referências apenas para compreender organização e experiência de compra.
6. **Não exponha segredos ou dados de cartão.** Pagamentos e operações privilegiadas precisam ocorrer no servidor.
7. **Não confie no navegador para preço, estoque, autorização ou status de pagamento.** Validar tudo no servidor.
8. **Não trate a URL de retorno como confirmação de pagamento.** Validar webhook, assinatura e status consultado no provedor.
9. **Não implemente um chat excessivamente complexo.** O MVP precisa de conversas textuais, histórico e proteção por usuário.
10. **Não negligencie o mobile.** Testar cada fluxo em tamanhos de celular, inclusive cadastro, filtros, carrinho, checkout, conversa e painel administrativo.
11. **Não entregar apenas mockups.** Cada etapa deve conectar interface, dados, validação e estados reais. Quando credenciais externas forem necessárias, criar integração testável e documentar exatamente o que falta para produção.
12. **Não adicionar funcionalidades fora de escopo sem pedir aprovação.** Registrar oportunidades para a segunda versão.
13. Ao final de cada fase, entregar resumo, arquivos alterados, testes executados, limitações e próximo passo recomendado.

**Primeira resposta esperada do Gemini:** analisar o repositório atual (ou informar que ainda não existe projeto), apresentar um plano de implementação dividido em tarefas pequenas, apontar decisões técnicas que realmente bloqueiam o início e listar as informações comerciais que podem permanecer como placeholders. Só então iniciar a primeira fase.


# 20. REFERÊNCIAS E DOCUMENTAÇÃO OFICIAL

## Tecnologias de interface

- React — documentação introdutória: https://react.dev/learn
- React + TypeScript: https://react.dev/learn/typescript
- Vite — guia inicial: https://vite.dev/guide/

## Pagamentos

- Mercado Pago — Checkout Pro via Orders API: https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-orders/overview
- Mercado Pago — Referência Checkout Pro Orders: https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-pro-orders/overview
- Mercado Pago — Webhooks e validação: https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-orders/resources/notifications/webhooks
- Mercado Pago — Checkout Bricks: https://www.mercadopago.com.br/developers/pt/docs/checkout-bricks/overview
- Mercado Pago — Card Payment Brick: https://www.mercadopago.com.br/developers/pt/docs/checkout-bricks/card-payment-brick/introduction

## Dados de cartas

- TCGdex — documentação REST: https://tcgdex.dev/rest
- TCGdex — busca de cartas: https://tcgdex.dev/rest/cards
- TCGdex — detalhes de uma carta: https://tcgdex.dev/rest/card
- TCGdex — perguntas frequentes, idiomas e limites: https://tcgdex.dev/faq
- Aviso: verificar direitos de uso das imagens antes de utilizá-las comercialmente.

## Entrega

- Melhor Envio — documentação da API: https://docs.melhorenvio.com.br/reference/introducao-api-melhor-envio
- Melhor Envio — guia de integração: https://docs.melhorenvio.com.br/docs/introducao-a-integracao

## Referências de experiência de catálogo (inspiração, não cópia)

- MYP Cards — catálogo de Pokémon: https://mypcards.com/TCGBR/pokemon
- Liga Pokémon: https://ligapokemon.com.br/
- Collecta TCG — exemplo de loja com cartas avulsas, selados, frete e retirada: https://www.collectatcg.com.br/pokemon-tcg

## Busca, desempenho e acessibilidade

- Google Search Central — dados estruturados para merchant listings: https://developers.google.com/search/docs/appearance/structured-data/merchant-listing
- Google Search Central — Product snippets: https://developers.google.com/search/docs/appearance/structured-data/product-snippet
- Google Search Central — Core Web Vitals: https://developers.google.com/search/docs/appearance/core-web-vitals
- W3C — WCAG 2.2: https://www.w3.org/TR/WCAG22/
- web.dev — boas práticas de formulários de pagamento e endereço: https://web.dev/articles/payment-and-address-form-best-practices

## Legislação brasileira — fontes oficiais

- Decreto nº 7.962/2013 — comércio eletrônico: https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm
- Lei nº 13.709/2018 — LGPD: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm


**Fim do escopo.** Este documento descreve a primeira versão proposta. Alterações relevantes de funcionalidade, integrações, logística, automação ou operação devem ser avaliadas como mudança de escopo antes da implementação.
