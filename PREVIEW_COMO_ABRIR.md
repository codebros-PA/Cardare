# Como abrir as prévias da Cardare

## Prévia visual V3

1. Abra `PREVIEW_CARDARE_V3.html` diretamente no Chrome, Edge, Firefox ou navegador do celular.
2. Ela apresenta a página Sobre Nós de Valparaíso de Goiás, o espaço em branco reservado à foto do proprietário, uma visão do painel de administração e o fluxo visual do TCG Finder.
3. Esta prévia é estática. Para testar as telas reais, a busca TCGdex e o salvamento local, use `npm install` e `npm start` na raiz do projeto.

## Prévia interativa anterior

O arquivo `PREVIEW_CARDARE.html` também está incluído como protótipo navegável independente. Ele representa uma versão anterior do layout e não contém as melhorias V3 do painel TCG Finder nem os campos institucionais adicionados no aplicativo React.

## Protótipo React local

```bash
npm install
npm start
```

Acesse `http://localhost:5173/login` e use:

- E-mail: `admin@cardare.demo`
- Senha: `CardareDemo2026!`

No modo sem backend, os dados ficam apenas no armazenamento local do navegador. Limpar os dados do site reinicia o protótipo.
