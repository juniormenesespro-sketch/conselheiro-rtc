# Ponte da API oficial da Receita

Esta Cloudflare Worker permite que a página estática do GitHub Pages chame a API pública documentada pela Receita, que não aceita CORS diretamente do GitHub Pages.

## O que ela encaminha

- Somente `POST /api/regime-geral`, sempre para a rota fixa `calculadora/observabilidade/regime-geral` da Receita.
- Apenas o JSON mínimo da operação. O Worker não aceita URL de destino, não grava arquivos e não registra o conteúdo da requisição no código.
- Rejeita origens fora de `ALLOWED_ORIGINS`, JSON acima de 256 KB, mais de 100 itens e campos obrigatórios inválidos.
- `GET /health` confirma que o Worker está ativo.

Os XMLs são interpretados no navegador. Para calcular, o navegador envia os dados tributários necessários ao Worker e, em seguida, à API da Receita. O código não envia CNPJ, CPF, nomes, chave ou XML original. A Cloudflare ainda processa a requisição como provedora de hospedagem; confira os termos e políticas dela antes de usar dados reais de clientes.

## Publicação gratuita

Esta entrega já foi publicada em uma conta temporária da Cloudflare para permitir a ativação sem compartilhar credenciais. A Cloudflare mantém a conta por até 60 minutos até que o destinatário abra o link de reivindicação, entre ou crie uma conta e aceite os termos e a política de privacidade. Depois de reivindicada, a URL `workers.dev` permanece a mesma.

1. Crie ou acesse uma conta Cloudflare e abra **Workers & Pages**.
2. Instale Node.js se for usar o terminal. Nesta pasta, execute `npx wrangler login` e depois `npx wrangler deploy`.
3. A primeira publicação mostra um endereço no formato `https://conselheiro-rtc-api.<seu-subdominio>.workers.dev`.
4. Abra a página do Conselheiro, vá a **Fontes e sistemas**, informe esse endereço e salve. O botão **Verificar conexão** deve mostrar o serviço ativo.

O plano gratuito do Workers possui limite diário; o uso e as condições podem mudar. Não é necessário inserir token da Receita, chave de API ou dados de cliente no Worker.

## Limitações

- A rota pública da Receita documentada aqui atende ao Regime Regular. A API pública pesquisada não lista o endpoint do Simples Nacional.
- A Receita pode retornar itens como simulados ou com inconsistências. O aplicativo deve mostrar os estados e avisos da resposta e não apresentar simulação como apuração definitiva.
- O Worker não persiste requisições. Isso não substitui controles internos de acesso, base legal e revisão fiscal do escritório.

