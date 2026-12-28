// ==UserScript==
// @name         Shopee 多場結單通知
// @namespace    local.shopee.settlement-notice
// @version      0.2.3
// @description  自訂通知文字，匯入任意已確認買家 Excel，合併去重後手動核對並逐筆通知
// @match        https://seller.shopee.tw/new-webchat/conversations*
// @require      https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @run-at       document-idle
// ==/UserScript==

/* global ExcelJS, GM_getValue, GM_setValue, GM_registerMenuCommand, module */
(function settlementNotice() {
  "use strict";
/* BEGIN ETHAN TOOL DOCK V1 */
function createEthanToolDock({id,label,name,version,order,colour,panel,collapse,lockRunning=false,lockText='發送中',onOpen=()=>{}}){
  const doc=panel.ownerDocument;
  let dock=doc.getElementById('ethan-tool-dock-v1');
  const css=(node,values)=>{node.style.setProperty('all','initial','important');for(const [key,value]of Object.entries(values))node.style.setProperty(key,value,'important');};
  if(!dock){dock=doc.createElement('div');dock.id='ethan-tool-dock-v1';css(dock,{position:'fixed',right:'16px',bottom:'16px','z-index':'2147483647',display:'flex',gap:'6px','align-items':'center','pointer-events':'none',margin:'0',padding:'0',transform:'none',float:'none',width:'max-content',height:'auto','max-width':'none','max-height':'none'});doc.documentElement.append(dock);}
  if(dock.querySelector('[data-dock-tool="'+id+'"]'))return null;
  const host=doc.createElement('div');host.dataset.dockTool=id;
  css(host,{display:'block',position:'relative',order:String(order),'pointer-events':'auto',margin:'0',padding:'0',transform:'none',float:'none',width:'max-content',height:'30px','max-width':'none','max-height':'none','flex-shrink':'0'});
  const shadow=host.attachShadow({mode:'open'});
  shadow.innerHTML='<style>:host{all:initial}*{box-sizing:border-box}button{position:relative;height:30px;margin:0;padding:0 10px;border:1px solid var(--tool);border-radius:7px;background:var(--tool);color:#fff;box-shadow:0 2px 7px #0003;font:bold 13px/28px "Microsoft JhengHei",sans-serif;white-space:nowrap;cursor:pointer}button.open{background:#fff;color:var(--tool)}button.error{background:#b91c1c;border-color:#b91c1c;color:#fff}.dot{position:absolute;right:-3px;top:-3px;width:8px;height:8px;background:#dc2626;border-radius:50%;box-shadow:0 0 0 1px #fff}.dot[hidden]{display:none}</style><button type="button"><span></span><i class="dot" hidden></i></button>';
  const button=shadow.querySelector('button'),text=shadow.querySelector('span'),dot=shadow.querySelector('.dot');button.style.setProperty('--tool',colour);
  if(collapse){for(const [key,value]of Object.entries({'min-width':'52px',width:'auto',height:'28px',padding:'0 6px','font-size':'12px','line-height':'26px','white-space':'nowrap','flex-shrink':'0'}))collapse.style.setProperty(key,value);}
  dock.append(host);let opened=false,notice=false,serial=0;const phases=new Map();
  const current=phase=>{if(!phases.has(phase))phases.set(phase,{running:false,error:false,complete:false,done:null,total:null,serial:0});return phases.get(phase);};
  const busy=()=>[...phases.values()].some(p=>p.running);
  function render(){const values=[...phases.values()],error=values.some(p=>p.error),active=values.filter(p=>p.running).sort((a,b)=>b.serial-a.serial)[0],complete=values.some(p=>p.complete);let suffix='';
    if(error)text.textContent='⚠ '+label;
    else{if(active)suffix=Number.isFinite(active.done)&&Number.isFinite(active.total)&&active.total>0?' '+active.done+'/'+active.total:' 跑中';else if(!opened&&complete)suffix=' ✓';text.textContent=label+suffix;}
    button.classList.toggle('open',opened);button.classList.toggle('error',error);button.setAttribute('aria-pressed',String(opened));button.title=name+' v'+version+'；點一下'+(opened?'收起':'打開');button.setAttribute('aria-label',button.title);dot.hidden=!notice;
    if(collapse){const locked=lockRunning&&busy();collapse.disabled=locked;collapse.textContent=locked?lockText:'收合';collapse.title=locked?'跑的時候不能收合；要停請按緊急停止（或停止）':'收合面板';collapse.setAttribute('aria-expanded',String(opened));collapse.setAttribute('aria-label',locked?lockText+'，不能收合':'收合面板');}
  }
  function open(){opened=true;for(const p of phases.values())p.complete=false;panel.style.setProperty('visibility','visible','important');panel.inert=false;panel.removeAttribute('aria-hidden');onOpen();render();}
  function close(focus=true){if(lockRunning&&busy())return false;opened=false;panel.style.setProperty('visibility','hidden','important');panel.inert=true;panel.setAttribute('aria-hidden','true');if(focus)button.focus({preventScroll:true});render();return true;}
  function toggle(){if(opened)close();else open();}
  for(const type of ['pointerdown','pointerup','click','dblclick'])host.addEventListener(type,event=>event.stopPropagation());
  button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();toggle();});
  if(collapse)collapse.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();close();});
  close(false);
  return {host,button,open,close,toggle,get opened(){return opened;},setNotice(value){notice=!!value;render();},
    status(error=false,phase='main'){const p=current(phase);p.error=!!error;if(error){p.complete=false;open();}render();},
    setBadge({phase='main',running,done,total,outcome,start=false,reset=false}={}){if(reset)phases.delete(phase);const p=current(phase);p.serial=++serial;if(typeof running==='boolean')p.running=running;if(Number.isFinite(done))p.done=Math.max(0,Math.floor(done));if(Number.isFinite(total))p.total=Math.max(0,Math.floor(total));if(start){p.error=false;p.complete=false;p.done=null;p.total=null;open();}if(outcome){p.running=false;p.complete=outcome==='complete';if(outcome!=='complete')p.complete=false;}render();},
    geometry(){const r=panel.getBoundingClientRect();return r.width>0&&r.height>0&&[r.left,r.top,r.width,r.height].every(Number.isFinite)?r:null;}
  };
}
/* END ETHAN TOOL DOCK V1 */
  const VERSION = "0.2.3";
  const ROSTER_TITLE = "買家名冊 v1";
  const ROSTER_PREFIX = "SHOPEE_BUYER_ROSTER_V1:";
  const STORE = Object.freeze({ config: "settlement:config:v1", records: "settlement:records:v1", panelPosition: "settlement:panel-position:v1", batch: "settlement:batch:v1" });
  const DEFAULT_CONFIG = Object.freeze({
    template: "您好，感謝您於10/08～10/11期間於采兒直播間喊單，今天是10/12結單日，提醒您這期間購買的商品要一起結單呦！",
  });
  const CHAT_SELECTORS = Object.freeze({
    searchInputs: ['input[placeholder="搜尋全部"]', 'input[placeholder*="搜尋"]'],
    composers: ['textarea[placeholder="輸入文字"]', 'textarea[placeholder*="輸入"]', '[contenteditable="true"][role="textbox"]'],
  });
  const norm = value => String(value ?? "").normalize("NFKC").replace(/\uFEFF/gu, "").replace(/\s+/gu, " ").trim();
  const multiline = value => String(value ?? "").replace(/\r\n?/gu, "\n").trim();
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/gu, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

  function problem(code, message) { const error = new Error(message); error.code = code; return error; }
  function validDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }
  function validateConfig(input) {
    // 舊版日期／直播間欄位只用來把舊範本一次轉成完整文字，不參與任何發送限制。
    const legacy = {
      開始日: validDate(input?.startDate) ? input.startDate.slice(5).replace("-", "") : undefined,
      結束日: validDate(input?.endDate) ? input.endDate.slice(5).replace("-", "") : undefined,
      結單日: validDate(input?.closingDate) ? input.closingDate.slice(5).replace("-", "") : undefined,
      直播間: typeof input?.roomName === "string" ? input.roomName : undefined,
    };
    const config = { template: multiline(input?.template).replace(/\{(開始日|結束日|結單日|直播間)\}/gu, (token, name) => legacy[name] ?? token) };
    if (!config.template) throw problem("CONFIG", "通知範本不可空白。");
    renderMessage(config, "預覽帳號");
    return config;
  }
  function renderMessage(config, account) {
    const message = multiline(config.template).replace(/\{買家\}/gu, () => account);
    if (!message || message.length > 2000) throw problem("TEMPLATE", "通知內容不可空白，請控制在 2000 字元以內。");
    return message;
  }

  // 沿用明細 1.4.3 的帳號型別與 Excel 轉型攔截規則。只讀目前儲存格，不猜原帳號。
  function effectiveBuyerText(value) {
    if (value == null) return { ok: true, text: "" };
    if (typeof value === "string") return { ok: true, text: value };
    if (typeof value !== "object" || Object.prototype.toString.call(value) === "[object Date]") return { ok: false, text: "" };
    if (Object.hasOwn(value, "formula") || Object.hasOwn(value, "sharedFormula")) return { ok: typeof value.result === "string", text: typeof value.result === "string" ? value.result : "" };
    if (typeof value.text === "string") return { ok: true, text: value.text };
    if (Array.isArray(value.richText) && value.richText.every(part => typeof part?.text === "string")) return { ok: true, text: value.richText.map(part => part.text).join("") };
    return { ok: false, text: "" };
  }
  function validateBuyerAccount(value) {
    const extracted = effectiveBuyerText(value);
    let text = extracted.text.trim();
    const wrapped = text.match(/^="((?:[^"]|"")*)"$/u);
    if (wrapped) text = wrapped[1].replace(/""/gu, '"');
    text = norm(text);
    const converted = /^(?:\d+-(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?:-\d{2})?|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-\d{2}|\d+月\d+日|\d{4}\/\d{1,2}\/\d{1,2}|[+-]?\d+(?:\.\d+)?E[+-]\d+|\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})|TRUE|FALSE|#NAME\?|#VALUE!|#REF!|#DIV\/0!|#N\/A|#NUM!|#NULL!)$/u.test(text);
    return { ok: extracted.ok && !converted, text };
  }
  // 只辨識優惠表版本標記；通知不計算或驗證優惠規則。
  function hasComboTitle(workbook) {
    const value = workbook.getWorksheet("設定與價格")?.getCell("N1").value;
    const text = typeof value === "string" ? value : value && typeof value === "object" &&
      Object.keys(value).length === 1 && Array.isArray(value.richText) &&
      value.richText.every(part => typeof part?.text === "string")
      ? value.richText.map(part => part.text).join("") : null;
    return text === "本場優惠 v1";
  }
  // 買家名冊的讀法和指紋算法跟「Shopee 自動回覆明細」相同，只拿來核對 UID；名冊讀不到時照舊只核對帳號。
  function hashString(value) {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
  }
  function normalizeCsvCell(value) {
    const raw = String(value ?? "").replace(/^\uFEFF/u, "").trim();
    const excelText = raw.match(/^="((?:[^"]|"")*)"$/u);
    return excelText ? excelText[1].replace(/""/gu, '"') : raw;
  }
  function cellValue(cell) {
    const value = cell?.value;
    if (value == null) return "";
    if (typeof value !== "object") return value;
    if ("text" in value) return value.text;
    if ("result" in value) return value.result;
    if ("richText" in value && Array.isArray(value.richText)) return value.richText.map(part => part?.text ?? "").join("");
    return "";
  }
  function cellText(cell) { return norm(cellValue(cell)); }
  function readBuyerUid(value) {
    if (value == null || value === "") return "";
    if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && String(value).length <= 15) return String(value);
    if (typeof value === "string") {
      const text = normalizeCsvCell(value);
      if (!text || /^[0-9]+$/u.test(text)) return text;
    }
    if (value && typeof value === "object") {
      const result = effectiveBuyerText(value);
      if (result.ok) return readBuyerUid(result.text);
    }
    throw problem("BUYER_UID", "買家 UID 格式或精度無法確認。");
  }
  function rosterRows(sources) {
    const byAccount = new Map(), byUid = new Map();
    for (const row of sources) {
      const account = validateBuyerAccount(row.account);
      if (typeof row.account !== "string" || !account.ok) throw problem("ROSTER", "名冊買家帳號格式不正確。");
      if (!account.text) continue;
      const uid = readBuyerUid(row.buyerUid);
      const previous = byAccount.get(account.text);
      if (previous && uid && previous !== uid) throw problem("ROSTER", `帳號「${account.text}」對應不同 UID：${previous}／${uid}。`);
      if (uid && byUid.has(uid) && byUid.get(uid) !== account.text) throw problem("ROSTER", `UID ${uid} 對應不同帳號：${byUid.get(uid)}／${account.text}。`);
      byAccount.set(account.text, previous || uid);
      if (uid) byUid.set(uid, account.text);
    }
    return [...byAccount].map(([account, buyerUid]) => ({ account, buyerUid }))
      .sort((a, b) => a.account < b.account ? -1 : a.account > b.account ? 1 : 0);
  }
  function rosterFingerprint(meta, rows) {
    return hashString(JSON.stringify([meta.schema, meta.session, meta.scope, meta.count, rows.map(row => [row.account, row.buyerUid])]));
  }
  function hasRosterArea(sheet) {
    return Boolean(sheet) && (
      cellText(sheet.getCell("J1")) === ROSTER_TITLE ||
      cellText(sheet.getCell("J2")) === "名冊買家帳號" ||
      cellText(sheet.getCell("K2")) === "名冊買家UID" ||
      cellText(sheet.getCell("L1")).startsWith(ROSTER_PREFIX)
    );
  }
  function readSheetSession(sheet, ignoreComboArea = false) {
    let found = false, session = "";
    const rosterPresent = hasRosterArea(sheet);
    for (let rowNumber = 1; rowNumber <= sheet.rowCount; rowNumber += 1) {
      for (let column = 1; column <= 20; column += 1) {
        if (ignoreComboArea && column >= 14 && column <= 18) continue;
        if (rosterPresent && column >= 10 && column <= 12) continue;
        if (cellText(sheet.getCell(rowNumber, column)) === "直播Session") {
          found = true;
          session = cellText(sheet.getCell(rowNumber, column + 1));
        }
      }
    }
    return { found, session };
  }
  function readBuyerRoster(sheet, session) {
    if (!sheet || !hasRosterArea(sheet)) return { accounts: null, meta: null };
    try {
      const raw = cellText(sheet.getCell("L1"));
      if (!raw.startsWith(ROSTER_PREFIX)) throw new Error();
      const meta = JSON.parse(raw.slice(ROSTER_PREFIX.length));
      const expectedSession = session !== undefined ? session : (() => {
        const sheetSession = readSheetSession(sheet, cellText(sheet.getCell("N1")) === "本場優惠 v1");
        return sheetSession.found ? sheetSession.session : meta?.session;
      })();
      if (meta.schema !== 1 || typeof meta.session !== "string" || meta.session !== expectedSession ||
          !["來源 CSV", "本檔可見買家"].includes(meta.scope) ||
          !Number.isSafeInteger(meta.count) || meta.count < 0 || meta.count > Math.max(0, sheet.rowCount - 2) ||
          cellText(sheet.getCell("J1")) !== ROSTER_TITLE ||
          cellText(sheet.getCell("J2")) !== "名冊買家帳號" ||
          cellText(sheet.getCell("K2")) !== "名冊買家UID") throw new Error();
      const rawRows = Array.from({ length: meta.count }, (_, index) => {
        const result = effectiveBuyerText(sheet.getCell(index + 3, 10).value);
        if (!result.ok || !result.text) throw new Error();
        return { account: result.text, buyerUid: readBuyerUid(sheet.getCell(index + 3, 11).value) };
      });
      const rows = rosterRows(rawRows);
      if (rows.length !== rawRows.length || rosterFingerprint(meta, rows) !== meta.fingerprint) throw new Error();
      return { accounts: new Map(rows.map(row => [row.account, row.buyerUid])), meta };
    } catch {
      return { accounts: null, meta: null };
    }
  }
  function extractConfirmed(workbook, filename) {
    const sheet = workbook.getWorksheet("已確認");
    if (!sheet || norm(sheet.getCell(5, 1).text) !== "買家帳號") throw problem("WORKBOOK", `${filename}：找不到「已確認」或 A5「買家帳號」，請使用聊聊明細發送表。`);
    const accounts = [], issues = [], markerRows = [];
    const hasCombo = hasComboTitle(workbook), roster = readBuyerRoster(workbook.getWorksheet("設定與價格")).accounts;
    for (let row = 6; row <= sheet.rowCount; row++) {
      const blank = value => value == null || value === "";
      if (hasCombo && sheet.getCell(row, 2).value === "組合優惠" &&
          [1, 6, 7].every(col => blank(sheet.getCell(row, col).value))) {
        markerRows.push(row);
        continue;
      }
      const value = sheet.getCell(row, 1).value;
      const result = validateBuyerAccount(value);
      const hasOrder = [2, 3, 4, 5, 6, 7].some(col => sheet.getCell(row, col).value != null && sheet.getCell(row, col).value !== "");
      if (!result.ok) issues.push(`${filename}／已確認 A${row}：帳號不是文字或疑似 Excel 轉型，請核對原始資料並改回正確文字。`);
      else if (!result.text && hasOrder) issues.push(`${filename}／已確認 A${row}：有商品資料卻沒有買家帳號。`);
      else if (result.text) accounts.push({ account: result.text, row, buyerUid: (roster?.get(result.text) || "").replace(/^0+$/u, "") });
    }
    if (issues.length) throw problem("ACCOUNT", issues.join("\n"));
    return { accounts, sourceRows: accounts.length, uniqueCount: new Set(accounts.map(item => item.account)).size, markerRows };
  }
  async function readWorkbook(buffer, filename) {
    if (typeof ExcelJS === "undefined") throw problem("EXCELJS", "Excel 元件尚未載入，請重新整理頁面。");
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    return extractConfirmed(workbook, filename);
  }
  function buildQueue(entries, input, batchId = "notice:default") {
    const config = validateConfig(input), byAccount = new Map(), issues = [];
    for (const entry of entries) {
      for (const source of entry.accounts) {
        let buyer = byAccount.get(source.account);
        if (!buyer) { buyer = { account: source.account, buyerUid: "", message: renderMessage(config, source.account), sources: [] }; byAccount.set(source.account, buyer); }
        buyer.sources.push({ file: entry.name, row: source.row });
        if (!source.buyerUid || source.buyerUid === buyer.buyerUid) continue;
        if (buyer.buyerUid) issues.push(`帳號「${source.account}」在不同列或不同檔的買家 UID 不一樣（${buyer.buyerUid}／${source.buyerUid}，${entry.name}），為避免發錯人先不能開始，請核對原始檔案。`);
        else buyer.buyerUid = source.buyerUid;
      }
    }
    const items = [...byAccount.values()].sort((a, b) => a.account.localeCompare(b.account, "zh-Hant", { numeric: true }));
    if (!items.length) issues.push("目前沒有「已確認」買家帳號。");
    return { config, batchId, items, issues, sourceRows: entries.reduce((sum, entry) => sum + entry.sourceRows, 0) };
  }
  // 同一次通知以固定 ID＋帳號防重發；修改文字或增加 Excel 不會重設。
  function recordKey(batchId, account) { return JSON.stringify([batchId, account]); }
  function recordState(records, batchId, account) { return records[recordKey(batchId, account)]?.status || "ready"; }
  function runnableItems(queue, records) { return queue.items.filter(item => ["ready", "failed"].includes(recordState(records, queue.batchId, item.account))); }
  function assertRunAllowed(queue) {
    if (!queue?.items.length) throw problem("QUEUE", "請先匯入 Excel 並核對預覽。");
    if (queue.issues.length) throw problem("QUEUE", queue.issues.join("\n"));
  }
  function newBatch() {
    const unique = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    return { id: `notice:${unique}`, createdAt: new Date().toISOString() };
  }
  function resolveBatch(saved, legacyConfig, records = {}) {
    if (typeof saved?.id === "string" && saved.id) return { id: saved.id, createdAt: saved.createdAt || new Date().toISOString() };
    // 舊日期只作歷史紀錄索引，保留舊防重發；沒有日期比較或場次限制。
    if (validDate(legacyConfig?.closingDate)) return { id: legacyConfig.closingDate, createdAt: new Date().toISOString() };
    const recent = Object.values(records).filter(record => typeof record?.batchId === "string" || validDate(record?.closingDate)).sort((a, b) => String(b.time || "").localeCompare(String(a.time || "")))[0];
    return recent ? { id: recent.batchId || recent.closingDate, createdAt: new Date().toISOString() } : newBatch();
  }
  function mergeBackup(current, backup, batchId) {
    if (![1, 2].includes(backup?.version) || !backup.records || typeof backup.records !== "object" || Array.isArray(backup.records)) throw problem("RECORDS", "這不是有效的發送紀錄備份。");
    const incoming = {}, merged = { ...current }, priority = { sent: 3, pending: 2, failed: 1 };
    for (const [key, record] of Object.entries(backup.records)) {
      const scope = record?.batchId || record?.closingDate;
      if (typeof scope !== "string" || !scope || (!record.batchId && !validDate(record.closingDate)) || typeof record?.account !== "string" || !record.account || !validateBuyerAccount(record.account).ok || !["sent", "pending", "failed"].includes(record.status) || key !== recordKey(scope, record.account)) throw problem("RECORDS", "備份中有無效發送紀錄，未匯入。");
      incoming[key] = { ...record, batchId: scope };
    }
    const sourceBatch = resolveBatch(backup.activeBatch, null, incoming).id;
    function retain(key, record) { if (priority[record.status] > (priority[merged[key]?.status] || 0)) merged[key] = record; }
    for (const [key, record] of Object.entries(incoming)) {
      retain(key, record);
      // 匯入備份用於繼續同一份通知；將備份當次紀錄合併到本次，避免換電腦重發。
      if (record.batchId === sourceBatch) retain(recordKey(batchId, record.account), { ...record, batchId });
    }
    return merged;
  }
  function toCsv(rows) {
    return "\uFEFF" + rows.map((row, rowIndex) => row.map((value, colIndex) => {
      let text = String(value ?? "");
      // 帳號用固定文字公式保存，Excel 開啟 CSV 時不會吞掉前導零。
      // 公式只有跳脫過的字串常數，帳號內的等號等字元不會被當成運算。
      if (rowIndex > 0 && colIndex === 0) text = `="${text.replace(/"/gu, '""')}"`;
      else if (/^[=+@\-\t\r]/u.test(text)) text = `'${text}`;
      return `"${text.replace(/"/gu, '""')}"`;
    }).join(",")).join("\r\n");
  }
  function listCsv(queue, records) {
    const labels = { ready: "尚未發送", failed: "失敗，可再嘗試", pending: "可能已送出，請人工核對", sent: "已送出" };
    return toCsv([["買家帳號", "來源檔案", "狀態", "通知內容", "最後結果"], ...queue.items.map(item => {
      const record = records[recordKey(queue.batchId, item.account)];
      return [item.account, [...new Set(item.sources.map(source => source.file))].join("、"), labels[record?.status || "ready"] || "紀錄待核對", item.message, record?.detail || ""];
    })]);
  }

  /* CHAT CORE V1：明細、結單通知、回覆發送共用，三支的這一段要一字不差（tests/test_chat_core.cjs 會檢查），改一份就三份一起換。
     做法對齊「Shopee 帳號預檢」0.5.0：看頁面自己的搜尋資料，不只看畫面。只負責找到買家、核對、點開對話；不填字、不送出。 */
  function createChatCore({ fail, guard }) {
    const PANELS = "[data-winlist-shopee],[data-settlement-notice],[data-chat-reply],[data-account-precheck],[data-replay-add-order],#xx-chat-collect,#ethan-tool-dock-v1";
    const LIMITS = { input: 10000, ready: 30000, scope: 20000, query: 15000, message: 5000, open: 10000, retryDelay: 2000, poll: 100 };
    // 這些是整個頁面有問題，換下一位也一樣會失敗，批次要停下來。
    const PAGE_ERRORS = ["NETWORK", "SEARCH_INPUT", "SEARCH_NOT_READY", "SEARCH_SCOPE", "SEARCH_DATA", "STORE_CHANGED"];
    // 搜尋框的提示字就是目前的搜尋範圍；商品搜尋框（「搜尋商品名稱」）不算。
    const SCOPE_ALL = "搜尋全部", SCOPE_MENU = [SCOPE_ALL, "搜尋買家", "搜尋訊息", "搜尋訂單"];

    const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
    const isId = (value) => typeof value === "string" && /^[0-9]+$/u.test(value) && BigInt(value) > 0n;
    const isUid = (value) => typeof value === "number" && Number.isSafeInteger(value) && value > 0;
    const clean = (value) => String(value ?? "").normalize("NFKC").replace(/\s+/gu, " ").trim();

    function visible(element) {
      if (!element || !document.contains(element)) return false;
      const style = getComputedStyle(element), rect = element.getBoundingClientRect();
      return style.display !== "none" && style.visibility !== "hidden" && Number(style.opacity) !== 0 && rect.width > 0 && rect.height > 0;
    }
    const usable = (element) => visible(element) && !element.closest(PANELS);

    function check(stop) {
      guard(stop);
      if (navigator.onLine === false) throw fail("NETWORK", "目前沒有網路，未送出；請等網路恢復後再繼續。");
    }
    async function waitFor(read, ms, stop, poll) {
      const until = Date.now() + ms;
      while (true) {
        check(stop);
        const value = read();
        if (value) return value;
        const left = until - Date.now();
        if (left <= 0) return null;
        await new Promise((resolve) => setTimeout(resolve, Math.min(poll, left)));
      }
    }

    // ── 頁面資料（React fiber → Redux store）──
    function fiberOf(node) {
      const key = Object.keys(node || {}).find((k) => k.startsWith("__reactFiber$") || k.startsWith("__reactInternalInstance$"));
      return key ? node[key] : null;
    }
    function findStore(input = searchInput()) {
      for (let node = input, n = 0; node && n < 12; n += 1, node = node.parentElement) {
        for (let fiber = fiberOf(node), d = 0; fiber && d < 250; d += 1, fiber = fiber.return) {
          const props = fiber.memoizedProps, store = props?.store || props?.value?.store;
          if (typeof store?.getState !== "function" || typeof store.subscribe !== "function") continue;
          const state = store.getState();
          if (state?.searchReducer || state?.entityReducer) return store;
        }
      }
      return null;
    }
    /** 這個節點（或外層元件）的資料裡有沒有符合的項目，用來確認畫面上這一列就是這位買家。 */
    function boundTo(node, matches, maxDepth = 12) {
      const scan = (value, level) => {
        if (!isObject(value) || level > 2 || typeof value.getState === "function") return false;
        if (matches(value)) return true;
        return Object.keys(value).some((k) => !["store", "children", "ref"].includes(k) && isObject(value[k]) && scan(value[k], level + 1));
      };
      for (let fiber = fiberOf(node), d = 0; fiber && d < maxDepth; d += 1, fiber = fiber.return) if (scan(fiber.memoizedProps, 0)) return true;
      return false;
    }
    function clickable(node) {
      const key = Object.keys(node).find((k) => k.startsWith("__reactProps$"));
      return typeof fiberOf(node)?.memoizedProps?.onClick === "function" || typeof node[key]?.onClick === "function" || typeof node.onclick === "function";
    }

    // ── 畫面 ──
    function searchInputs() {
      return [...document.querySelectorAll('input[placeholder*="搜尋"]')].filter((el) => SCOPE_MENU.includes(clean(el.placeholder)) && usable(el));
    }
    function searchInput() {
      const found = searchInputs();
      return found.length === 1 ? found[0] : null;
    }
    function setSearch(input, value) {
      input.focus();
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      if (setter) setter.call(input, value);
      else input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
    /** 模擬一次滑鼠點擊。不可以傳 view：篡改猴的 window 是包裝物件，會讓事件建立失敗、整個沒點到。 */
    function click(element, ratio = 0.5) {
      element.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      const rect = element.getBoundingClientRect(), clientX = rect.left + rect.width * ratio, clientY = rect.top + rect.height / 2;
      const top = document.elementFromPoint(clientX, clientY), target = top && (element.contains(top) || top.contains(element)) ? top : element;
      const mouse = { bubbles: true, cancelable: true, composed: true, clientX, clientY, button: 0, buttons: 1, detail: 1 };
      const pointer = { ...mouse, pointerId: 1, pointerType: "mouse", isPrimary: true, width: 1, height: 1, pressure: 0.5 };
      const Pointer = typeof PointerEvent === "function" ? PointerEvent : MouseEvent;
      target.focus?.({ preventScroll: true });
      for (const [name, Type, init] of [
        ["pointerover", Pointer, pointer], ["mouseover", MouseEvent, mouse],
        ["pointerdown", Pointer, pointer], ["mousedown", MouseEvent, mouse],
        ["pointerup", Pointer, { ...pointer, buttons: 0 }], ["mouseup", MouseEvent, { ...mouse, buttons: 0 }],
        ["click", MouseEvent, { ...mouse, buttons: 0 }],
      ]) target.dispatchEvent(new Type(name, init));
    }
    const area = (element) => { const r = element.getBoundingClientRect(); return r.width * r.height; };
    function resultColumn(input) {
      const box = input.getBoundingClientRect();
      for (let node = input.parentElement, d = 0; node && d < 10; d += 1, node = node.parentElement) {
        const r = node.getBoundingClientRect();
        if (r.width >= box.width && r.width <= 700 && r.height >= 180) return node;
      }
      return null;
    }
    /** 搜尋結果裡整列文字就是這個帳號的那一列。 */
    function resultRow(account, input) {
      const box = input.getBoundingClientRect(), rows = [];
      for (const label of document.querySelectorAll("div,li,span,p")) {
        if (clean(label.textContent) !== clean(account) || !usable(label)) continue;
        let row = label;
        while (row.parentElement) {
          const r = row.getBoundingClientRect();
          if (r.width >= 180 && r.height >= 32 && r.height <= 100) break;
          row = row.parentElement;
        }
        const r = row.getBoundingClientRect();
        if (clean(row.textContent) === clean(account) && r.left <= box.right + 80 && r.right >= box.left - 30 && r.top >= box.bottom - 10 && r.height >= 32 && r.height <= 100) rows.push(row);
      }
      return rows.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0] || null;
    }
    /** 右邊對話上方的帳號。 */
    function headerShows(account, input) {
      const box = input.getBoundingClientRect();
      return [...document.querySelectorAll("div,span,p,h1,h2,h3")].some((el) => {
        if (clean(el.textContent) !== clean(account) || !usable(el)) return false;
        const r = el.getBoundingClientRect();
        return r.left > box.right + 30 && r.top < 320;
      });
    }

    // ── 搜尋範圍切到「搜尋全部」──
    function nearSearch(node, input) {
      const a = node.getBoundingClientRect(), b = input.getBoundingClientRect();
      return a.left <= b.right + 80 && a.right >= b.left - 80 && a.top >= b.top - 50 && a.top <= b.bottom + 400;
    }
    function clickOwner(element) {
      for (let node = element, d = 0; node && d < 4; d += 1, node = node.parentElement) {
        if (node.matches('button,[role="button"],[role="option"],[role="menuitem"]') || clickable(node)) return node;
      }
      return null;
    }
    const unique = (items) => items.filter((item, i) => item && items.indexOf(item) === i);
    function menuOptions() {
      const texts = [...document.querySelectorAll('button,[role="option"],[role="menuitem"],li,span,div')].filter((el) => SCOPE_MENU.includes(clean(el.textContent)) && usable(el));
      return unique(texts.map(clickOwner)).filter((option) => [...(option.parentElement?.children || [])].some((el) => el !== option && visible(el) && SCOPE_MENU.includes(clean(el.textContent))));
    }
    async function useAllScope(store, stop, limits) {
      const input = searchInput();
      if (!input) throw fail("SEARCH_INPUT", "找不到唯一的聊聊搜尋框，請確認頁面正常。");
      if (clean(input.placeholder) === SCOPE_ALL) return input;
      const before = searchState(store).searchFilter;
      // 選單很慢：先出現在左上角，過幾秒才移到搜尋框下面，所以要等位置對了才點。
      const allOption = () => {
        const found = menuOptions().filter((el) => clean(el.textContent) === SCOPE_ALL && nearSearch(el, input));
        return found.length === 1 ? found[0] : null;
      };
      let option = allOption();
      if (!option) {
        let triggers = [];
        for (let node = input.parentElement, d = 0; node && d < 3 && !triggers.length; d += 1, node = node.parentElement) {
          triggers = unique([...node.querySelectorAll('button,[role="button"],[aria-haspopup],svg')].map(clickOwner)).filter((el) => visible(el) && nearSearch(el, input));
        }
        const named = triggers.filter((el) => el.hasAttribute("aria-haspopup") || /搜尋|範圍|篩選/u.test(`${el.getAttribute("aria-label")} ${el.getAttribute("title")}`));
        if (named.length === 1) triggers = named;
        if (triggers.length !== 1) throw fail("SEARCH_SCOPE", "找不到搜尋範圍的選單，請人工切到「搜尋全部」後再試。");
        click(triggers[0]);
        option = await waitFor(allOption, limits.scope, stop, limits.poll);
        if (!option) throw fail("SEARCH_SCOPE", "搜尋範圍的選單沒有打開，請人工切到「搜尋全部」後再試。");
      }
      click(option);
      const switched = await waitFor(() => {
        const current = searchInput();
        return current && clean(current.placeholder) === SCOPE_ALL && !menuOptions().length && searchState(store).searchFilter !== before ? current : null;
      }, limits.scope, stop, limits.poll);
      if (!switched) throw fail("SEARCH_SCOPE", "搜尋範圍沒有切到「搜尋全部」，請人工切好再試。");
      return switched;
    }

    // ── 搜尋一次 ──
    function searchState(store) {
      const s = store.getState()?.searchReducer;
      if (!isObject(s) || typeof s.keyword !== "string" || !["string", "number"].includes(typeof s.searchFilter)) throw fail("SEARCH_DATA", "聊聊的搜尋資料格式和預期不同，未送出；請告訴 Claude。");
      return s;
    }
    const branchOf = (s, name) => {
      const b = s.searchResult?.[name];
      return isObject(b) && typeof b.status === "string" && Array.isArray(b.results) ? b : null;
    };
    /** 只認「清空 → 這個帳號 → 結果重設 → 完成」走完的那一次，不會拿到上一位的結果。 */
    function startSearch(input, store, account, stop) {
      const filter = searchState(store).searchFilter;
      let phase = "clear", expected = "", failure = null, active = true;
      const user = { reset: false, rows: null, status: "" }, message = { reset: false, rows: null, status: "" };
      function track(slot, branch) {
        if (!branch) return;
        slot.status = branch.status;
        // 狀態變回空白＝新的搜尋開始了；這時可能已經有頁面自己併進來的 1 筆，要等 succeed 才算數。
        if (branch.status === "") { slot.reset = true; slot.rows = null; }
        else if (slot.reset && branch.status === "succeed") slot.rows = branch.results;
      }
      function look() {
        if (!active || failure) return;
        try {
          check(stop);
          if (searchInput() !== input) throw fail("SEARCH_UNRELIABLE", "搜尋框中途被替換，未送出。");
          if (findStore(input) !== store) throw fail("STORE_CHANGED", "聊聊頁面中途重新載入，未送出；請重新整理頁面再繼續。");
          if (input.value !== expected) throw fail("SEARCH_UNRELIABLE", "搜尋框的字中途被改動，未送出；發送時請不要操作聊聊。");
          const s = searchState(store);
          if (s.searchFilter !== filter) throw fail("SEARCH_UNRELIABLE", "搜尋範圍中途被改動，未送出；發送時請不要操作聊聊。");
          if (phase === "clear") { if (s.keyword === "") phase = "cleared"; return; }
          if (phase === "cleared" || (s.keyword === "" && !user.reset && !message.reset)) return;
          if (s.keyword !== account) throw fail("SEARCH_UNRELIABLE", "搜尋的關鍵字中途被改動，未送出；發送時請不要操作聊聊。");
          const userBranch = branchOf(s, "user");
          if (!userBranch) throw fail("SEARCH_DATA", "聊聊的買家搜尋結果格式和預期不同，未送出；請告訴 Claude。");
          track(user, userBranch);
          track(message, branchOf(s, "message"));
        } catch (error) { failure = error; }
      }
      const unsubscribe = store.subscribe(look);
      const until = (read, ms, poll) => waitFor(() => { look(); if (failure) throw failure; return read(); }, ms, stop, poll);
      return {
        async run(onTyped, limits) {
          setSearch(input, "");
          if (!await until(() => phase === "cleared", limits.query, limits.poll)) return { timeout: "清空搜尋框後頁面沒有回應" };
          phase = "typed"; expected = account;
          setSearch(input, account);
          onTyped();
          if (await until(() => user.rows, limits.query, limits.poll)) return { rows: user.rows };
          return { timeout: user.reset ? `搜尋已送出但一直沒完成（狀態：${user.status || "等待中"}）` : "頁面沒有開始搜尋" };
        },
        messages: async (limits) => (await until(() => message.rows, limits.message, limits.poll)) ? message.rows : null,
        close() { active = false; unsubscribe?.(); },
      };
    }

    // ── 核對 ──
    function pickUser(rows, account, uid) {
      const same = rows.filter((r) => isObject(r) && r.to_name === account);
      if (!same.length) return null;
      if (same.length > 1) throw fail("SEARCH_AMBIGUOUS", "搜尋到不只一筆完全相同的帳號，為避免發錯人未送出；請人工核對。");
      if (uid && isUid(same[0].to_id) && String(same[0].to_id) !== uid) throw fail("UID_MISMATCH", "搜尋到同名帳號，但 UID 和名單不同，為避免發錯人未送出；請人工核對。");
      if (same[0].is_blocked === true) throw fail("CHAT_BLOCKED", "聊聊已封鎖，未送出。");
      return same[0];
    }
    /** 買家搜尋 0 筆時，改用「買家訊息」的結果。要 UID 相同，或是認得的那一則訊息編號，才算同一位。 */
    function pickMessages(rows, account, uid, messageId) {
      const same = rows.filter((r) => isObject(r) && r.to_name === account);
      if (!same.length) return { note: "買家訊息也沒有同名的結果" };
      if (uid && same.some((r) => isUid(r.to_id) && String(r.to_id) !== uid)) throw fail("UID_MISMATCH", "買家訊息裡有同名帳號，但 UID 和名單不同，為避免發錯人未送出；請人工核對。");
      const known = uid ? same : same.filter((r) => r.message_id === messageId);
      if (!known.length) return { note: "買家訊息有同名的結果，但對不到收集時的那一則" };
      if (known.some((r) => !isUid(r.to_id) || !isId(r.message_id) || !isId(r.conversation_id))) return { note: "買家訊息的結果資料不完整" };
      if (new Set(known.map((r) => `${r.conversation_id}/${r.to_id}`)).size !== 1) return { note: "買家訊息對到不只一個對話" };
      return { rows: known };
    }

    // ── 點開並確認右邊真的是這位 ──
    async function confirmOpened({ store, input, account, uid, target, again }, stop, limits) {
      let why = "";
      const read = () => {
        const state = store.getState(), id = state?.conversationReducer?.currentConversationId, talk = state?.entityReducer?.conversations?.[id];
        if (!isObject(talk) || talk.to_name !== account) { why = "右邊沒有切到這位的對話"; return null; }
        if (uid && isUid(talk.to_id) && String(talk.to_id) !== uid) throw fail("UID_MISMATCH", "打開的對話 UID 和名單不同，為避免發錯人未送出；請人工核對。");
        const knownUid = uid || (isUid(target.to_id) ? String(target.to_id) : "");
        if (knownUid ? String(talk.to_id) !== knownUid : isId(target.id) && String(id) !== target.id) { why = "打開的對話和搜尋結果不是同一位"; return null; }
        if (talk.is_blocked === true) throw fail("CHAT_BLOCKED", "點開對話後確認聊聊已封鎖，未送出。");
        if (talk.is_blocked !== false && target.is_blocked !== false) { why = "讀不到這位有沒有被封鎖"; return null; }
        const current = searchInput() || input;
        if (!document.contains(current) || !headerShows(account, current)) { why = "右邊上方的帳號對不起來"; return null; }
        return { id: String(id), toId: talk.to_id };
      };
      let opened = await waitFor(read, limits.open * 0.4, stop, limits.poll);
      if (!opened) { again?.(); opened = await waitFor(read, limits.open * 0.6, stop, limits.poll); }
      if (!opened) throw fail("CHAT_OPEN_UNVERIFIED", `點了搜尋結果，但${why}`);
      return {
        store, ...opened,
        /** 填字前、按送出前再問一次：右邊還是不是這位。 */
        isCurrent() {
          const state = store.getState(), talk = state?.entityReducer?.conversations?.[opened.id], current = searchInput();
          return String(state?.conversationReducer?.currentConversationId) === opened.id && isObject(talk) && talk.to_name === account
            && String(talk.to_id) === String(opened.toId) && talk.is_blocked !== true && Boolean(current) && headerShows(account, current);
        },
      };
    }
    function userNode(input, target, account) {
      const matches = (v) => v.to_name === account && (target.id == null || v.id === target.id) && (!isUid(target.to_id) || v.to_id === target.to_id);
      const nodes = [...(resultColumn(input)?.querySelectorAll("div,li,span,p") || [])].filter((el) => clean(el.textContent) === clean(account) && usable(el) && boundTo(el, matches));
      return nodes.sort((a, b) => area(a) - area(b))[0] || resultRow(account, input);
    }
    function messageNode(input, rows) {
      const matches = (v) => rows.some((r) => v.message_id === r.message_id && v.conversation_id === r.conversation_id && v.to_name === r.to_name && v.to_id === r.to_id);
      const nodes = [...(resultColumn(input)?.querySelectorAll("div,li,span,p,button") || [])].filter((el) => usable(el) && !el.closest('a,input,textarea,[contenteditable="true"]') && clickable(el) && boundTo(el, matches, el.matches("button") ? 1 : 12));
      // 取最外層的那一列，才不會點到列裡面的頭像或小按鈕。
      return nodes.find((el) => !nodes.some((other) => other !== el && other.contains(el))) || null;
    }

    async function searchOnce({ store, account, uid, messageId, stop, onStage, limits }) {
      const input = await useAllScope(store, stop, limits), session = startSearch(input, store, account, stop);
      const open = (node, target, again) => {
        check(stop);
        session.close();
        onStage("RESULT_FOUND");
        click(node);
        onStage("RESULT_LABEL_CLICKED");
        return confirmOpened({ store, input, account, uid, target, again }, stop, limits);
      };
      try {
        const found = await session.run(() => onStage("SEARCH_TYPED"), limits);
        if (found.timeout) return { code: "SEARCH_UNFINISHED", note: found.timeout };
        const target = pickUser(found.rows, account, uid);
        if (target) {
          // 結果資料比畫面早一步出來，等這一列畫好。
          const node = await waitFor(() => userNode(input, target, account), limits.message, stop, limits.poll);
          if (!node) throw fail("CHAT_OPEN_UNVERIFIED", "搜尋到這位，但畫面上找不到可以點的結果");
          return { opened: await open(node, target, () => {
            const row = resultRow(account, input);
            if (row) { click(row, 0.2); onStage("RESULT_ROW_CLICKED"); }
          }) };
        }
        const none = found.rows.length ? `買家搜尋有 ${found.rows.length} 筆部分相符、沒有完全相同的帳號` : "買家搜尋 0 筆";
        if (!uid && !messageId) return { code: "SEARCH_UNCONFIRMED", note: `${none}；名單沒有這位的 UID，不能改用買家訊息核對` };
        const rows = await session.messages(limits);
        if (!rows) return { code: "SEARCH_UNCONFIRMED", note: `${none}；買家訊息的搜尋沒有完成` };
        const picked = pickMessages(rows, account, uid, messageId);
        if (!picked.rows) return { code: "SEARCH_UNCONFIRMED", note: `${none}；${picked.note}` };
        const node = await waitFor(() => messageNode(input, picked.rows), limits.message, stop, limits.poll);
        if (!node) return { code: "SEARCH_UNCONFIRMED", note: `${none}；買家訊息有這位，但畫面上找不到可以點的結果` };
        onStage("FOUND_BY_MESSAGE");
        return { opened: await open(node, { id: picked.rows[0].conversation_id, to_id: picked.rows[0].to_id }) };
      } catch (error) {
        if (error?.code !== "CHAT_OPEN_UNVERIFIED") throw error;
        return { code: error.code, note: error.message };
      } finally { session.close(); }
    }

    /**
     * 找到買家並點開對話。沒有完全相同的結果、逾時或沒點開，會清空、等 2 秒再搜一次；帳號重複、UID 不同、已封鎖不重試。
     * 讀不到頁面資料時回傳 null，由呼叫的腳本決定要不要用舊的看畫面方式。
     */
    async function openBuyer({ account, uid = "", messageId = "", stop, onStage = () => {}, limits: custom = {} }) {
      const limits = { ...LIMITS, ...custom };
      const input = await waitFor(searchInput, limits.input, stop, limits.poll);
      if (!input) throw fail("SEARCH_INPUT", searchInputs().length > 1 ? "找到不只一個聊聊搜尋框，請重新整理頁面。" : "找不到聊聊的搜尋框，請確認頁面正常。");
      const store = findStore(input);
      if (!store) return null;
      const ready = await waitFor(() => { const s = store.getState()?.searchReducer; return isObject(s) && branchOf(s, "user"); }, limits.ready, stop, limits.poll);
      if (!ready) throw fail("SEARCH_NOT_READY", "聊聊的搜尋功能一直沒有載入好；請按 F5 重新整理，等約 20 秒再繼續。");
      const buyer = { store, account: String(account ?? "").trim(), uid: /^[1-9][0-9]*$/u.test(String(uid ?? "")) ? String(uid) : "", messageId: String(messageId ?? ""), stop, onStage, limits };
      const first = await searchOnce(buyer);
      if (first.opened) return first.opened;
      onStage("SEARCH_RETRY");
      const box = searchInput();
      if (box) setSearch(box, "");
      const resume = Date.now() + limits.retryDelay;
      await waitFor(() => Date.now() >= resume, limits.retryDelay + limits.poll, stop, limits.poll);
      const second = await searchOnce(buyer);
      if (second.opened) return second.opened;
      const ending = second.code === "CHAT_OPEN_UNVERIFIED" ? "為避免發錯人未送出；請人工核對。" : "搜尋未確認，未送出；請人工核對，不能據此認定帳號不存在。";
      throw fail(second.code, `${second.note}（已自動重搜 1 次${first.note === second.note ? "，結果一樣" : `；第一次：${first.note}`}）。${ending}`);
    }
    return { openBuyer, findStore, PANELS, PAGE_ERRORS };
  }
  /* END CHAT CORE V1 */
  const chat = createChatCore({ fail: problem, guard: stop => assertSafe(stop) });

  // 以下看畫面的搜尋方式，只在讀不到頁面資料時才用；輸入框與送出沿用現有明細腳本的方式。
  function visible(element) {
    if (!element?.isConnected) return false;
    const style = getComputedStyle(element), rect = element.getBoundingClientRect();
    return style.display !== "none" && style.visibility !== "hidden" && Number(style.opacity) !== 0 && rect.width > 0 && rect.height > 0;
  }
  function firstVisible(selectors) {
    for (const selector of selectors) { const element = [...document.querySelectorAll(selector)].find(visible); if (element) return element; }
    return null;
  }
  function detectSecurityChallenge() {
    if (['iframe[src*="captcha" i]', 'iframe[src*="challenge" i]', 'iframe[title*="captcha" i]', '[class*="captcha" i]', '[id*="captcha" i]'].some(selector => [...document.querySelectorAll(selector)].some(visible))) return true;
    return [...document.querySelectorAll('[role="dialog"], [class*="modal" i]')].filter(visible).some(element => /拼圖驗證|完成拼圖|安全驗證|請驗證|captcha|security challenge/iu.test(norm(element.textContent)));
  }
  function assertSafe(stopRequested) {
    if (stopRequested?.()) throw problem("STOP", "已停止。");
    if (detectSecurityChallenge()) throw problem("SECURITY_CHALLENGE", "偵測到拼圖／安全驗證，已停止，請人工處理。");
    const otherStop = document.querySelector('[data-winlist-shopee="1"]')?.shadowRoot?.querySelector("[data-stop]");
    if (otherStop && !otherStop.classList.contains("wl-hidden") && visible(otherStop)) throw problem("OTHER_SENDER", "明細腳本正在發送，請先停止明細發送再執行結單通知。");
  }
  async function waitFor(predicate, timeoutMs, stopRequested) {
    const deadline = Date.now() + timeoutMs;
    do { assertSafe(stopRequested); const result = predicate(); if (result) return result; await new Promise(resolve => setTimeout(resolve, 200)); } while (Date.now() < deadline);
    return null;
  }
  function setNativeValue(element, value) {
    const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
    if (setter) setter.call(element, value); else element.value = value;
    element.dispatchEvent(new Event("input", { bubbles: true })); element.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function composerText(composer) { return composer instanceof HTMLTextAreaElement ? composer.value : composer.textContent; }
  function setComposer(composer, text) {
    if (composer instanceof HTMLTextAreaElement) setNativeValue(composer, text);
    else { composer.textContent = text; composer.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text })); }
  }
  function activateElement(element, horizontalRatio = 0.5) {
    const rect = element.getBoundingClientRect(), x = rect.left + rect.width * horizontalRatio, y = rect.top + rect.height / 2;
    const pointed = document.elementFromPoint(x, y), target = pointed && (element === pointed || element.contains(pointed)) ? pointed : element;
    // Tampermonkey 的 window 可能是沙盒代理，不能作為 UIEventInit.view。
    // 不指定 view，讓瀏覽器使用預設 null，避免 PointerEvent／MouseEvent 建構失敗。
    const options = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, button: 0, buttons: 1 };
    const PointerCtor = typeof PointerEvent === "function" ? PointerEvent : MouseEvent;
    target.dispatchEvent(new PointerCtor("pointerdown", options)); target.dispatchEvent(new MouseEvent("mousedown", options));
    target.dispatchEvent(new PointerCtor("pointerup", { ...options, buttons: 0 })); target.dispatchEvent(new MouseEvent("mouseup", { ...options, buttons: 0 })); target.dispatchEvent(new MouseEvent("click", { ...options, buttons: 0 }));
  }
  function exactSearchResult(account, input) {
    const inputRect = input.getBoundingClientRect();
    return [...document.querySelectorAll("div,li,span,p")].filter(element => visible(element) && norm(element.textContent) === account && !element.closest(chat.PANELS)).map(label => {
      let row = label;
      while (row.parentElement) { const rect = row.getBoundingClientRect(); if (rect.width >= 180 && rect.height >= 32 && rect.height <= 100) break; row = row.parentElement; }
      return { row, label };
    }).filter(({ row }) => {
      const rect = row.getBoundingClientRect();
      return norm(row.textContent) === account && rect.left <= inputRect.right + 80 && rect.right >= inputRect.left - 30 && rect.top >= inputRect.bottom - 10 && rect.height >= 32 && rect.height <= 100;
    }).sort((a, b) => a.label.getBoundingClientRect().width * a.label.getBoundingClientRect().height - b.label.getBoundingClientRect().width * b.label.getBoundingClientRect().height)[0] || null;
  }
  function exactConversationHeader(account, input) {
    const inputRect = input.getBoundingClientRect();
    return [...document.querySelectorAll("div,span,p,h1,h2,h3")].find(element => visible(element) && !element.closest(chat.PANELS) && norm(element.textContent) === account && element.getBoundingClientRect().left > inputRect.right + 30 && element.getBoundingClientRect().top < 320) || null;
  }
  function findSendButton(composer) {
    const box = composer.getBoundingClientRect();
    const candidates = [...document.querySelectorAll('button:not([disabled]),[role="button"]:not([aria-disabled="true"]),[aria-label*="send" i],[aria-label*="送出"],[aria-label*="發送"],[title*="send" i],[title*="送出"],[title*="發送"],[class*="send" i],[data-testid*="send" i],svg.chat-icon,svg')]
      .map(element => element.closest('button,[role="button"],[tabindex]:not([tabindex="-1"])') || element)
      .filter((element, index, items) => items.indexOf(element) === index && visible(element) && !element.closest(chat.PANELS) && !element.hasAttribute("disabled") && element.getAttribute("aria-disabled") !== "true")
      .map(element => {
        const rect = element.getBoundingClientRect();
        if (rect.width < 12 || rect.height < 12 || rect.width > 120 || rect.height > 120 || rect.right < box.right - 150 || rect.left > box.right + 50 || rect.bottom < box.top - 25 || rect.top > box.bottom + 45) return null;
        const metadata = ["aria-label", "title", "data-testid", "class"].map(name => element.getAttribute(name)).join(" ") + element.id;
        const text = norm(element.textContent);
        let score = 300 - Math.abs(rect.right - box.right) - Math.abs(rect.bottom - box.bottom);
        if (/send|submit|送出|發送/iu.test(metadata)) score += 500;
        if (/send|submit|送出|發送/iu.test(text)) score += 300;
        if (element.tagName === "BUTTON") score += 60;
        if (text && !/send|submit|送出|發送/iu.test(text)) score -= 120;
        return { element, score };
      }).filter(Boolean).sort((a, b) => b.score - a.score);
    return candidates[0]?.element || null;
  }
  function searchKey(element, key, keyCode) {
    for (const type of ["keydown", "keypress", "keyup"]) {
      const event = new KeyboardEvent(type, { key, code: key, bubbles: true, cancelable: true, composed: true });
      Object.defineProperty(event, "keyCode", { get: () => keyCode }); Object.defineProperty(event, "which", { get: () => keyCode }); element.dispatchEvent(event);
    }
  }
  /** 找到買家並點開，回傳「右邊還是不是這位」的檢查。 */
  async function openChat(item, stopRequested, limits) {
      const opened = await chat.openBuyer({ account: item.account, uid: item.buyerUid, stop: stopRequested, limits });
      if (opened) return opened.isCurrent;
      const input = await waitFor(() => firstVisible(CHAT_SELECTORS.searchInputs), 10000, stopRequested);
      if (!input) throw problem("SEARCH_INPUT", "找不到搜尋框。");
      input.focus(); setNativeValue(input, ""); setNativeValue(input, item.account);
      const result = await waitFor(() => exactSearchResult(item.account, input), 8000, stopRequested);
      if (!result) throw problem("BUYER_NOT_FOUND", "搜尋不到完全相同的買家帳號，未送出。");
      assertSafe(stopRequested); activateElement(result.label);
      let verified = await waitFor(() => exactConversationHeader(item.account, input), 2500, stopRequested);
      if (!verified) { assertSafe(stopRequested); activateElement(result.row, 0.2); verified = await waitFor(() => exactConversationHeader(item.account, input), 2500, stopRequested); }
      if (!verified) { input.focus(); searchKey(input, "ArrowDown", 40); searchKey(input, "Enter", 13); verified = await waitFor(() => exactConversationHeader(item.account, input), 3000, stopRequested); }
      if (!verified) throw problem("HEADER", "右側對話帳號無法核對，未送出。");
      return () => Boolean(exactConversationHeader(item.account, input));
  }
  async function sendOne(item, { dryRun, stopRequested, beforeClick, limits = {} }) {
    let composer = null, clicked = false, isCurrent = () => false, filled = false;
    try {
      isCurrent = await openChat(item, stopRequested, limits);
      composer = await waitFor(() => firstVisible(CHAT_SELECTORS.composers), 8000, stopRequested);
      if (!composer) throw problem("COMPOSER", "找不到訊息輸入框，未送出。");
      if (multiline(composerText(composer))) throw problem("DRAFT", "買家對話已有草稿，請先人工處理；未覆寫、未送出。");
      if (dryRun) return;
      assertSafe(stopRequested);
      if (!isCurrent()) throw problem("HEADER", "對話帳號已變動，未送出。");
      composer.focus(); setComposer(composer, item.message); filled = true;
      const button = await waitFor(() => findSendButton(composer), 5000, stopRequested);
      if (!button) throw problem("SEND_BUTTON", "找不到送出按鈕，未送出。");
      assertSafe(stopRequested);
      if (!isCurrent() || !document.contains(composer) || multiline(composerText(composer)) !== multiline(item.message)) throw problem("CHAT_CHANGED", "對話或通知內容已變動，未送出。");
      // 在送出前持久保存 pending。即使關頁／斷線，重新匯入也不會自動重發。
      beforeClick();
      assertSafe(stopRequested);
      clicked = true; activateElement(button);
      const cleared = await waitFor(() => document.contains(composer) && isCurrent() && composerText(composer) === "", 7000, stopRequested);
      if (!cleared) throw problem("SEND_UNCERTAIN", "已點送出但未確認輸入框清空，請人工查看聊聊，暫停自動重試。");
    } finally {
      // 只清除本腳本填入、尚未點送出的文字；不動原草稿或可能已送出的對話。
      if (!clicked && filled && composer && document.contains(composer) && isCurrent() && multiline(composerText(composer)) === multiline(item.message)) setComposer(composer, "");
    }
  }
  const STOP_CODES = ["STOP", "SECURITY_CHALLENGE", "OTHER_SENDER", "BATCH_CHANGED", "DRAFT"];
  function download(text, filename, type) {
    const url = URL.createObjectURL(new Blob([text], { type })), anchor = document.createElement("a");
    anchor.href = url; anchor.download = filename; document.body.append(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function init() {
    if (document.querySelector("[data-settlement-notice]")) return;
    const host = document.createElement("div"); host.setAttribute("data-settlement-notice", "1"); document.body.append(host);
    const root = host.attachShadow({ mode: "open" });
    let dock;
    try{
    const savedConfig = GM_getValue(STORE.config, null);
    const rawRecords=GM_getValue(STORE.records,{});if(!rawRecords||typeof rawRecords!=="object"||Array.isArray(rawRecords))throw new Error("發送紀錄格式有問題，請先恢復紀錄備份。");
    const state = { entries: [], queue: null, running: false, importing: false, stop: false, logs: [], batch: resolveBatch(GM_getValue(STORE.batch, null), savedConfig, GM_getValue(STORE.records, {}) || {}) };
    let config;
    try { config = validateConfig(savedConfig || DEFAULT_CONFIG); } catch { config = { ...DEFAULT_CONFIG }; }
    GM_setValue(STORE.batch, state.batch); GM_setValue(STORE.config, config);
    root.innerHTML = `<style>
      :host{all:initial;font:14px/1.5 "Microsoft JhengHei",sans-serif;color:#253047}
      *{box-sizing:border-box} .panel{position:fixed;left:18px;bottom:18px;width:450px;max-width:calc(100vw - 36px);max-height:88vh;background:#fff;border:1px solid #cbd5e1;border-radius:12px;box-shadow:0 8px 32px #0003;z-index:2147483646;visibility:hidden;overflow:hidden}
      header{padding:10px 14px;background:#473968;color:white;display:flex;justify-content:space-between;align-items:center;cursor:grab;user-select:none;touch-action:none}.dragging header{cursor:grabbing}header button{background:#ffffff25;color:white;border:0;cursor:pointer}
      .body{padding:14px;max-height:calc(88vh - 48px);overflow:auto}.closed .body{display:none}h3{font-size:15px;margin:8px 0}p{margin:8px 0}.mini{font-size:12px;color:#566277}
      label{display:block;margin:8px 0}input,textarea,select,button{font:inherit}textarea,select{width:100%;padding:7px;border:1px solid #b8c2d1;border-radius:6px;background:white;color:#253047}textarea{resize:vertical;min-height:110px}
      .actions{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}button{padding:7px 10px;border:1px solid #b8c2d1;border-radius:6px;background:#f6f7fa;cursor:pointer}button.primary{background:#473968;border-color:#473968;color:white}button.danger{background:#b91c1c;color:white;border-color:#b91c1c}button:disabled{opacity:.5;cursor:default}
      .check{display:flex;gap:8px;align-items:start}.check input{margin-top:5px}.file{border-bottom:1px solid #e2e8f0;padding:8px 0;overflow-wrap:anywhere}.file button{float:right}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f5f3f9;padding:10px;border-radius:6px;margin:8px 0}.status{white-space:pre-wrap;overflow-wrap:anywhere}.error{color:#b91c1c}.success{color:#166534}.stop{position:sticky;bottom:0;width:100%;margin-top:8px}.hidden{display:none}.log{font-size:12px;max-height:140px;overflow:auto}
    </style><section class="panel"><header><strong>多場結單通知 v${VERSION}</strong><button data-collapse>收合</button></header><div class="body">
      <h3>1. 通知範本</h3><label>通知文字<textarea data-config="template"></textarea></label><p class="mini">日期與直播間名稱直接寫在通知文字中。可使用 {買家} 代入帳號；修改後會更新預覽並保存。</p>
      <div class="actions"><button data-export-config>匯出範本設定</button><button data-import-config>匯入範本設定</button><input data-config-file type="file" accept=".json" hidden></div>
      <h3>2. 匯入要通知的 Excel</h3><input data-files type="file" accept=".xlsx" multiple><p class="mini">只讀「已確認」，不讀「待確認」；有買家名冊時，會用裡面的 UID 核對是不是同一位。可一次多選或分次加入，份數不限；同一帳號只通知一次。</p>
      <div data-file-list></div><p data-summary class="status"></p>
      <label>買家預覽<select data-preview-select></select></label><p data-source class="mini"></p><pre data-preview>請先匯入 Excel。</pre>
      <div class="actions"><button data-export-list>匯出名單與結果 CSV</button><button data-export-records>備份發送紀錄</button><button data-import-records>匯入發送紀錄</button><input data-records-file type="file" accept=".json" hidden></div>
      <h3>3. 核對後啟動</h3><label class="check"><input data-dry type="checkbox" checked><span>演練：只搜尋前 3 位、核對帳號與輸入框，不填訊息、不送出。</span></label>
      <p class="mini">由員工決定通知時間；每次操作間隔 15～25 秒。請勿同時操作其他明細發送。</p>
      <label class="check"><input data-authorize type="checkbox"><span>我已核對買家帳號與完整通知文字，授權本次操作。</span></label>
      <button data-start class="primary">開始演練</button><p data-status class="status"></p><button data-stop class="danger stop hidden">緊急停止</button>
      <details><summary>可能已送出：人工核對</summary><p class="mini">中斷前已嘗試送出者不會自動重試。先到該買家聊聊核對，再指定結果。</p><select data-pending></select><div class="actions"><button data-mark-sent>確認已送出</button><button data-retry>確認沒送出，允許再試</button></div></details>
      <details><summary>日後發送另一份通知</summary><p class="mini">本次通知的防重發紀錄會一直保留。日後需要再次通知相同買家時，按下面按鈕開始新的通知，再選擇 Excel。</p><button data-new-notice>開始新的通知</button></details>
      <pre data-log class="log"></pre>
    </div></section>`;
    const $ = selector => root.querySelector(selector), settings = [...root.querySelectorAll("[data-config]")];
    const panel = $(".panel"), header = $("header");
    const savedPosition = GM_getValue(STORE.panelPosition, null);
    let drag = null;
    function placePanel(left, top) {
      const rect = panel.getBoundingClientRect();
      panel.style.left = `${Math.min(Math.max(8, left), Math.max(8, window.innerWidth - rect.width - 8))}px`;
      panel.style.top = `${Math.min(Math.max(8, top), Math.max(8, window.innerHeight - rect.height - 8))}px`;
      panel.style.right = "auto"; panel.style.bottom = "auto";
    }
    function savePanelPosition() {
      const rect = panel.getBoundingClientRect();
      if(!(rect.width>0&&rect.height>0))return;
      GM_setValue(STORE.panelPosition, { left: Math.round(rect.left), top: Math.round(rect.top) });
    }
    function keepPanelInView() {
      if (!panel.style.top) return;
      const rect = panel.getBoundingClientRect(); placePanel(rect.left, rect.top);
    }
    requestAnimationFrame(() => {
      const rect = panel.getBoundingClientRect();
      placePanel(Number.isFinite(savedPosition?.left) ? savedPosition.left : rect.left, Number.isFinite(savedPosition?.top) ? savedPosition.top : rect.top);
    });
    header.addEventListener("pointerdown", event => {
      if (event.button !== 0 || event.target.closest("button")) return;
      const rect = panel.getBoundingClientRect();
      drag = { id: event.pointerId, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top };
      header.setPointerCapture(event.pointerId); panel.classList.add("dragging"); event.preventDefault();
    });
    header.addEventListener("pointermove", event => {
      if (drag?.id === event.pointerId) placePanel(event.clientX - drag.offsetX, event.clientY - drag.offsetY);
    });
    function finishDrag(event) {
      if (!drag || (event?.pointerId != null && drag.id !== event.pointerId)) return;
      const id = drag.id; drag = null; panel.classList.remove("dragging"); savePanelPosition();
      if (header.hasPointerCapture(id)) header.releasePointerCapture(id);
    }
    header.addEventListener("pointerup", finishDrag);
    header.addEventListener("pointercancel", finishDrag);
    header.addEventListener("lostpointercapture", finishDrag);
    window.addEventListener("blur", () => finishDrag());
    window.addEventListener("resize", () => { keepPanelInView(); savePanelPosition(); });
    if (typeof ResizeObserver === "function") new ResizeObserver(keepPanelInView).observe(panel);
    dock=createEthanToolDock({id:"settlement",label:"結單",name:"多場結單通知",version:VERSION,order:40,colour:"#473968",panel,collapse:$("[data-collapse]"),lockRunning:true});
    const showStatus = (message, error = false) => {dock.status(error); $("[data-status]").textContent = message; $("[data-status]").className = `status ${error ? "error" : ""}`; };
    const readRecords = () => {
      const result = GM_getValue(STORE.records, {});
      if (!result || typeof result !== "object" || Array.isArray(result)) throw problem("RECORDS", "發送紀錄格式有問題，請先恢復紀錄備份。");
      return result;
    };
    const writeRecord = (item, status, detail) => {
      const records = readRecords();
      records[recordKey(state.queue.batchId, item.account)] = { account: item.account, batchId: state.queue.batchId, status, message: item.message, detail, time: new Date().toISOString() };
      GM_setValue(STORE.records, records);refreshNotice();
    };
    const log = message => { state.logs.push(`${new Date().toLocaleTimeString("zh-TW", { timeZone: "Asia/Taipei" })} ${message}`); state.logs = state.logs.slice(-300); $("[data-log]").textContent = state.logs.join("\n"); $("[data-log]").scrollTop = $("[data-log]").scrollHeight; };
    const refreshNotice=()=>dock.setNotice(Object.entries(readRecords()).some(([key,record])=>record?.status==="pending"&&typeof record.account==="string"&&key===recordKey(state.batch.id,record.account)));
    window.addEventListener("focus",()=>{try{refreshNotice();}catch(error){showStatus(error.message,true);}});
    function lockControls() {
      dock.setBadge({running:state.running});
      const locked = state.running || state.importing;
      for (const element of root.querySelectorAll("input,textarea,select,button")) if (!element.matches("[data-stop],[data-collapse]")) element.disabled = locked;
      $("[data-start]").disabled = locked || !state.queue?.items.length;
      $("[data-stop]").classList.toggle("hidden", !state.running);
    }
    function refreshPreview() {
      const item = state.queue?.items.find(entry => entry.account === $("[data-preview-select]").value);
      $("[data-preview]").textContent = item?.message || "請先匯入 Excel。";
      $("[data-source]").textContent = item ? `來源檔案：${[...new Set(item.sources.map(source => source.file))].join("、")}；狀態：${({ ready: "尚未發送", failed: "失敗，可再嘗試", pending: "可能已送出，請人工核對", sent: "已送出" })[recordState(readRecords(), state.queue.batchId, item.account)] || "待核對"}` : "";
    }
    function render() {
      try { config = validateConfig(Object.fromEntries(settings.map(input => [input.dataset.config, input.value]))); }
      catch (error) { state.queue = null; $("[data-preview]").textContent = "通知文字尚未完成，請修正後核對預覽。"; lockControls(); showStatus(error.message, true); return; }
      const records = readRecords(), previous = $("[data-preview-select]").value;
      $("[data-file-list]").innerHTML = state.entries.map((entry, index) => `<div class="file"><button data-remove="${index}">移除</button><strong>${escapeHtml(entry.name)}</strong><div>${entry.sourceRows} 筆，${entry.uniqueCount} 位已確認買家</div></div>`).join("");
      state.queue = buildQueue(state.entries, config, state.batch.id);
      const counts = { sent: 0, pending: 0, ready: 0 };
      for (const item of state.queue.items) { const status = recordState(records, state.queue.batchId, item.account); if (status === "sent") counts.sent++; else if (status === "pending") counts.pending++; else counts.ready++; }
      $("[data-summary]").textContent = `${state.entries.length} 份 Excel，${state.queue.sourceRows} 筆帳號資料，去重後 ${state.queue.items.length} 位買家。\n待發送 ${counts.ready}，已送出 ${counts.sent}，可能已送出 ${counts.pending}。${state.queue.issues.length ? "\n" + state.queue.issues.join("\n") : "\n已建立通知預覽，請核對後啟動。"}`;
      $("[data-summary]").className = `status ${state.queue.issues.length ? "error" : "success"}`;
      $("[data-preview-select]").innerHTML = state.queue.items.map(item => `<option value="${escapeHtml(item.account)}">${escapeHtml(item.account)}</option>`).join("");
      if (state.queue.items.some(item => item.account === previous)) $("[data-preview-select]").value = previous;
      $("[data-pending]").innerHTML = '<option value="">選擇待核對帳號</option>' + state.queue.items.filter(item => recordState(records, state.queue.batchId, item.account) === "pending").map(item => `<option value="${escapeHtml(item.account)}">${escapeHtml(item.account)}</option>`).join("");
      refreshPreview(); lockControls();refreshNotice();
    }
    function setConfig(next) { config = validateConfig(next); for (const input of settings) input.value = config[input.dataset.config]; GM_setValue(STORE.config, config); $("[data-authorize]").checked = false; render(); }
    for (const input of settings) input.value = config[input.dataset.config];
    for (const input of settings) input.addEventListener("input", () => {
      $("[data-authorize]").checked = false;
      try { config = validateConfig(Object.fromEntries(settings.map(element => [element.dataset.config, element.value]))); GM_setValue(STORE.config, config); render(); showStatus(""); }
      catch (error) { state.queue = null; $("[data-preview]").textContent = "通知文字尚未完成，請修正後核對預覽。"; $("[data-start]").disabled = true; showStatus(error.message, true); }
    });
    $("[data-files]").addEventListener("change", async event => {
      const fileInput = event.currentTarget;
      state.importing = true; $("[data-authorize]").checked = false; lockControls();
      try {
        const files = [...fileInput.files], additions = [];
        // 整批先驗證，任一檔有錯就不新增這一批；也不保留舊的發送授權。
        for (const file of files) {
          if (!/\.xlsx$/iu.test(file.name) || file.name.startsWith("~$")) throw problem("FILE", "請選擇 .xlsx 明細發送表，勿選 Excel 暫存鎖定檔。");
          if (state.entries.some(entry => entry.name === file.name) || additions.some(entry => entry.name === file.name)) throw problem("FILE", `${file.name} 已加入；若改過 Excel，請先移除舊檔再匯入。`);
          additions.push({ name: file.name, ...await readWorkbook(await file.arrayBuffer(), file.name) });
        }
        state.entries.push(...additions); render(); showStatus(`已加入 ${additions.length} 份 Excel，尚未發送。`);
      } catch (error) { showStatus(error.message, true); }
      finally { fileInput.value = ""; state.importing = false; lockControls(); }
    });
    $("[data-file-list]").addEventListener("click", event => { if (event.target.matches("[data-remove]")) { state.entries.splice(Number(event.target.dataset.remove), 1); $("[data-authorize]").checked = false; render(); } });
    $("[data-preview-select]").addEventListener("change", refreshPreview);
    $("[data-dry]").addEventListener("change", () => { $("[data-authorize]").checked = false; $("[data-start]").textContent = $("[data-dry]").checked ? "開始演練" : "開始正式發送"; });
    $("[data-stop]").addEventListener("click", () => { state.stop = true; showStatus("正在停止；若已點送出，該筆會保留為待人工核對。"); });
    // 收合由共用工具列處理；保持面板的完整幾何尺寸。
    $("[data-export-config]").addEventListener("click", () => {
      try { const current = validateConfig(Object.fromEntries(settings.map(input => [input.dataset.config, input.value]))); download(JSON.stringify(current, null, 2), "結單通知範本.json", "application/json;charset=utf-8"); } catch (error) { showStatus(error.message, true); }
    });
    $("[data-import-config]").addEventListener("click", () => $("[data-config-file]").click());
    $("[data-config-file]").addEventListener("change", async event => {
      const fileInput = event.currentTarget;
      state.importing = true; lockControls();
      try { const file = fileInput.files[0]; if (file) { setConfig(JSON.parse((await file.text()).replace(/^\uFEFF/u, ""))); showStatus("已匯入通知範本，請重新核對文字與預覽。"); } } catch (error) { showStatus(error.message, true); }
      finally { fileInput.value = ""; state.importing = false; lockControls(); }
    });
    $("[data-export-list]").addEventListener("click", () => { try { if (!state.queue?.items.length) throw new Error("請先匯入 Excel。"); download(listCsv(state.queue, readRecords()), "結單通知_名單結果.csv", "text/csv;charset=utf-8"); } catch (error) { showStatus(error.message, true); } });
    $("[data-export-records]").addEventListener("click", () => download(JSON.stringify({ version: 2, activeBatch: state.batch, records: readRecords() }, null, 2), "結單通知_發送紀錄.json", "application/json;charset=utf-8"));
    $("[data-import-records]").addEventListener("click", () => $("[data-records-file]").click());
    $("[data-records-file]").addEventListener("change", async event => {
      const fileInput = event.currentTarget;
      state.importing = true; lockControls();
      try {
        const file = fileInput.files[0]; if (!file) return;
        const backup = JSON.parse((await file.text()).replace(/^\uFEFF/u, "")), merged = mergeBackup(readRecords(), backup, state.batch.id);
        GM_setValue(STORE.records, merged); $("[data-authorize]").checked = false; render(); showStatus("已合併發送紀錄；已送出與待核對紀錄優先保留。");
      } catch (error) { showStatus(error.message, true); }
      finally { fileInput.value = ""; state.importing = false; lockControls(); }
    });
    function resolvePending(sent) {
      try {
        const item = state.queue?.items.find(buyer => buyer.account === $("[data-pending]").value);
        if (!item || recordState(readRecords(), state.queue.batchId, item.account) !== "pending") throw new Error("請先選擇可能已送出的帳號。");
        if (!window.confirm(`${item.account}\n${sent ? "已到聊聊確認這筆通知已送出？將保留防重發。" : "已到聊聊確認這筆通知沒有送出？下次正式發送可能會再次通知這位買家。"}`)) return;
        writeRecord(item, sent ? "sent" : "failed", sent ? "人工確認已送出" : "人工確認未送出，允許重試"); $("[data-authorize]").checked = false; render();
      } catch (error) { showStatus(error.message, true); }
    }
    $("[data-mark-sent]").addEventListener("click", () => resolvePending(true)); $("[data-retry]").addEventListener("click", () => resolvePending(false));
    function assertCurrentBatch() {
      if (GM_getValue(STORE.batch, null)?.id !== state.batch.id) throw problem("BATCH_CHANGED", "另一分頁已開始新的通知，請重新整理後再匯入 Excel。");
    }
    async function beginNewNotice() {
      if (state.running || state.importing) { showStatus("請先停止或等目前操作完成。", true); return; }
      if (!window.confirm("開始新的通知會清除目前匯入名單，保留歷史發送紀錄。\n重新匯入後，同一帳號可以再次收到通知。是否開始？")) return;
      state.importing = true; $("[data-authorize]").checked = false; lockControls();
      try {
        if (!navigator.locks?.request) throw problem("LOCK", "瀏覽器不支援分頁發送鎖，請使用新版 Chrome／Edge。");
        await navigator.locks.request("shopee-settlement-notice:send", { ifAvailable: true }, lock => {
          if (!lock) throw problem("LOCK", "另一個聊聊分頁正在執行結單通知，請等待它完成。");
          state.batch = newBatch(); GM_setValue(STORE.batch, state.batch); state.entries = []; state.logs = []; $("[data-log]").textContent = "";
          render(); showStatus("已開始新的通知。請確認通知文字，再選擇要通知的 Excel。");
        });
      } catch (error) { showStatus(error.message, true); }
      finally { state.importing = false; lockControls(); }
    }
    $("[data-new-notice]").addEventListener("click", beginNewNotice);
    async function delay(milliseconds) {
      const deadline = Date.now() + milliseconds;
      while (Date.now() < deadline) { assertSafe(() => state.stop); assertCurrentBatch(); await new Promise(resolve => setTimeout(resolve, Math.min(250, deadline - Date.now()))); }
    }
    async function run(dryRun) {
      const queue = state.queue;
      assertRunAllowed(queue); assertCurrentBatch(); assertSafe(() => state.stop);
      const pending = runnableItems(queue, readRecords()), items = dryRun ? pending.slice(0, 3) : pending;
      if (!items.length) { showStatus("沒有尚未發送的帳號；可能已送出的帳號請先人工核對。"); return; }
      let success = 0, failures = 0, timeouts = 0;
      for (let index = 0; index < items.length; index++) {
        const item = items[index];
        assertSafe(() => state.stop); assertCurrentBatch(); assertRunAllowed(queue);
        // 每筆重新讀紀錄，避免另一個分頁更新後還使用過期快照。
        if (!["ready", "failed"].includes(recordState(readRecords(), queue.batchId, item.account))) continue;
        dock.setBadge({running:true,done:index+1,total:items.length});
        let attempted = false;
        showStatus(`${dryRun ? "演練" : "發送"} ${index + 1}/${items.length}：${item.account}`);
        try {
          await sendOne(item, { dryRun, stopRequested: () => state.stop, beforeClick: () => { assertRunAllowed(queue); assertCurrentBatch(); writeRecord(item, "pending", "已準備點送出，結果待核對"); attempted = true; } });
          if (!dryRun) writeRecord(item, "sent", "點送出後，已確認同一對話輸入框清空");
          success++; timeouts = 0; log(`${item.account}：${dryRun ? "演練核對通過，沒有送出" : "已送出"}`);
        } catch (error) {
          failures++; log(`${item.account}：${error.message}`);
          if (!dryRun) writeRecord(item, attempted ? "pending" : "failed", error.message);
          if (attempted || STOP_CODES.includes(error.code)) throw error;
          // 換下一位也一樣會失敗，整批停下來；沒發的那幾位之後還可以再發。
          timeouts = error.code === "SEARCH_UNFINISHED" ? timeouts + 1 : 0;
          const reason = chat.PAGE_ERRORS.includes(error.code) ? error.message : timeouts >= 3 ? `連續 ${timeouts} 位搜尋都沒完成，請看聊聊的搜尋正不正常。` : "";
          if (reason) throw problem(error.code, `頁面有問題，已停止：${reason} 後面的還沒處理，排除後重新核對、勾選再開始，已送出的不會重發。`);
        }
        render();
        if (index < items.length - 1) await delay(dryRun ? 500 : 15000 + Math.floor(Math.random() * 10001));
      }
      dock.setBadge({outcome:failures===0?"complete":"failed"});
      showStatus(`${dryRun ? "演練" : "本次通知"}完成：${success} 位${dryRun ? "核對通過（未送出）" : "已送出"}，${failures} 位失敗。請匯出名單查看結果。`);
    }
    $("[data-start]").addEventListener("click", async () => {
      if (state.running || state.importing) return;
      try {
        if (!$("[data-authorize]").checked) throw problem("AUTHORIZE", "請先核對預覽，勾選本次操作授權。");
        const dryRun = $("[data-dry]").checked;
        assertRunAllowed(state.queue); assertCurrentBatch();
        if (!navigator.locks?.request) throw problem("LOCK", "瀏覽器不支援分頁發送鎖，請使用新版 Chrome／Edge。");
        state.running = true;dock.setBadge({running:true,start:true,reset:true}); state.stop = false; $("[data-authorize]").checked = false; lockControls();
        await navigator.locks.request("shopee-settlement-notice:send", { ifAvailable: true }, async lock => { if (!lock) throw problem("LOCK", "另一個聊聊分頁正在執行結單通知，請等待它完成。"); await run(dryRun); });
      } catch (error) { showStatus(error.message, true); }
      finally { state.running = false; state.stop = false; render(); }
    });
    render();
    if (typeof GM_registerMenuCommand === "function") {
      GM_registerMenuCommand("開啟多場結單通知", () => { dock.open(); keepPanelInView(); savePanelPosition(); });
      GM_registerMenuCommand("重設結單通知面板位置", () => { placePanel(18, window.innerHeight - panel.getBoundingClientRect().height - 18); savePanelPosition(); });
      GM_registerMenuCommand("開始新的結單通知", beginNewNotice);
    }
    }catch(error){if(dock)dock.status(true);else{root.innerHTML='<section class="panel" style="position:fixed;left:18px;bottom:56px;width:450px;background:white;padding:14px;z-index:2147483646;visibility:hidden"><button data-collapse>收合</button><p></p></section>';const panel=root.querySelector('section');panel.querySelector('p').textContent='初始化失敗：'+(error?.message||String(error));dock=createEthanToolDock({id:'settlement',label:'結單',name:'多場結單通知',version:VERSION,order:40,colour:'#473968',panel,collapse:panel.querySelector('button'),lockRunning:true});dock.status(true);}}
  }
  const testApi = { VERSION, STORE, DEFAULT_CONFIG, readBuyerUid, rosterRows, rosterFingerprint, readBuyerRoster, validateConfig, renderMessage, validateBuyerAccount, extractConfirmed, readWorkbook, buildQueue, recordKey, recordState, runnableItems, assertRunAllowed, resolveBatch, mergeBackup, listCsv, sendOne };
  if (typeof module !== "undefined" && module.exports) module.exports = testApi;
  if (typeof window !== "undefined" && typeof document !== "undefined" && location.hostname === "seller.shopee.tw" && location.pathname.startsWith("/new-webchat/conversations")) init();
})();
