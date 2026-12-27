# Conselheiro Contábil RTC

Protótipo estático, sem IA. Permite selecionar XMLs de NF-e, NFC-e e NFS-e, revisar dados e baixar um CSV. Também prepara e envia uma operação mínima à API oficial do Regime Regular após configurar um Cloudflare Worker e marcar a autorização na tela. Os XMLs são lidos localmente; não são enviados como arquivo.

## Publicação no GitHub Pages

1. Crie um repositório para o site e envie o conteúdo desta pasta para a branch `main`.
2. Em Settings > Pages, selecione publicação por GitHub Actions.
3. O workflow em `.github/workflows/pages.yml` publica o conteúdo após atualizações em `main`.

Antes da publicação pública, revise os arquivos do repositório e confirme que XMLs reais de clientes não foram incluídos. Não armazene documentos de clientes neste repositório.

A extração serve para triagem e não valida schema, classificação fiscal ou cálculos tributários.

## Integração da calculadora oficial

A API pública documentada pela Receita não permite chamada direta do domínio GitHub Pages por CORS. O Worker incluído em `worker/` encaminha apenas `POST /api/regime-geral` para a rota fixa da Receita. O endereço temporário já está configurado na página; reivindique a conta Cloudflare pelo link compartilhado em separado, dentro de 60 minutos, e use **Verificar conexão** em **Fontes e sistemas**. Consulte [worker/README.md](worker/README.md) para detalhes.

O cálculo exige revisão da data/hora, município de incidência, UF e dados por item. O protótipo não escolhe CST, cClassTrib, NCM/NBS nem base de cálculo automaticamente. O resultado pode incluir cálculos simulados ou inconsistências; confira os estados retornados pela API.

A rota online documentada atende ao Regime Regular. O endpoint do Simples Nacional e o gerador DANFSe não estão publicados nesta integração.

