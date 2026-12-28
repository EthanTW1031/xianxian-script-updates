// ==UserScript==
// @name         Shopee 聊聊回覆發送
// @namespace    local.shopee.chat-reply-send
// @version      0.1.2
// @description  匯入人工審核過的回覆表，照名單一位一位發。有新訊息、已有人回、輸入框有字的跳過；跳驗證就停。
// @match        https://seller.shopee.tw/new-webchat/conversations*
// @require      https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @noframes
// @run-at       document-idle
// ==/UserScript==
// 搜尋、核對、點開對話用三支共用的 CHAT CORE；找送出按鈕照搬「Shopee 自動回覆明細」1.6.2，其他是新寫的。
// 只發「送出」填「是」的列；同一位客人、同一段文字 30 天內不會發第二次。

/* global GM_getValue, GM_setValue, GM_registerMenuCommand, ExcelJS, module */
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

(function chatReplySend() {
  'use strict';

  const VERSION = '0.1.2';
  const SENT_KEY = 'chat-reply-send:sent:v1';
  const KEEP_MS = 30 * 24 * 3600 * 1000;
  const MAX_ROWS = 100, MAX_LENGTH = 2000, TRIAL_COUNT = 3;
  const DELAY = { min: 15, max: 25 }; // 秒，和明細腳本一樣
  const SHEET = '回覆';
  const NEED = ['送出', '買家帳號', '回覆內容', '最後訊息編號', '最後訊息秒數'];
  const YES = new Set(['是', 'y', 'yes', '1', 'v', '✓', '✔', '○', 'ok']);
  const NO = new Set(['', '否', 'n', 'no', '0', 'x', '✗', '不要', '不發']);

  function normalizeText(value) { return String(value ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim(); }
  function cleanMessage(value) { return String(value ?? '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').trim(); }
  function compareIds(a, b) { const x = String(a), y = String(b); return x.length - y.length || (x < y ? -1 : x > y ? 1 : 0); }
  function hashString(value) {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) { hash ^= value.charCodeAt(i); hash = Math.imul(hash, 16777619); }
    return (hash >>> 0).toString(16).padStart(8, '0');
  }
  /** 同一位客人、同一段文字只發一次，換一份表也一樣。 */
  function sentKey(account, message) { return `${account}\u001F${hashString(message)}-${message.length}`; }
  function fail(code, message) { const error = new Error(message); error.code = code; return error; }

  /** 選填的「買家UID」：空白就不核對；填了就只能是正整數。 */
  function parseBuyerUid(raw) {
    const text = String(raw ?? '').trim().replace(/^="(.*)"$/, '$1');
    if (!text) return '';
    if (typeof raw === 'number' ? Number.isSafeInteger(raw) && raw > 0 : /^[1-9]\d*$/.test(text)) return text;
    return null;
  }

  function shopKind(text) {
    const head = String(text ?? '').trim().slice(0, 120);
    if (/^🔺?\s*這是自動回覆訊息|^\[自動回覆\]/.test(head)) return 'auto';
    if (/(?:此為|這是您)[\s\S]{0,40}?明細|親愛的客人[\s\S]{0,60}?直播下單如下/.test(head)) return 'detail';
    return 'talk';
  }

  /** 讀回覆表。任何一列有問題就整份不收，免得只發了一部分才發現。 */
  function parseTable(rows) {
    const head = rows.findIndex((r) => NEED.every((name) => r.some((c) => normalizeText(c) === name)));
    if (head < 0) throw fail('FORMAT', `找不到欄位：${NEED.join('、')}。請用 Claude 給的回覆表。`);
    const col = Object.fromEntries(rows[head].map((c, i) => [normalizeText(c), i]));
    const get = (r, name) => (col[name] === undefined ? '' : r[col[name]]);
    const items = [], errors = [], seen = new Map();
    let held = 0;
    rows.slice(head + 1).forEach((r, n) => {
      const line = head + n + 2;
      if (!r.some((c) => normalizeText(c))) return;
      const mark = normalizeText(get(r, '送出')).toLowerCase();
      const account = get(r, '買家帳號'), message = cleanMessage(get(r, '回覆內容'));
      if (NO.has(mark)) { held++; return; }
      if (!YES.has(mark)) { errors.push(`第 ${line} 列：「送出」只能填「是」或「否」。`); return; }
      if (typeof account !== 'string' || !account || account !== account.trim() || /\s/.test(account)) { errors.push(`第 ${line} 列：帳號空白或被 Excel 改過格式。`); return; }
      if (seen.has(account)) { errors.push(`第 ${line} 列：帳號和第 ${seen.get(account)} 列重複，一位只能一則。`); return; }
      seen.set(account, line);
      const buyerUid = parseBuyerUid(get(r, '買家UID'));
      if (buyerUid === null) { errors.push(`第 ${line} 列：「買家UID」格式不對，請填正整數或留空白。`); return; }
      if (!message) { errors.push(`第 ${line} 列：填了「是」但沒有回覆內容。`); return; }
      if (message.length > MAX_LENGTH) { errors.push(`第 ${line} 列：回覆超過 ${MAX_LENGTH} 字。`); return; }
      if (/寬限|待查|\{[^}]*\}|【[^】]*(?:填|待)[^】]*】/.test(message)) { errors.push(`第 ${line} 列：內容有「寬限」「待查」或還沒填完的地方，請改好。`); return; }
      const lastId = get(r, '最後訊息編號'), lastSeconds = Number(get(r, '最後訊息秒數'));
      if (typeof lastId !== 'string' || !/^\d{10,25}$/.test(lastId) || !Number.isSafeInteger(lastSeconds) || lastSeconds <= 0) { errors.push(`第 ${line} 列：最後訊息編號不見了或被 Excel 改過，沒辦法確認有沒有新訊息。`); return; }
      items.push({ account, buyerUid, message, lastId, lastSeconds, kind: normalizeText(get(r, '分類')), key: sentKey(account, message) });
    });
    if (items.length > MAX_ROWS) errors.push(`一次最多 ${MAX_ROWS} 位，這份有 ${items.length} 位。`);
    return { items, held, errors };
  }

  /** 對話打開後，用網頁自己載入的資料確認能不能發。wait＝還在載入；skip＝不發的原因；兩個都空＝可以發。 */
  function checkConversation(state, item) {
    const id = state?.conversationReducer?.currentConversationId;
    const talk = state?.entityReducer?.conversations?.[id], related = state?.messageReducer?.messagesRelatedMap?.[id];
    if (!talk || talk.to_name !== item.account || !related || !Array.isArray(related.all) || !related.all.length) return { wait: true };
    if (item.buyerUid && String(talk.to_id) !== item.buyerUid) return { skip: '對話的買家 UID 和回覆表不同' };
    if (talk.is_blocked) return { skip: '這位客人已被封鎖' };
    const messages = related.all.map((mid) => state.entityReducer.messages?.[mid]).filter((m) => m && Number.isFinite(m.created_timestamp));
    if (messages.length !== related.all.length) return { wait: true };
    if (talk.latest_message_id && !related.all.includes(talk.latest_message_id)) return { wait: true };
    if (!related.all.includes(item.lastId)) return { skip: '對話裡找不到收集時的最後一則，可能多了很多新訊息' };
    const newer = messages.filter((m) => m.created_timestamp > item.lastSeconds || (m.created_timestamp === item.lastSeconds && compareIds(m.id, item.lastId) > 0));
    if (newer.some((m) => String(m.from_id) === String(talk.to_id))) return { skip: '收集之後客人又傳了新訊息' };
    const shop = newer.filter((m) => !(m.type === 'text' && shopKind(m.content?.text) === 'auto'));
    if (shop.some((m) => m.type === 'text' && shopKind(m.content?.text) === 'detail')) return { skip: '收集之後又發了明細' };
    if (shop.length) return { skip: '收集之後已經有人回過' };
    return { id: String(id) };
  }

  /** 送出後，對話裡有沒有出現這一則。 */
  function messageAppeared(state, id, item) {
    const all = state?.messageReducer?.messagesRelatedMap?.[id]?.all || [];
    const talk = state?.entityReducer?.conversations?.[id];
    return all.some((mid) => {
      const m = state.entityReducer.messages?.[mid];
      return m && m.type === 'text' && String(m.from_id) !== String(talk?.to_id) && mid !== item.lastId
        && m.created_timestamp >= item.lastSeconds && cleanMessage(m.content?.text) === item.message;
    });
  }

  function pruneSent(sent, now) { return Object.fromEntries(Object.entries(sent || {}).filter(([, r]) => r && now - r.at < KEEP_MS)); }
  function csv(rows) { return '\ufeff' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`).join(',')).join('\r\n'); }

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

  // ── 照搬明細腳本 1.6.2 ───────────────────────────────
  const CHAT_SELECTORS = Object.freeze({
    composers: [
      'textarea[placeholder="輸入文字"]',
      'textarea[placeholder*="輸入"]',
      '[contenteditable="true"][role="textbox"]',
    ],
  });

  function visible(element) {
    if (!element?.isConnected) return false;
    const style = getComputedStyle(element);
    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      Number(style.opacity) === 0
    ) {
      return false;
    }
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function firstVisible(selectors) {
    for (const selector of selectors) {
      const element = [...document.querySelectorAll(selector)].find(visible);
      if (element) return element;
    }
    return null;
  }

  function detectSecurityChallenge() {
    const selectors = [
      'iframe[src*="captcha" i]',
      'iframe[src*="challenge" i]',
      'iframe[title*="captcha" i]',
      '[class*="captcha" i]',
      '[id*="captcha" i]',
    ];
    if (selectors.some((selector) =>
      [...document.querySelectorAll(selector)].some(visible),
    )) {
      return true;
    }
    const pattern = /拼圖驗證|完成拼圖|安全驗證|請驗證|captcha|security challenge/iu;
    return [...document.querySelectorAll('[role="dialog"], [class*="modal" i]')]
      .filter(visible)
      .some((element) => pattern.test(normalizeText(element.textContent)));
  }

  async function waitFor(predicate, timeoutMs, stopRequested) {
    const startedAt = Date.now();
    while (Date.now() - startedAt < timeoutMs) {
      if (stopRequested?.()) throw new Error("使用者已緊急停止。");
      if (detectSecurityChallenge()) {
        throw fail(
          "SECURITY_CHALLENGE",
          "偵測到拼圖／安全驗證，已立即停止；不會嘗試繞過。",
        );
      }
      const value = predicate();
      if (value) return value;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    return null;
  }

  function setNativeValue(element, value) {
    const prototype =
      element instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
    if (setter) setter.call(element, value);
    else element.value = value;
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function composerIsEmpty(composer) {
    return composer instanceof HTMLTextAreaElement
      ? composer.value === ""
      : normalizeText(composer.textContent) === "";
  }

  function clickableElement(element) {
    return (
      element.closest(
        'button,[role="button"],[tabindex]:not([tabindex="-1"])',
      ) || element
    );
  }

  function findSendButton(composer) {
    const composerRect = composer.getBoundingClientRect();
    const rawCandidates = [
      ...document.querySelectorAll(
        [
          'button:not([disabled])',
          '[role="button"]:not([aria-disabled="true"])',
          '[aria-label*="send" i]',
          '[aria-label*="送出"]',
          '[aria-label*="發送"]',
          '[title*="send" i]',
          '[title*="送出"]',
          '[title*="發送"]',
          '[class*="send" i]',
          '[data-testid*="send" i]',
          "svg.chat-icon",
          "svg",
        ].join(","),
      ),
    ];
    const candidates = rawCandidates
      .map(clickableElement)
      .filter((element, index, items) => items.indexOf(element) === index)
      .filter(
        (element) =>
          visible(element) &&
          !element.closest(chat.PANELS) &&
          element.getAttribute("aria-disabled") !== "true" &&
          !element.hasAttribute("disabled"),
      )
      .map((element) => {
        const rect = element.getBoundingClientRect();
        if (
          rect.width < 12 ||
          rect.height < 12 ||
          rect.width > 120 ||
          rect.height > 120 ||
          rect.right < composerRect.right - 150 ||
          rect.left > composerRect.right + 50 ||
          rect.bottom < composerRect.top - 25 ||
          rect.top > composerRect.bottom + 45
        ) {
          return null;
        }
        const metadata = normalizeText(
          [
            element.getAttribute("aria-label"),
            element.getAttribute("title"),
            element.getAttribute("data-testid"),
            element.id,
            element.getAttribute("class"),
          ].join(" "),
        );
        const text = normalizeText(element.textContent);
        const distance =
          Math.abs(rect.right - composerRect.right) +
          Math.abs(rect.bottom - composerRect.bottom);
        let score = 300 - distance;
        if (/send|submit|送出|發送/iu.test(metadata)) score += 500;
        if (/send|submit|送出|發送/iu.test(text)) score += 300;
        if (element.tagName === "BUTTON") score += 60;
        if (element.getAttribute("role") === "button") score += 40;
        if (text && !/send|submit|送出|發送/iu.test(text)) score -= 120;
        return { element, score };
      })
      .filter(Boolean)
      .sort((left, right) => right.score - left.score);
    return candidates[0]?.element || null;
  }

  function activateElement(element, horizontalRatio = 0.5) {
    element.scrollIntoView({ block: "nearest", inline: "nearest" });
    const rect = element.getBoundingClientRect();
    const clientX =
      rect.left +
      rect.width * Math.min(0.9, Math.max(0.1, horizontalRatio));
    const clientY = rect.top + rect.height / 2;
    const topElement = document.elementFromPoint(clientX, clientY);
    const target =
      topElement &&
      (element.contains(topElement) || topElement.contains(element))
        ? topElement
        : element;
    // 重要修正（v1.1.4）：不要傳 view。
    // Tampermonkey 沙箱裡的 window 是包裝物件，無法被轉成 UIEventInit.view 要求的
    // 真正 Window，會讓 PointerEvent/MouseEvent 建構子在第一步就拋
    // "Failed to construct 'PointerEvent': ... Failed to convert value to 'Window'"，
    // 導致整個點擊完全沒發生（搜尋得到卻點不進買家）。一般點擊不需要 view。
    // MouseEvent 與 PointerEvent 各自用不含 view 的 init，欄位分開避免互相污染。
    const mouseInit = {
      bubbles: true,
      cancelable: true,
      composed: true,
      clientX,
      clientY,
      button: 0,
      buttons: 1,
      detail: 1,
    };
    const pointerInit = {
      ...mouseInit,
      pointerId: 1,
      pointerType: "mouse",
      isPrimary: true,
      width: 1,
      height: 1,
      pressure: 0.5,
    };
    if (typeof target.focus === "function") target.focus();
    const PointerCtor =
      typeof PointerEvent === "function" ? PointerEvent : MouseEvent;
    target.dispatchEvent(new PointerCtor("pointerover", pointerInit));
    target.dispatchEvent(new MouseEvent("mouseover", mouseInit));
    target.dispatchEvent(new PointerCtor("pointerdown", pointerInit));
    target.dispatchEvent(new MouseEvent("mousedown", mouseInit));
    target.dispatchEvent(new PointerCtor("pointerup", { ...pointerInit, buttons: 0 }));
    target.dispatchEvent(new MouseEvent("mouseup", { ...mouseInit, buttons: 0 }));
    target.dispatchEvent(new MouseEvent("click", { ...mouseInit, buttons: 0 }));
  }

  // ── 照搬到這裡 ──────────────────────────────────────

  const chat = createChatCore({
    fail,
    guard(stop) {
      if (stop?.()) throw fail('STOPPED', '已按停止');
      if (detectSecurityChallenge()) throw fail('SECURITY_CHALLENGE', '蝦皮跳出驗證');
    },
  });

  const composerText = (el) => (el instanceof HTMLTextAreaElement ? el.value : el.innerText);
  function fillComposer(el, text) {
    el.focus();
    if (el instanceof HTMLTextAreaElement) { setNativeValue(el, text); return; }
    el.textContent = text;
    el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: text ? 'insertText' : 'deleteContentBackward', data: text || null }));
  }

  const FINISH_FIRST = '後面的還沒處理，排除後重新打勾再按一次發送就會接著發。';
  /** 換下一位也一樣會失敗的問題，要整批停下來；回傳 null 就繼續下一位。timeouts＝連續幾位搜尋沒完成。 */
  function stopReason(error, timeouts) {
    if (error.code === 'SECURITY_CHALLENGE') return '蝦皮跳出驗證，已停止。請真人處理完，確認聊聊正常再繼續。';
    if (error.code === 'STOPPED' || /緊急停止/.test(error.message)) return '已停止。';
    if (error.code === 'STORE' || chat.PAGE_ERRORS.includes(error.code)) return `頁面有問題，已停止：${error.message}\n${FINISH_FIRST}`;
    if (timeouts >= 3) return `連續 ${timeouts} 位搜尋都沒完成，已停止。請看聊聊的搜尋正不正常。\n${FINISH_FIRST}`;
    return null;
  }

  async function sendOne(item, stop, beforeClick, limits = {}) {
    let opened = null;
    try {
      opened = await chat.openBuyer({ account: item.account, uid: item.buyerUid, messageId: item.lastId, stop, limits });
    } catch (error) {
      if (error.code === 'CHAT_BLOCKED') throw fail('SKIP', '這位客人已被封鎖');
      throw error;
    }
    if (!opened) throw fail('STORE', '讀不到聊聊資料，請重新整理頁面');
    const s = opened.store;
    let checked = null;
    await waitFor(() => { checked = checkConversation(s.getState(), item); return !checked.wait; }, 10000, stop);
    if (!checked || checked.wait) throw fail('LOADING', '對話 10 秒內沒有載入完');
    if (checked.skip) throw fail('SKIP', checked.skip);
    const composer = await waitFor(() => firstVisible(CHAT_SELECTORS.composers), 8000, stop);
    if (!composer) throw fail('COMPOSER', '找不到訊息輸入框');
    if (normalizeText(composerText(composer))) throw fail('SKIP', '輸入框裡已經有打到一半的字');
    if (!opened.isCurrent()) throw fail('SWITCHED', '填字前對話被切走');
    fillComposer(composer, item.message);
    let clicked = false;
    try {
      const button = await waitFor(() => findSendButton(composer), 5000, stop);
      if (!button) throw fail('SEND_BUTTON', '找不到送出按鈕');
      await new Promise((r) => setTimeout(r, 500));
      // 按下去之前全部再看一次：還是這位、沒有新訊息、文字一字不差、沒跳驗證、沒按停止。
      const again = checkConversation(s.getState(), item);
      if (stop()) throw fail('STOPPED', '已按停止');
      if (detectSecurityChallenge()) throw fail('SECURITY_CHALLENGE', '蝦皮跳出驗證');
      if (again.skip) throw fail('SKIP', again.skip);
      if (again.wait || again.id !== checked.id || !opened.isCurrent()) throw fail('SWITCHED', '送出前對話被切走');
      if (cleanMessage(composerText(composer)) !== item.message) throw fail('TEXT', '輸入框的文字和回覆表不一樣');
      beforeClick();
      clicked = true;
      activateElement(button);
    } finally {
      if (!clicked && document.contains(composer) && cleanMessage(composerText(composer)) === item.message) fillComposer(composer, '');
    }
    const seen = await waitFor(() => messageAppeared(s.getState(), checked.id, item), limits.confirm ?? 12000, () => false);
    if (!seen) throw fail('UNCONFIRMED', '按了送出，但對話裡沒看到這則，請人工確認');
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { VERSION, parseTable, checkConversation, messageAppeared, sentKey, pruneSent, csv, shopKind, compareIds, KEEP_MS, sendOne, findStore: chat.findStore, stopReason };
    return;
  }
  if (document.querySelector('[data-chat-reply]')) return; // 同一頁裝了兩份時只跑一份

  // ── 面板 ────────────────────────────────────────────
  const host = document.createElement('div');
  host.dataset.chatReply = '1';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    *{box-sizing:border-box}
    .panel{position:fixed;right:16px;bottom:56px;width:460px;max-width:calc(100vw - 32px);max-height:calc(100vh - 80px);display:flex;flex-direction:column;gap:10px;padding:14px;background:#fff;color:#1c2b29;border:1px solid #b9cfca;border-radius:10px;box-shadow:0 8px 28px #0003;font:14px/1.55 "Microsoft JhengHei",sans-serif;z-index:2147483600}
    header{display:flex;justify-content:space-between;align-items:center;font-weight:bold}
    button,.pick{min-height:34px;padding:0 12px;border:1px solid #7a4b00;border-radius:7px;background:#fff;color:#7a4b00;font:bold 13px "Microsoft JhengHei",sans-serif;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center}
    button.go{background:#7a4b00;color:#fff} button.stop{background:#b3261e;border-color:#b3261e;color:#fff}
    button:disabled{opacity:.45;cursor:default} button:focus-visible,.pick:focus-within{outline:2px solid #111;outline-offset:2px}
    input[type=file]{position:absolute;opacity:0;width:1px;height:1px}
    .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
    .list{overflow:auto;min-height:0;border:1px solid #dde7e4;border-radius:7px}
    .list:empty{display:none}
    .one{padding:9px 11px;border-bottom:1px solid #edf2f0}.one:last-child{border:0}
    .top{display:flex;justify-content:space-between;gap:10px}.name{font-weight:bold;overflow-wrap:anywhere}
    .text{white-space:pre-wrap;overflow-wrap:anywhere;margin-top:3px;color:#33423f}
    .tag{flex:none;font-size:12.5px;color:#5b6b68}.tag.sent{color:#0b6b4f}.tag.skip{color:#8a5a00}.tag.bad{color:#b3261e}.tag.now{color:#1a4fa0}
    .say{padding:7px 10px;border-radius:7px;background:#f1f5f4;white-space:pre-wrap}.say.bad{background:#fde8e6;color:#8c1d13}.say.warn{background:#fff3d6;color:#6b4500}.say.ok{background:#e6f6f1;color:#0b4f45}
    label.agree{display:flex;gap:8px;align-items:flex-start}
  </style>
  <section class="panel" role="region" aria-label="聊聊回覆發送">
    <header><span>聊聊回覆發送 ${VERSION}</span><button type="button" class="fold">收合</button></header>
    <div class="row"><label class="pick">匯入回覆表<input type="file" accept=".xlsx"></label><button type="button" class="result">匯出結果</button></div>
    <div class="say" role="status" aria-live="polite">先匯入你審核過的回覆表（.xlsx）。</div>
    <div class="list"></div>
    <label class="agree"><input type="checkbox"><span></span></label>
    <div class="row"><button type="button" class="go trial"></button><button type="button" class="go all"></button><button type="button" class="stop">停止</button></div>
  </section>`;
  const $ = (q) => root.querySelector(q);
  const panel = $('.panel'), sayBox = $('.say'), list = $('.list'), agree = $('.agree input'), agreeText = $('.agree span');
  const trialButton = $('.trial'), allButton = $('.all'), stopButton = $('.stop'), fileInput = $('input[type=file]'), resultButton = $('.result');
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'keydown', 'keyup']) host.addEventListener(type, (e) => e.stopPropagation());

  let items = [], held = 0, running = false, stopping = false, current = -1, fileName = '';
  let sent = pruneSent(GM_getValue(SENT_KEY, {}), Date.now());
  const say = (text, kind = '') => { sayBox.textContent = text; sayBox.className = `say ${kind}`; };
  const pending = () => items.filter((it) => !sent[it.key] && !it.note);

  function tagOf(item, index) {
    if (index === current) return ['處理中', 'now'];
    const record = sent[item.key];
    if (record?.status === 'sent') return [`已發送 ${new Date(record.at).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })}`, 'sent'];
    if (record) return ['不確定有沒有送出，請人工看', 'bad'];
    if (item.note) return [item.note, item.skipped ? 'skip' : 'bad'];
    return ['待發送', ''];
  }

  function render() {
    list.replaceChildren(...items.map((item, i) => {
      const [text, kind] = tagOf(item, i);
      const one = document.createElement('div'); one.className = 'one';
      const top = document.createElement('div'); top.className = 'top';
      const name = document.createElement('span'); name.className = 'name'; name.textContent = `${i + 1}. ${item.account}`;
      const tag = document.createElement('span'); tag.className = `tag ${kind}`; tag.textContent = text;
      const body = document.createElement('div'); body.className = 'text'; body.textContent = item.message;
      top.append(name, tag); one.append(top, body); return one;
    }));
    const left = pending().length, ready = !running && agree.checked && left > 0;
    agreeText.textContent = left ? `上面 ${left} 則我都看過了，同意發送` : '沒有要發送的';
    agree.disabled = running || !left;
    trialButton.textContent = `先發 ${Math.min(TRIAL_COUNT, left) || TRIAL_COUNT} 位`;
    allButton.textContent = `全部發送（${left} 位）`;
    trialButton.disabled = allButton.disabled = !ready;
    stopButton.hidden = !running; stopButton.style.display = running ? '' : 'none';
    fileInput.disabled = running; resultButton.disabled = running || !items.length;
  }

  async function readFile(file) {
    if (running || !file) return;
    try {
      if (typeof ExcelJS === 'undefined') throw fail('LIB', 'Excel 讀取元件沒有載入，請重新整理頁面。');
      const book = new ExcelJS.Workbook();
      await book.xlsx.load(await file.arrayBuffer());
      const sheet = book.getWorksheet(SHEET);
      if (!sheet) throw fail('FORMAT', `找不到「${SHEET}」工作表。請用 Claude 給的回覆表。`);
      const rows = [];
      sheet.eachRow({ includeEmpty: true }, (row) => {
        const cells = [];
        for (let c = 1; c <= sheet.columnCount; c++) {
          const v = row.getCell(c).value;
          cells.push(v && typeof v === 'object' ? (v.richText ? v.richText.map((x) => x.text).join('') : v.text ?? v.result ?? v) : v ?? '');
        }
        rows.push(cells);
      });
      const parsed = parseTable(rows);
      if (parsed.errors.length) throw fail('ROWS', `這份先不收，請改好再匯入：\n${parsed.errors.slice(0, 8).join('\n')}${parsed.errors.length > 8 ? `\n…還有 ${parsed.errors.length - 8} 個` : ''}`);
      items = parsed.items; held = parsed.held; fileName = file.name; agree.checked = false; current = -1;
      sent = pruneSent(GM_getValue(SENT_KEY, {}), Date.now());
      const already = items.filter((it) => sent[it.key]).length;
      say(items.length ? `要發送 ${items.length} 位${already ? `，其中 ${already} 位已經發過或不確定有沒有送出，不會重發` : ''}；沒填「是」的 ${held} 位不會發。\n請把下面每一則看過再打勾。` : `沒有任何一列在「送出」填「是」（共 ${held} 列）。`, items.length ? 'ok' : 'warn');
    } catch (error) {
      items = []; agree.checked = false;
      say(error.code ? error.message : `讀不了這個檔案：${String(error.message || error).slice(0, 100)}`, 'bad');
    }
    render();
  }

  const pause = async (ms, label) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (stopping) throw fail('STOPPED', '已按停止');
      if (detectSecurityChallenge()) throw fail('SECURITY_CHALLENGE', '蝦皮跳出驗證');
      say(`${label}，約 ${Math.ceil((end - Date.now()) / 1000)} 秒後處理下一位。`);
      await new Promise((r) => setTimeout(r, Math.min(500, Math.max(1, end - Date.now()))));
    }
  };

  async function run(limit) {
    if (running || !agree.checked) return;
    const queue = pending().slice(0, limit);
    if (!queue.length) return;
    running = true; stopping = false; dock?.setBadge({ running: true, start: true, reset: true, done: 0, total: queue.length });
    let ok = 0, skipped = 0, unsure = 0, timeouts = 0, stopText = '';
    const mark = (item, status) => { sent = { ...pruneSent(GM_getValue(SENT_KEY, {}), Date.now()), [item.key]: { account: item.account, status, at: Date.now() } }; GM_setValue(SENT_KEY, sent); };
    try {
      for (let n = 0; n < queue.length; n++) {
        const item = queue[n];
        if (stopping) throw fail('STOPPED', '已按停止');
        // 另一個分頁可能剛發過，先重讀紀錄。
        sent = pruneSent(GM_getValue(SENT_KEY, {}), Date.now());
        if (sent[item.key]) continue;
        current = items.indexOf(item); render(); say(`處理 ${n + 1}／${queue.length}：${item.account}`);
        dock?.setBadge({ running: true, done: n + 1, total: queue.length });
        try {
          await sendOne(item, () => stopping, () => mark(item, 'uncertain'));
          mark(item, 'sent'); ok++; timeouts = 0;
        } catch (error) {
          timeouts = error.code === 'SEARCH_UNFINISHED' ? timeouts + 1 : 0;
          stopText = stopReason(error, timeouts) || '';
          if (sent[item.key]) unsure++;
          else if (!stopText) { item.note = `${error.code === 'SKIP' ? '跳過' : '沒發'}：${error.message || error}`; item.skipped = error.code === 'SKIP'; skipped++; }
        }
        if (stopText) break;
        current = -1; render();
        if (n < queue.length - 1) await pause((DELAY.min + Math.random() * (DELAY.max - DELAY.min)) * 1000, `已處理 ${n + 1}／${queue.length}`);
      }
    } catch (error) {
      stopText = stopReason(error, 0) || `程式出錯，已停止：${error.message || error}`;
    } finally {
      running = false; current = -1; agree.checked = false;
      dock?.setBadge({ running: false, outcome: stopText ? 'stopped' : unsure || skipped ? 'failed' : 'complete' });
      say(`${stopText ? stopText + '\n' : ''}這次：發送 ${ok} 位、沒發 ${skipped} 位${unsure ? `、不確定 ${unsure} 位（請人工看）` : ''}；還剩 ${pending().length} 位。`, stopText || unsure ? 'warn' : skipped ? 'warn' : 'ok');
      render();
    }
  }

  function exportResult() {
    const rows = [['買家帳號', '結果', '分類', '回覆內容'], ...items.map((item, i) => [item.account, tagOf(item, i)[0], item.kind, item.message])];
    const url = URL.createObjectURL(new Blob([csv(rows)], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url; a.download = `${fileName.replace(/\.xlsx$/i, '') || '聊聊回覆表'}_發送結果.csv`;
    root.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  fileInput.addEventListener('change', () => { const f = fileInput.files[0]; fileInput.value = ''; readFile(f); });
  agree.addEventListener('change', render);
  trialButton.addEventListener('click', () => run(TRIAL_COUNT));
  allButton.addEventListener('click', () => run(Infinity));
  stopButton.addEventListener('click', () => { stopping = true; say('正在停止…已經按下送出的那一則不會收回。', 'warn'); });
  resultButton.addEventListener('click', exportResult);
  window.addEventListener('beforeunload', (e) => { if (running) e.preventDefault(); });

  document.body.append(host);
  const dock = createEthanToolDock({ id: 'chat-reply', label: '回覆', name: '聊聊回覆發送', version: VERSION, order: 35, colour: '#7a4b00', panel, collapse: $('.fold'), lockRunning: true });
  GM_registerMenuCommand('開啟聊聊回覆發送', () => dock?.open());
  render();
})();
