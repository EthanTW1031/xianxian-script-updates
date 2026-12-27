// ==UserScript==
// @name         Shopee 聊聊一鍵收集
// @namespace    local.shopee.chat-collect
// @version      0.3.1
// @description  真人點開對話後自動記下畫面已載入的對話和訂單（也可以按 F8），匯出成檔案。不自動點對話、不捲動、不發訊息、不連網。
// @match        https://seller.shopee.tw/new-webchat/conversations*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @noframes
// @run-at       document-idle
// ==/UserScript==
// 這支腳本只讀「已經載入的內容」：
// - 不自動點對話、不捲動、不發訊息，也沒有要求連網權限。
// - 唯一會代點的是右邊的「訂單」分頁：每打開一位最多點一次，沒有訂單的不點。
// - 自動收只收真人親手點開的對話；別的腳本（明細、預檢、回放）自己開的不收。
// - 電話、地址、信箱、長數字會遮掉；訂單編號只留後四碼。姓名沒辦法自動認，不保證遮得到。
// - 資料只放在這台電腦的 Tampermonkey，超過兩天自動清掉。

/* global GM_getValue, GM_setValue, GM_registerMenuCommand, module */
(function chatCollect() {
  'use strict';

  const VERSION = '0.3.1';
  const KEY = 'chat-collect:v1';
  const AUTO_KEY = 'chat-collect:auto';
  const HUMAN_MS = 3000; // 換人前這段時間內有真人點擊或按鍵，才算親手點開
  const KEEP_MS = 48 * 3600 * 1000;
  const MAX_PEOPLE = 300;
  const MAX_MESSAGES = 500;
  const PANEL_SETTLE_MS = 2500; // 換人之後，右邊訂單要一點時間才會換成這一位
  const SIDE_TABS = '商品訂單優惠券快捷訊息'; // 右邊那排分頁
  const SCRIPT_UI = '#xx-chat-collect, #ethan-tool-dock-v1, [data-chat-reply], [data-winlist-shopee]';
  const FILTERS = ['全部', '未付款', '待出貨', '運送中', '已完成', '不成立', '退貨/退款'];
  const LABELS = ['訂單金額', '退款', '不成立原因', '同意訂單不成立時間', '物流資訊', '運送時間', '完成時間', '出貨期限',
    '付款時間', '評價買家', '訂單備註', '買家備註', '買家留言', '退貨原因', '退款金額'];
  const CARDS = ['sticker', 'product', 'item', 'order', 'variation_card'];
  const BUTTONS = new Set(['編輯', '新增備註', '詳情', '發送訂單', '取消', '現在評價', '安排出貨', '不成立訂單']);

  // ── 遮個資 ──────────────────────────────────────────
  function maskText(value) {
    return String(value ?? '')
      .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[信箱]')
      .replace(/(?<![0-9A-Za-z])\d{6}(?=[0-9A-Z]{8}(?![0-9A-Za-z]))(?=\d*[A-Z])[0-9A-Z]{4}([0-9A-Z]{4})/g, '[訂單…$1]')
      .replace(/(?<!\d)(?:\+?886[-\s]?|0)9\d{2}[-\s]?\d{3}[-\s]?\d{3}(?!\d)/g, '[手機]')
      .replace(/(?<!\d)\(?0\d{1,2}\)?[-\s]\d{3,4}[-\s]?\d{4}(?!\d)/g, '[電話]')
      .replace(/[\u4e00-\u9fff]{2}[市縣][\u4e00-\u9fff]{1,4}[區鄉鎮市][^\s，。,]{0,40}?\d+[^\s，。,]{0,6}號[^\s，。,]{0,12}/g, '[地址]')
      .replace(/[\u4e00-\u9fff]{1,6}(?:路|街|大道)[^\s，。,]{0,16}?\d+[^\s，。,]{0,6}號[^\s，。,]{0,12}/g, '[地址]')
      .replace(/(?<![\d#])\d{10,19}(?!\d)/g, '[長數字]');
  }

  // ── 訊息 ────────────────────────────────────────────
  function two(n) { return String(n).padStart(2, '0'); }
  function stamp(seconds) {
    const d = new Date(seconds * 1000);
    return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
  }

  /** 同一秒的訊息用編號排先後（編號太長，不能直接當數字比）。 */
  function compareIds(a, b) { const x = String(a), y = String(b); return x.length - y.length || (x < y ? -1 : x > y ? 1 : 0); }

  /** 店家訊息的種類：auto 自動回覆、detail 得標明細、notice 固定通知、talk 真人打的。 */
  function shopKind(text) {
    const head = text.trim().slice(0, 120);
    if (/^🔺?\s*這是自動回覆訊息|^\[自動回覆\]/.test(head)) return 'auto';
    if (/(?:此為|這是您)[\s\S]{0,40}?明細|親愛的客人[\s\S]{0,60}?直播下單如下/.test(head)) return 'detail';
    if (/訂單核對正確|結單通知|尚未結單|貨到通知|到貨通知|有加單問題請先線上問|直播隔天傳送得標明細/.test(head)) return 'notice';
    return 'talk';
  }

  /** 卡片類訊息只挑看得懂的欄位，不整包存。 */
  function cardText(content) {
    const out = [];
    const walk = (node, depth) => {
      if (out.length >= 8 || depth > 4 || node === null || typeof node !== 'object') return;
      for (const [key, value] of Object.entries(node)) {
        if (typeof value === 'object') walk(value, depth + 1);
        else if (/^(name|title|text|item_name|product_name|order_sn|ordersn|order_status|price|total_price|quantity)$/i.test(key) && value !== '' && value !== 0) {
          out.push(String(value).slice(0, 120));
        }
        if (out.length >= 8) return;
      }
    };
    walk(content, 0);
    return out.join('｜');
  }

  function oneMessage(m, buyerId) {
    const content = m.content || {};
    const mine = String(m.from_id) !== String(buyerId);
    const row = { i: String(m.id), s: m.created_timestamp, t: stamp(m.created_timestamp), who: mine ? '店' : '客', x: '' };
    if (m.type === 'text') {
      const text = String(content.text ?? '');
      const kind = mine ? shopKind(text) : 'talk';
      if (kind !== 'talk') row.k = kind;
      row.x = kind === 'auto' ? '[自動回覆]' : maskText(text);
    } else {
      const names = { image: '圖片', sticker: '貼圖', video: '影片', product: '商品卡', item: '商品卡', variation_card: '回放商品卡', order: '訂單卡', voucher: '優惠券' };
      let card = ['image', 'sticker', 'video'].includes(m.type) ? '' : maskText(cardText(content));
      if (m.type === 'product' || m.type === 'item') card = card.split('｜')[0]; // 後面都是賣場固定文案
      row.k = m.type;
      row.x = `[${names[m.type] || m.type}]${card ? ' ' + card : ''}`;
    }
    const quoted = m.quoted_msg && m.quoted_msg.content && m.quoted_msg.content.text;
    if (quoted) row.q = maskText(String(quoted).slice(0, 120));
    return row;
  }

  /** 客人說完之後有沒有真人回。自動回覆、固定通知、貼圖都不算；之後有發明細的另外標，要核對明細有沒有客人說的。 */
  function replyState(messages) {
    let lastHuman = -1;
    messages.forEach((m, i) => { if (m.who === '店' && (!m.k || m.k === 'image' || m.k === 'video')) lastHuman = i; });
    const after = messages.slice(lastHuman + 1).filter((m) => m.who === '客');
    if (!messages.some((m) => m.who === '客')) return '已載入的內容沒有客人訊息';
    if (!after.length) return '客人說完後已有真人回';
    const talked = after.filter((m) => !CARDS.includes(m.k));
    if (!talked.length) return '客人只傳貼圖或卡片，還沒真人回';
    const at = messages.lastIndexOf(talked[talked.length - 1]);
    if (messages.slice(at + 1).some((m) => m.k === 'detail')) return '客人說完後有發明細，要核對內容';
    return '客人有說話，還沒真人回';
  }

  function detailTitles(messages) {
    const out = [];
    for (const m of messages) {
      if (m.k !== 'detail') continue;
      const hit = m.x.match(/(?:此為|這是您)\s*([\s\S]{0,40}?明細)/);
      if (!hit) continue;
      const title = hit[1].replace(/\s+/g, ' ').trim();
      if (!out.includes(title)) out.push(title);
    }
    return out;
  }

  /** 還要往上捲什麼才夠判斷；已經夠了或沒有更舊的就回空字串。 */
  function scrollHint(messages, moreOlder) {
    if (!moreOlder) return '';
    if (!messages.some((m) => m.k === 'detail')) return '往上捲到得標明細';
    const talked = messages.some((m) => (!m.k || m.k === 'notice') && m.x.includes('購物金'));
    const noted = messages.some((m) => m.who === '店' && /備註\s*購物金/.test(m.x));
    return talked && !noted ? '有提到購物金，往上捲到「備註購物金」那則' : '';
  }

  function readConversation(state) {
    const id = state?.conversationReducer?.currentConversationId;
    if (!id || id === '0') return { error: '還沒點開客人的對話。' };
    const talk = state.entityReducer?.conversations?.[id];
    const related = state.messageReducer?.messagesRelatedMap?.[id];
    if (!talk || typeof talk.to_name !== 'string' || !related || !Array.isArray(related.all)) return { error: '對話還在載入，等一下再按。' };
    const raw = related.all.map((mid) => state.entityReducer.messages?.[mid])
      .filter((m) => m && String(m.conversation_id ?? id) === String(id) && Number.isFinite(m.created_timestamp))
      .sort((a, b) => a.created_timestamp - b.created_timestamp || compareIds(a.id, b.id));
    if (!raw.length) return { error: '對話還在載入，等一下再按。' };
    const messages = raw.slice(-MAX_MESSAGES).map((m) => oneMessage(m, talk.to_id));
    return {
      id: String(id), uid: String(talk.to_id), account: talk.to_name, blocked: talk.is_blocked === true,
      moreOlder: related.hasMoreOlderMessage === true || raw.length > MAX_MESSAGES, messages,
    };
  }

  // ── 訂單（右邊的「訂單」分頁，讀畫面上的文字） ───────────
  const DATE_LINE = /^\d{4}年\d{1,2}月\d{1,2}日, \d{1,2}:\d{2}$/;
  const ORDER_LINE = /^\d{6}[0-9A-Z]{8}$/;

  function parseOrders(text) {
    const lines = String(text || '').split('\n').map((x) => x.trim()).filter(Boolean);
    const starts = [];
    lines.forEach((line, i) => { if (i >= 2 && ORDER_LINE.test(line) && DATE_LINE.test(lines[i - 1])) starts.push(i); });
    return starts.map((at, n) => {
      const stop = n + 1 < starts.length ? starts[n + 1] - 2 : Math.min(lines.length, at + 60);
      let body = lines.slice(at + 1, stop);
      const end = body.indexOf('發送訂單');
      if (end >= 0) body = body.slice(0, end);
      const order = { 狀態: lines[at - 2], 下單: lines[at - 1], 後四碼: lines[at].slice(-4), 商品: [] };
      let label = '', name = [], price = '';
      for (const line of body) {
        if (LABELS.includes(line)) { label = line; if (!(line in order)) order[line] = ''; continue; }
        if (BUTTONS.has(line)) continue;
        if (label) { order[label] = (order[label] ? order[label] + ' ' : '') + maskText(line); continue; }
        if (/^\[.+\]$/.test(line) && !order.付款) { order.付款 = line.slice(1, -1); continue; }
        if (/^\$[\d,]+$/.test(line)) { price = line; continue; }
        if (/^x\d+$/i.test(line)) {
          order.商品.push(`${maskText(name.join(' ')).slice(0, 90)} ${price} x${line.slice(1)}`.trim());
          name = []; price = ''; continue;
        }
        name.push(line);
      }
      for (const key of LABELS) if (order[key] === '') delete order[key];
      return order;
    });
  }

  function orderNumbers(text) {
    const lines = String(text || '').split('\n').map((x) => x.trim()).filter(Boolean);
    return lines.filter((line, i) => i >= 2 && ORDER_LINE.test(line) && DATE_LINE.test(lines[i - 1]));
  }

  /** 右邊的訂單是不是這位客人的：'ok' 對得上、'bad' 是別人的、'unknown' 網頁沒有給買家編號。 */
  function orderOwner(state, numbers, buyerId) {
    const entities = Object.values(state?.entityReducer?.orders || {}).filter((e) => e && typeof e === 'object');
    let ok = 0, bad = 0;
    for (const sn of numbers) {
      const entity = entities.find((e) => JSON.stringify(e).includes(`"${sn}"`));
      if (!entity) continue;
      const ids = [];
      const walk = (node, depth) => {
        for (const [key, value] of Object.entries(node)) {
          if (value && typeof value === 'object') { if (depth < 3) walk(value, depth + 1); }
          else if (/^(buyer_?(user_?)?id|buyer_?uid)$/i.test(key) && value) ids.push(String(value));
        }
      };
      walk(entity, 0);
      if (ids.includes(String(buyerId))) ok++; else if (ids.length) bad++;
    }
    return bad ? 'bad' : ok ? 'ok' : 'unknown';
  }

  /** 對話上方「(23筆訂單)」「(2筆訂單)」加起來。 */
  function orderTotal(text) {
    const hits = [...String(text || '').matchAll(/\(([\d,]+)筆訂單\)/g)].slice(0, 2).map((m) => Number(m[1].replace(/,/g, '')));
    return hits.length ? hits.reduce((a, b) => a + b, 0) : null;
  }

  // ── 同一位收第二次：補上新的，不弄丟已經有的 ─────────────
  const orderKey = (o) => `${o.下單}|${o.後四碼}`;

  function mergeMessages(before, now) {
    if (!before?.length || before.some((m) => !m.i)) return now;
    const seen = new Set(now.map((m) => m.i));
    return [...before.filter((m) => !seen.has(m.i)), ...now].sort((a, b) => a.s - b.s || compareIds(a.i, b.i)).slice(-MAX_MESSAGES);
  }

  function mergeOrders(before, now) {
    const all = new Map((before || []).map((o) => [orderKey(o), o]));
    for (const o of now) {
      const old = all.get(orderKey(o));
      // 捲動時訂單可能只畫出一半，同狀態就留欄位比較完整的那次。
      if (!old || old.狀態 !== o.狀態 || Object.keys(o).length >= Object.keys(old).length) all.set(orderKey(o), o);
    }
    return [...all.values()];
  }

  function mergePerson(old, fresh) {
    const messages = mergeMessages(old?.messages, fresh.messages);
    const keptOlder = messages[0]?.i !== fresh.messages[0]?.i;
    const person = { ...fresh, messages, moreOlder: keptOlder ? old.moreOlder : fresh.moreOlder };
    if (old) {
      person.orders = mergeOrders(old.orders, fresh.orders);
      if (fresh.ordersNote && !old.ordersNote && old.orders?.length) { person.ordersNote = ''; person.orderOwner = old.orderOwner; }
      if (person.orderTotal === null) person.orderTotal = old.orderTotal ?? null;
    }
    person.state = replyState(messages);
    person.details = detailTitles(messages);
    return person;
  }

  // ── 保存 ────────────────────────────────────────────
  function prune(people, now) {
    return Object.fromEntries(Object.entries(people || {}).filter(([, p]) => p && now - p.at < KEEP_MS));
  }

  function buildExport(people, now) {
    const list = Object.values(people).sort((a, b) => a.at - b.at).map(({ at, id, messages, ...rest }) => ({ 收集時間: stamp(at / 1000), ...rest, 最後訊息編號: messages.at(-1)?.i || '', 最後訊息秒數: messages.at(-1)?.s || 0, messages: messages.map(({ i, s, ...m }) => m) }));
    return { tool: 'Shopee 聊聊一鍵收集', version: VERSION, 匯出時間: stamp(now / 1000), 人數: list.length, people: list };
  }

  function summary(p) {
    const parts = [`對話 ${p.messages.length} 則${p.moreOlder ? '（上面還有舊的）' : ''}`];
    parts.push(p.details.length ? `明細：${p.details.slice(-2).join('、')}` : '沒看到得標明細');
    if (p.ordersNote) parts.push(p.ordersNote);
    else parts.push(`訂單 ${p.orders.length}${p.orderTotal === null ? '' : '／' + p.orderTotal} 筆`);
    return parts.join('｜');
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { maskText, shopKind, cardText, oneMessage, replyState, detailTitles, scrollHint, mergeMessages, mergeOrders, mergePerson, compareIds, readConversation, parseOrders, orderNumbers, orderOwner, orderTotal, prune, buildExport, summary, KEEP_MS, MAX_PEOPLE };
    return;
  }

  // ── 以下是畫面 ──────────────────────────────────────
  if (document.getElementById('xx-chat-collect')) return; // 同一頁裝了兩份時只跑一份
  let store = null;
  let openedId = '';
  let openedAt = 0;
  let busy = false;
  let auto = GM_getValue(AUTO_KEY, true) !== false;
  let lastHuman = 0;   // 最後一次真人點擊或按鍵
  let byHuman = false; // 目前這個對話是不是真人點開的
  let doneSign = '', waitSign = '', lastCheck = 0;
  let tabDone = ''; // 已經代點過「訂單」的對話，一位只點一次
  let people = prune(GM_getValue(KEY, {}), Date.now());

  function findStore() {
    if (store) return store;
    for (const node of document.querySelectorAll('input, textarea')) {
      const key = Object.keys(node).find((k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
      let fiber = key ? node[key] : null;
      for (let d = 0; fiber && d < 250; d++, fiber = fiber.return) {
        const p = fiber.memoizedProps;
        const s = p?.store || p?.value?.store;
        if (!s || typeof s.getState !== 'function') continue;
        const state = s.getState();
        if (state?.conversationReducer && state?.messageReducer && state?.entityReducer) { store = s; return s; }
      }
    }
    return null;
  }

  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const hasPuzzle = () => [...document.querySelectorAll('[class*="captcha" i], [id*="captcha" i], iframe[src*="captcha" i]')].some((n) => {
    const r = n.getBoundingClientRect(); return r.width > 40 && r.height > 40;
  });

  function readOrderPanel() {
    // 從文字節點找，不管外面包的是哪種標籤、旁邊有沒有小圖示。
    const found = new Map([...FILTERS, '訂單', '商品'].map((f) => [f, []]));
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = texts.nextNode(); node; node = texts.nextNode()) {
      const list = found.get(node.nodeValue.replace(/\s+/g, ''));
      if (list && node.parentElement && shown(node.parentElement)) list.push(node.parentElement);
    }
    const leaf = (text) => found.get(text);
    const seen = [...found].map(([f, list]) => `${f}${list.length}`).join(' '); // 抓不到時用來查原因，只有格子名稱和個數
    const last = leaf('退貨/退款')[leaf('退貨/退款').length - 1];
    if (!last) return { open: false, orders: [], numbers: [], seen, note: '沒看到訂單，請點右邊「訂單」' };
    let row = last;
    while (row.parentElement && !FILTERS.every((f) => row.innerText.includes(f))) row = row.parentElement;
    let panel = row;
    while (panel.parentElement && panel.parentElement !== document.body && panel.getBoundingClientRect().height < window.innerHeight * 0.5) panel = panel.parentElement;
    // 選中的那一格顏色和其他格不同；不是「全部」就提醒，免得漏掉訂單。
    const cells = FILTERS.map((f) => [f, leaf(f).filter((el) => row.contains(el)).pop()]).filter(([, el]) => el).map(([f, el]) => [f, getComputedStyle(el).color]);
    const odd = cells.filter(([, color]) => cells.filter(([, c]) => c === color).length === 1);
    const active = odd.length === 1 ? odd[0][0] : '';
    return { open: true, orders: parseOrders(panel.innerText), numbers: orderNumbers(panel.innerText), seen, filter: active, note: active && active !== '全部' ? `訂單只看「${active}」，請切到「全部」` : '' };
  }

  const headerTotal = () => orderTotal(document.body.innerText.split(/使用 Shift/)[0]);

  /** 右邊那排「商品／訂單／優惠券／快捷訊息」裡的「訂單」。四個字要一起出現才算，不會點到別的「訂單」。 */
  function ordersTab() {
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = texts.nextNode(); node; node = texts.nextNode()) {
      if (node.nodeValue.trim() !== '訂單' || !node.parentElement || !shown(node.parentElement)) continue;
      let box = node.parentElement;
      for (let i = 0; i < 6 && box; i++, box = box.parentElement) if (box.innerText.replace(/\s+/g, '') === SIDE_TABS) return node.parentElement;
    }
    return null;
  }

  /** 右邊還停在「商品」時，幫忙切到「訂單」。上方寫 0 筆就不用切。有點才回 true。 */
  function openOrders() {
    const wait = Date.now() - openedAt;
    if (tabDone === openedId || wait < 800 || hasPuzzle() || readConversation(findStore().getState()).error) return false;
    const total = headerTotal();
    if (total === 0 || (total === null && wait < 5000) || readOrderPanel().open) return false;
    const tab = ordersTab();
    if (!tab) return false;
    tabDone = openedId;
    tab.click();
    return true;
  }

  const host = document.createElement('div');
  host.id = 'xx-chat-collect';
  host.style.cssText = 'all:initial;position:fixed;top:6px;right:84px;z-index:2147483600';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    .bar{display:flex;gap:6px;align-items:center;justify-content:flex-end;font:13px/1.4 "Microsoft JhengHei",sans-serif}
    button{height:30px;padding:0 12px;border:1px solid #0f766e;border-radius:7px;background:#fff;color:#0f766e;font:bold 13px "Microsoft JhengHei",sans-serif;cursor:pointer;white-space:nowrap}
    button.main{background:#0f766e;color:#fff}
    button.main.done{background:#5b7f7a;border-color:#5b7f7a}
    button.auto[aria-pressed="true"]{background:#d9f0ea}
    button:disabled{opacity:.5;cursor:default}
    button:focus-visible{outline:2px solid #111;outline-offset:2px}
    .note{margin-top:5px;padding:5px 10px;border-radius:7px;font:12.5px/1.5 "Microsoft JhengHei",sans-serif;max-width:520px;margin-left:auto;width:fit-content;box-shadow:0 2px 8px #0002}
    .note:empty{display:none}
    .ok{background:#e6f6f1;color:#0b4f45}.warn{background:#fff3d6;color:#6b4500}.bad{background:#fde8e6;color:#8c1d13}
  </style>
  <div class="bar"><button class="main" type="button"></button><button class="auto" type="button"></button><button class="out" type="button"></button><button class="del" type="button">清除</button></div>
  <div class="note ok" role="status" aria-live="polite"></div>`;
  const $ = (s) => root.querySelector(s);
  const mainButton = $('.main'), autoButton = $('.auto'), outButton = $('.out'), delButton = $('.del'), note = $('.note');
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick']) host.addEventListener(type, (e) => e.stopPropagation());

  function say(text, kind = 'ok') { note.textContent = text; note.className = `note ${kind}`; }

  function render() {
    const count = Object.keys(people).length;
    const now = people[openedId];
    mainButton.textContent = busy ? '收集中…' : now ? (auto ? '✓ 已收' : '✓ 已收，再收一次 (F8)') : '收集這位 (F8)';
    autoButton.textContent = `自動收：${auto ? '開' : '關'}`;
    autoButton.setAttribute('aria-pressed', String(auto));
    mainButton.classList.toggle('done', !!now && !busy);
    mainButton.disabled = busy;
    outButton.textContent = `匯出 ${count} 位`;
    outButton.disabled = delButton.disabled = count === 0;
  }

  /** 目前畫面上這位客人的內容摘要；往上捲、點開訂單、有新訊息時會變，變了才重收。 */
  function signature(state) {
    const all = state.messageReducer?.messagesRelatedMap?.[openedId]?.all || [];
    const panel = readOrderPanel();
    return [openedId, all.length, all[0], all[all.length - 1], panel.note, headerTotal(), JSON.stringify(panel.orders)].join('~');
  }

  /** 看目前開著哪一位；開了自動收而且是真人點開的，內容穩定後就收。只會代點一次右邊的「訂單」。 */
  function watch() {
    const s = findStore();
    if (!s) return;
    const id = String(s.getState().conversationReducer.currentConversationId || '');
    if (id !== openedId) {
      openedId = id; openedAt = Date.now(); tabDone = ''; byHuman = openedAt - lastHuman < HUMAN_MS; doneSign = waitSign = '';
      if (!busy) say(''); render();
    }
    if (!auto || !byHuman || busy || !openedId || openedId === '0' || document.hidden || Date.now() - lastCheck < 900) return;
    lastCheck = Date.now();
    if (hasPuzzle()) { say('蝦皮正在要求驗證，自動收先停住。', 'bad'); return; }
    if (openOrders()) return;
    const sign = signature(s.getState());
    if (sign === doneSign) return;
    if (sign !== waitSign) { waitSign = sign; return; }
    if (Date.now() - openedAt < PANEL_SETTLE_MS) return;
    collect().then((saved) => { if (saved) doneSign = sign; });
  }

  async function collect() {
    if (busy) return false;
    busy = true; render();
    try {
      if (hasPuzzle()) { say('蝦皮正在要求驗證，請先處理完再收集。', 'bad'); return false; }
      const s = findStore();
      if (!s) { say('讀不到聊聊資料，請等頁面載入完再按。', 'bad'); return false; }
      watch();
      const target = openedId;
      const rest = PANEL_SETTLE_MS - (Date.now() - openedAt);
      if (rest > 0) await new Promise((r) => setTimeout(r, rest));
      watch();
      if (openedId !== target) { say(auto && byHuman ? '' : '剛才換了一位客人，請再按一次。', 'warn'); return false; }
      if (openOrders()) await new Promise((r) => setTimeout(r, 1800));
      if (String(s.getState().conversationReducer.currentConversationId || '') !== target) { say('剛才換了一位客人，請再按一次。', 'warn'); return false; }
      const talk = readConversation(s.getState());
      if (talk.error) { say(talk.error, 'bad'); return false; }
      if (!people[talk.id] && Object.keys(people).length >= MAX_PEOPLE) { say(`已經收了 ${MAX_PEOPLE} 位，請先匯出並清除。`, 'bad'); return false; }
      const panel = readOrderPanel();
      const keys = new Set(panel.orders.map(orderKey));
      const twin = Object.values(people).some((p) => p.id !== talk.id && (p.orders || []).some((o) => keys.has(orderKey(o))));
      const owner = orderOwner(s.getState(), panel.numbers, talk.uid);
      const total = headerTotal();
      if (twin || owner === 'bad') { panel.orders = []; panel.note = '訂單還是別位客人的，請稍等'; }
      else if (!panel.open && total === 0) panel.note = '';
      else if (!panel.orders.length && !panel.note && total) panel.note = '訂單還沒載入，請稍等';
      const fresh = {
        at: Date.now(), id: talk.id, account: talk.account, blocked: talk.blocked, state: '', details: [], moreOlder: talk.moreOlder, orderTotal: total, ordersNote: panel.note, orderSeen: panel.seen, orderOwner: panel.orders.length ? { ok: '已核對是這位', unknown: '沒辦法核對是不是這位' }[owner] : '', orders: panel.orders, messages: talk.messages,
      };
      people = prune(GM_getValue(KEY, {}), Date.now());
      const person = mergePerson(people[talk.id], fresh);
      people[talk.id] = person;
      byHuman = true; // 手動收過的，之後捲動也跟著更新
      GM_setValue(KEY, people);
      const hint = scrollHint(person.messages, person.moreOlder);
      const todo = hint || person.ordersNote;
      say(`${person.account}：${summary(person)}${hint ? '　→ ' + hint : ''}${todo ? (auto ? '（會自動更新）' : '，再按一次') : '　✓ 夠了，可以換下一位'}`, todo ? 'warn' : 'ok');
      return true;
    } catch (error) {
      say(`收集失敗：${String(error && error.message || error).slice(0, 80)}`, 'bad');
      return false;
    } finally { busy = false; render(); }
  }

  function exportFile() {
    people = prune(GM_getValue(KEY, {}), Date.now());
    const count = Object.keys(people).length;
    if (!count) { render(); return; }
    const now = Date.now(), t = stamp(now / 1000).replace(/[-:]/g, '').replace(' ', '_');
    const url = URL.createObjectURL(new Blob([JSON.stringify(buildExport(people, now), null, 1)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = `聊聊收集_${t}_${count}位.json`;
    root.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    say(`已匯出 ${count} 位到「下載」。確認檔案在了，再按「清除」。`);
    render();
  }

  let armed = 0;
  function clearAll() {
    if (Date.now() - armed > 4000) { armed = Date.now(); delButton.textContent = '確定清除？'; setTimeout(() => { delButton.textContent = '清除'; }, 4000); return; }
    armed = 0; delButton.textContent = '清除'; people = {}; GM_setValue(KEY, people); say('已清除這台電腦上收集的資料。'); render();
  }

  mainButton.addEventListener('click', collect);
  autoButton.addEventListener('click', () => {
    auto = !auto; GM_setValue(AUTO_KEY, auto); byHuman = auto; doneSign = waitSign = '';
    say(auto ? '自動收已打開：你點開客人，停約 3 秒就會記下。' : '自動收已關掉，要收請按 F8。'); render();
  });
  // 只認真人操作；別的腳本用程式點的 isTrusted 是 false。
  for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, (e) => { if (e.isTrusted && !e.target?.closest?.(SCRIPT_UI)) lastHuman = Date.now(); }, true);
  outButton.addEventListener('click', exportFile);
  delButton.addEventListener('click', clearAll);
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'F8' || e.repeat || e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return;
    e.preventDefault(); collect();
  }, true);
  GM_registerMenuCommand('顯示／隱藏收集按鈕', () => { host.style.display = host.style.display === 'none' ? '' : 'none'; });

  GM_setValue(KEY, people); // 開頁時順便清掉超過兩天的
  document.body.append(host);
  render();
  setInterval(watch, 500);
})();
