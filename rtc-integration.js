(() => {
  "use strict";

  const SETTING_KEY = "conselheiroRtcWorkerUrl";
  const DEFAULT_WORKER_URL = "https://conselheiro-rtc-api.silly-lock.workers.dev";
  const rowsGetter = () => typeof window.getConselheiroRows === "function" ? window.getConselheiroRows() : [];
  const byId = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

  function savedBaseUrl() {
    try { return localStorage.getItem(SETTING_KEY) || DEFAULT_WORKER_URL; } catch { return DEFAULT_WORKER_URL; }
  }

  function normalizeBaseUrl(value) {
    const url = new URL(value.trim());
    const local = ["localhost", "127.0.0.1"].includes(url.hostname);
    if (url.protocol !== "https:" && !(local && url.protocol === "http:")) throw new Error("Use o endereço HTTPS do Worker (ou localhost para desenvolvimento). ");
    if (url.username || url.password || url.search || url.hash) throw new Error("Informe apenas o endereço base do Worker, sem credenciais ou parâmetros.");
    return url.origin;
  }

  function showMessage(target, text, kind = "info") {
    target.textContent = text;
    target.className = `rtc-message ${kind}`;
  }

  function addStyles() {
    const style = document.createElement("style");
    style.textContent = `
      .rtc-setup{margin-top:14px;padding:17px;border:1px solid #dfe8dc;border-radius:14px;background:#fbfdf9}
      .rtc-setup h3,.rtc-calc h3{font-size:14px;margin:0 0 5px;color:#263a2e}
      .rtc-setup p,.rtc-calc p{font-size:11px;color:#6e7d72;margin:4px 0 10px}
      .rtc-setup-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}
      .rtc-setup input[type=url],.rtc-doc input{border:1px solid #dce5da;border-radius:8px;padding:8px 9px;font:inherit;font-size:11px;min-width:200px;background:#fff;color:#293b30}
      .rtc-setup input[type=url]{flex:1}
      .rtc-setup button,.rtc-calc button{border:0;border-radius:8px;padding:8px 11px;background:#173b34;color:#fff;font-size:11px;font-weight:650;cursor:pointer}
      .rtc-setup button.secondary{background:#eaf1e7;color:#38573e}
      .rtc-message{font-size:11px;margin:10px 0 0;padding:9px 10px;border-radius:8px;white-space:pre-wrap}
      .rtc-message.info{background:#f0f4ef;color:#58675d}.rtc-message.ok{background:#edf7e8;color:#365f3c}.rtc-message.error{background:#fff1eb;color:#8a4a38}.rtc-message.warn{background:#fff8e7;color:#786238}
      .rtc-calc{margin-top:14px;padding:17px;border:1px solid #dfe8dc;border-radius:14px;background:#fff}
      .rtc-doc{border-top:1px solid #edf1ec;padding-top:12px;margin-top:12px}
      .rtc-doc-title{font-size:12px;font-weight:700;color:#304538;margin-bottom:8px;overflow-wrap:anywhere}
      .rtc-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px}
      .rtc-fields label{font-size:10px;color:#647269;display:grid;gap:4px}
      .rtc-item{border:1px solid #edf1ec;background:#fafbf9;padding:10px;border-radius:10px;margin:8px 0}
      .rtc-item b{font-size:10px;color:#47594b;display:block;margin-bottom:7px}
      .rtc-consent{display:flex;gap:8px;align-items:flex-start;font-size:10px;line-height:1.45;color:#58675d;margin:13px 0}
      .rtc-consent input{margin-top:2px;flex-shrink:0}
      .rtc-actions{display:flex;gap:9px;align-items:center;flex-wrap:wrap;margin-top:10px}
      .rtc-actions button:disabled{opacity:.55;cursor:wait}
      .rtc-result{margin-top:12px}.rtc-result article{margin-top:8px;border:1px solid #e7ede5;border-radius:9px;padding:10px;background:#fbfcfa}
      .rtc-result summary{font-size:11px;font-weight:700;cursor:pointer}.rtc-result pre{white-space:pre-wrap;overflow-wrap:anywhere;font:10px/1.5 ui-monospace,Consolas,monospace;max-height:300px;overflow:auto;color:#3d4a41}
      @media(max-width:600px){.rtc-setup,.rtc-calc{padding:13px}.rtc-setup input[type=url]{min-width:100%}}
    `;
    document.head.appendChild(style);
  }

  function addConnectionSettings() {
    const sourceView = byId("view-fontes");
    if (!sourceView || byId("rtcSetup")) return;
    const panel = document.createElement("section");
    panel.id = "rtcSetup";
    panel.className = "panel rtc-setup";
    panel.innerHTML = `<h3>Conectar à API oficial — Regime Regular</h3>
      <p>O endereço do Worker de integração já está preenchido. Após reivindicar a conta temporária da Cloudflare, use <b>Verificar conexão</b>. Se publicar um Worker próprio, troque pelo novo endereço. <a href="https://github.com/juniormenesespro-sketch/conselheiro-rtc/blob/main/worker/README.md" target="_blank" rel="noreferrer">Abrir guia de publicação ↗</a></p>
      <div class="rtc-setup-row"><input id="rtcWorkerUrl" type="url" placeholder="https://conselheiro-rtc-api.seu-subdominio.workers.dev" aria-label="Endereço do Cloudflare Worker"><button id="rtcSaveWorker">Salvar endereço</button><button id="rtcCheckWorker" class="secondary">Verificar conexão</button></div>
      <div id="rtcSetupMessage" class="rtc-message info">O endereço fica salvo somente neste navegador. Nenhum XML é enviado durante a verificação.</div>
      <p>O navegador lê os XMLs localmente. Ao solicitar cálculo, somente os campos da operação necessários ao Regime Regular seguem para a Cloudflare e para a API da Receita. Confira as políticas do provedor antes de usar dados de clientes.</p>`;
    const subpage = sourceView.querySelector(".subpage");
    if (subpage) subpage.appendChild(panel);
    byId("rtcWorkerUrl").value = savedBaseUrl();
    byId("rtcSaveWorker").addEventListener("click", () => {
      try {
        const base = normalizeBaseUrl(byId("rtcWorkerUrl").value);
        localStorage.setItem(SETTING_KEY, base);
        byId("rtcWorkerUrl").value = base;
        showMessage(byId("rtcSetupMessage"), "Endereço salvo neste navegador. Use Verificar conexão para confirmar que o Worker responde.", "ok");
      } catch (error) { showMessage(byId("rtcSetupMessage"), error.message, "error"); }
    });
    byId("rtcCheckWorker").addEventListener("click", async () => {
      let base;
      try { base = normalizeBaseUrl(byId("rtcWorkerUrl").value); }
      catch (error) { showMessage(byId("rtcSetupMessage"), error.message, "error"); return; }
      showMessage(byId("rtcSetupMessage"), "Verificando o Worker…");
      try {
        const response = await fetch(`${base}/health`, { headers: { Accept: "application/json" }, cache: "no-store" });
        const body = await response.json();
        if (!response.ok || body.ok !== true) throw new Error(body.error || `Resposta HTTP ${response.status}.`);
        localStorage.setItem(SETTING_KEY, base);
        byId("rtcWorkerUrl").value = base;
        showMessage(byId("rtcSetupMessage"), "Worker ativo e acessível por esta página. O cálculo ainda depende de campos completos no XML.", "ok");
      } catch (error) { showMessage(byId("rtcSetupMessage"), `Não foi possível verificar. Confira o endereço e a publicação do Worker. ${error.message}`, "error"); }
    });
  }

  function inputField(label, name, value, docIndex, itemIndex = "") {
    const itemAttr = itemIndex === "" ? "" : ` data-item-index="${itemIndex}"`;
    return `<label>${escapeHtml(label)}<input data-doc-index="${docIndex}"${itemAttr} data-field="${name}" value="${escapeHtml(value === "—" ? "" : value)}" autocomplete="off"></label>`;
  }

  function groupDocuments(rows) {
    const map = new Map();
    rows.forEach((row) => {
      const key = row.file || "Documento sem nome";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(row);
    });
    return [...map.entries()].map(([file, items]) => ({ file, items }));
  }

  function renderCalculationPanel() {
    const result = byId("analysisResult");
    if (!result || !result.querySelector("table")) return;
    if (byId("rtcCalcPanel")) return;
    const docs = groupDocuments(rowsGetter());
    const panel = document.createElement("section");
    panel.id = "rtcCalcPanel";
    panel.className = "panel rtc-calc";
    const forms = docs.map((doc, docIndex) => {
      const first = doc.items[0] || {};
      const time = first.factDateTime || "";
      const typeCode = first.type === "NF-e" ? "55" : first.type === "NFC-e" ? "65" : "";
      const metadata = `<div class="rtc-fields">${inputField("Código IBGE do município da operação — revise", "municipalityCode", first.municipalityCode, docIndex)}${inputField("UF", "uf", first.uf, docIndex)}${inputField("Data/hora do fato gerador — revise", "dhFatoGerador", time, docIndex)}${inputField("Modelo do documento (quando conhecido)", "tpDoc", typeCode, docIndex)}</div>`;
      const itemForms = doc.items.map((row, itemIndex) => `<div class="rtc-item"><b>Item ${itemIndex + 1}: ${escapeHtml(row.description || row.sku || "sem descrição")}</b><div class="rtc-fields">${inputField("NCM", "ncm", row.ncm, docIndex, itemIndex)}${inputField("NBS", "nbs", row.nbs, docIndex, itemIndex)}${inputField("CST", "cst", row.cst, docIndex, itemIndex)}${inputField("cClassTrib", "cClassTrib", row.cClassTrib, docIndex, itemIndex)}${inputField("Base de cálculo", "baseCalculo", row.vBC, docIndex, itemIndex)}${inputField("Quantidade", "quantidade", row.quantity, docIndex, itemIndex)}${inputField("Unidade", "unidade", row.unit, docIndex, itemIndex)}</div></div>`).join("");
      return `<div class="rtc-doc"><div class="rtc-doc-title">${escapeHtml(doc.file)}</div>${metadata}${itemForms}</div>`;
    }).join("");
    panel.innerHTML = `<h3>Calcular na API oficial — Regime Regular</h3>
      <p>Revise os campos abaixo. Itens sem classificação, base, NCM/NBS, município ou data não serão enviados até você completar os dados. O resultado é uma resposta da calculadora oficial e pode trazer simulações ou inconsistências.</p>
      ${forms}
      <label class="rtc-consent"><input id="rtcSendConsent" type="checkbox"><span>Autorizo enviar os dados desta operação à API da Receita por meio do Worker configurado. Os XMLs completos, nomes, identificadores pessoais e chave da nota não são incluídos na requisição.</span></label>
      <div class="rtc-actions"><button id="rtcCalculate">Calcular operações aptas</button><span class="file-note">Só os campos preenchidos nesta tela são enviados.</span></div>
      <div id="rtcCalcMessage" class="rtc-message info">O Simples Nacional e a geração DANFSe ainda não possuem conexão pública configurada nesta página.</div>
      <div id="rtcCalcResults" class="rtc-result"></div>`;
    result.appendChild(panel);
    byId("rtcCalculate").addEventListener("click", calculateDocuments);
  }

  function readFormValue(docIndex, field, itemIndex = null) {
    const selector = `[data-doc-index="${docIndex}"]${itemIndex === null ? ":not([data-item-index])" : `[data-item-index="${itemIndex}"]`}[data-field="${field}"]`;
    return panelInput(selector)?.value.trim() || "";
  }

  function panelInput(selector) { return byId("rtcCalcPanel")?.querySelector(selector) || null; }

  function buildOperation(doc, docIndex) {
    const municipalityText = readFormValue(docIndex, "municipalityCode");
    const uf = readFormValue(docIndex, "uf").toUpperCase();
    const dateTime = readFormValue(docIndex, "dhFatoGerador");
    const typeText = readFormValue(docIndex, "tpDoc");
    const missing = [];
    if (!/^\d{7}$/.test(municipalityText)) missing.push("código IBGE do município (7 dígitos)");
    if (!/^[A-Z]{2}$/.test(uf)) missing.push("UF válida");
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(dateTime)) missing.push("data/hora completa com fuso, por exemplo 2026-11-12T10:30:00-03:00");
    const items = [];
    doc.items.forEach((source, itemIndex) => {
      const cst = readFormValue(docIndex, "cst", itemIndex);
      const cClassTrib = readFormValue(docIndex, "cClassTrib", itemIndex);
      const ncm = readFormValue(docIndex, "ncm", itemIndex).replace(/\D/g, "");
      const nbs = readFormValue(docIndex, "nbs", itemIndex).replace(/\D/g, "");
      const baseText = readFormValue(docIndex, "baseCalculo", itemIndex).replace(",", ".");
      const baseCalculo = Number(baseText);
      if (!/^\d{3}$/.test(cst)) missing.push(`item ${itemIndex + 1}: CST com 3 dígitos`);
      if (!/^\d{6}$/.test(cClassTrib)) missing.push(`item ${itemIndex + 1}: cClassTrib com 6 dígitos`);
      if (!/^\d{8}$/.test(ncm) && !/^\d{9}$/.test(nbs)) missing.push(`item ${itemIndex + 1}: NCM com 8 dígitos ou NBS com 9 dígitos`);
      if (!baseText || !Number.isFinite(baseCalculo) || baseCalculo < 0) missing.push(`item ${itemIndex + 1}: base de cálculo numérica`);
      const item = { numero: itemIndex + 1, cst, cClassTrib, baseCalculo };
      if (ncm) item.ncm = ncm;
      if (nbs) item.nbs = nbs;
      const quantity = readFormValue(docIndex, "quantidade", itemIndex).replace(",", ".");
      if (quantity && Number.isFinite(Number(quantity)) && Number(quantity) >= 0) item.quantidade = Number(quantity);
      else if (quantity) missing.push(`item ${itemIndex + 1}: quantidade numérica não negativa`);
      const unit = readFormValue(docIndex, "unidade", itemIndex);
      if (unit) item.unidade = unit;
      items.push(item);
    });
    if (missing.length) return { missing };
    const operation = {
      id: globalThis.crypto?.randomUUID ? crypto.randomUUID().replaceAll("-", "") : `rtc-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      versao: "1.0.0",
      dhFatoGerador: dateTime,
      municipio: Number(municipalityText),
      uf,
      itens: items,
    };
    if (/^\d{1,3}$/.test(typeText)) operation.tpDoc = Number(typeText);
    return { operation };
  }

  function renderResult(docName, status, body, warning) {
    const article = document.createElement("article");
    const summary = document.createElement("summary");
    summary.textContent = `${docName} — HTTP ${status}${warning ? " — aviso de cálculo simulado" : ""}`;
    const details = document.createElement("details");
    details.open = true;
    details.appendChild(summary);
    const pre = document.createElement("pre");
    pre.textContent = `${warning ? `Aviso da API: ${warning}\n\n` : ""}${JSON.stringify(body, null, 2)}`;
    details.appendChild(pre);
    article.appendChild(details);
    byId("rtcCalcResults").appendChild(article);
  }

  async function calculateDocuments() {
    const message = byId("rtcCalcMessage");
    const result = byId("rtcCalcResults");
    result.innerHTML = "";
    if (!byId("rtcSendConsent").checked) {
      showMessage(message, "Marque a autorização de envio para iniciar o cálculo.", "warn");
      return;
    }
    let base;
    try { base = normalizeBaseUrl(savedBaseUrl()); }
    catch { showMessage(message, "Configure e salve o endereço do Worker em Fontes e sistemas antes de calcular.", "error"); return; }
    const docs = groupDocuments(rowsGetter());
    const ready = [];
    const blocked = [];
    docs.forEach((doc, index) => {
      const built = buildOperation(doc, index);
      if (built.missing) blocked.push(`${doc.file}: ${built.missing.join("; ")}`);
      else ready.push({ doc, operation: built.operation });
    });
    if (!ready.length) {
      showMessage(message, `Nenhum documento pronto. Corrija os campos destacados ou ausentes.\n${blocked.join("\n")}`, "warn");
      return;
    }
    const button = byId("rtcCalculate");
    button.disabled = true;
    showMessage(message, `Enviando ${ready.length} operação(ões) mínima(s) à Receita através do Worker…`, "info");
    try {
      for (const { doc, operation } of ready) {
        const response = await fetch(`${base}/api/regime-geral`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(operation),
          cache: "no-store",
        });
        const text = await response.text();
        let body;
        try { body = JSON.parse(text); } catch { body = { response: text }; }
        renderResult(doc.file, response.status, body, response.headers.get("x-warning-dados-simulados"));
      }
      const note = blocked.length ? `\nNão enviados por campos pendentes:\n${blocked.join("\n")}` : "";
      showMessage(message, `Concluído. Confira o estado de cada item e a memória retornada pela API antes de usar o resultado.${note}`, blocked.length ? "warn" : "ok");
    } catch (error) {
      showMessage(message, `A chamada não foi concluída. Verifique a URL, o CORS e a disponibilidade do Worker. ${error.message}`, "error");
    } finally { button.disabled = false; }
  }

  function observeResults() {
    const target = byId("analysisResult");
    if (!target) return;
    const observer = new MutationObserver(() => renderCalculationPanel());
    observer.observe(target, { childList: true, subtree: true });
  }

  addStyles();
  addConnectionSettings();
  observeResults();
})();

