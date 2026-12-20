const UPSTREAM = "https://consumo.tributos.gov.br/servico/calcular-tributos-consumo/api/calculadora/observabilidade/regime-geral";
const MAX_BODY_BYTES = 256 * 1024;

function allowedOrigins(env) {
  return new Set((env.ALLOWED_ORIGINS || "https://juniormenesespro-sketch.github.io")
    .split(",").map((origin) => origin.trim()).filter(Boolean));
}

function responseHeaders(origin, allowed) {
  const headers = new Headers({
    "Cache-Control": "no-store",
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff",
  });
  if (origin && allowed.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type");
    headers.set("Access-Control-Max-Age", "600");
  }
  return headers;
}

function json(body, status, headers) {
  headers.set("Content-Type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(body), { status, headers });
}

async function readBoundedBody(request) {
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > MAX_BODY_BYTES) throw new Error("BODY_TOO_LARGE");
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new Error("BODY_TOO_LARGE");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder().decode(bytes);
}

function validateOperation(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "O corpo deve ser um objeto JSON.";
  if (typeof value.id !== "string" || !value.id || typeof value.versao !== "string" || !value.versao) return "Informe id e versão da operação.";
  if (!Number.isInteger(value.municipio) || value.municipio < 1 || value.municipio > 9999999) return "Informe o código IBGE do município.";
  if (!Array.isArray(value.itens) || value.itens.length < 1 || value.itens.length > 100) return "A operação deve conter de 1 a 100 itens.";
  for (const [index, item] of value.itens.entries()) {
    if (!item || !Number.isInteger(item.numero) || item.numero < 1) return `Número inválido no item ${index + 1}.`;
    if (!/^\d{3}$/.test(item.cst || "")) return `CST ausente ou inválido no item ${index + 1}.`;
    if (!/^\d{6}$/.test(item.cClassTrib || "")) return `cClassTrib ausente ou inválido no item ${index + 1}.`;
    if (!(typeof item.ncm === "string" && /^\d{8}$/.test(item.ncm)) && !(typeof item.nbs === "string" && /^\d{9}$/.test(item.nbs))) return `Informe NCM com 8 dígitos ou NBS com 9 dígitos no item ${index + 1}.`;
    if (!Number.isFinite(item.baseCalculo) || item.baseCalculo < 0) return `Base de cálculo ausente ou inválida no item ${index + 1}.`;
  }
  return "";
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    const allowed = allowedOrigins(env);
    const headers = responseHeaders(origin, allowed);

    if (origin && !allowed.has(origin)) return json({ error: "Origem não autorizada." }, 403, headers);
    if (url.pathname === "/health" && request.method === "GET") return json({ ok: true, service: "conselheiro-rtc-api" }, 200, headers);
    if (url.pathname !== "/api/regime-geral") return json({ error: "Rota não encontrada." }, 404, headers);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (request.method !== "POST") return json({ error: "Método não permitido." }, 405, headers);
    if (!origin) return json({ error: "A chamada precisa vir do navegador autorizado." }, 403, headers);

    let operation;
    try {
      operation = JSON.parse(await readBoundedBody(request));
    } catch (error) {
      const tooLarge = error.message === "BODY_TOO_LARGE";
      return json({ error: tooLarge ? "A requisição excede 256 KB." : "JSON inválido." }, tooLarge ? 413 : 400, headers);
    }
    const validationError = validateOperation(operation);
    if (validationError) return json({ error: validationError }, 400, headers);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const upstream = await fetch(UPSTREAM, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(operation),
        signal: controller.signal,
      });
      const body = await upstream.text();
      const contentType = upstream.headers.get("Content-Type") || "application/json; charset=utf-8";
      headers.set("Content-Type", contentType);
      const warning = upstream.headers.get("x-warning-dados-simulados");
      if (warning) headers.set("x-warning-dados-simulados", warning);
      return new Response(body, { status: upstream.status, headers });
    } catch (error) {
      return json({ error: error.name === "AbortError" ? "A Receita demorou para responder. Tente novamente." : "Não foi possível acessar a API oficial da Receita." }, 502, headers);
    } finally {
      clearTimeout(timeout);
    }
  },
};

