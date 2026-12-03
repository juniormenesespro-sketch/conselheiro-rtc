# Conselheiro Contábil RTC

Protótipo web estático para apoiar a triagem de documentos fiscais relacionados à Reforma Tributária do Consumo.

## O que oferece

- Seleção de vários XMLs de NF-e, NFC-e e NFS-e.
- Extração estrutural de informações do documento e dos itens, incluindo campos IBS/CBS quando presentes.
- Exportação dos dados encontrados em CSV.
- Respostas guiadas de demonstração; o protótipo ainda não usa IA.

## Privacidade e limites

Os XMLs selecionados são lidos localmente no navegador e não são enviados ao repositório ou a um servidor pelo protótipo. Não inclua documentos reais de clientes neste repositório. A leitura é uma triagem estrutural: não valida leiautes fiscais, classificação, cálculo de tributos ou obrigações acessórias. Revise os resultados antes de qualquer uso contábil.

## Fontes

- [Notícia da Receita Federal](https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/novembro/receita-federal-publica-primeiro-codigo-fonte-aberto-no-github-e-amplia-transparencia-da-reforma-tributaria)
- [Portaria COTEC nº 342/2026 no DOU](https://www.in.gov.br/web/dou/-/portaria-cotec-n-342-de-12-de-novembro-de-2026-744398356)
- [Calculadora RTC: regime regular](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular)
- [Calculadora RTC: Simples Nacional](https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional)
- [Gerador DANFSe RTC](https://github.com/ReceitaFederal/calculadora-rtc-gerador-danfse)

## Publicação

O site é preparado para GitHub Pages por meio do workflow em `.github/workflows/pages.yml`. Após habilitar Pages com origem GitHub Actions, a URL padrão será `https://juniormenesespro-sketch.github.io/conselheiro-rtc/`.
