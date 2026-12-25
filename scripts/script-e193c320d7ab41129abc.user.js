// ==UserScript==
// @name         Shopee 驗證警報
// @namespace    local.shopee.verify-alarm
// @version      0.1.3
// @description  蝦皮跳出驗證或整頁擋住時，發出警報聲、跳出通知叫人來處理。只通知，不碰驗證。
// @match        https://seller.shopee.tw/*
// @match        https://shopee.tw/verify/*
// @grant        GM_notification
// @grant        GM_registerMenuCommand
// @noframes
// @run-at       document-idle
// ==/UserScript==
// 這支腳本只看畫面、只叫人：不拖拼圖、不關驗證視窗、不點蝦皮的任何東西、不傳資料出去。

/* global GM_notification, GM_registerMenuCommand, module */
(function verifyAlarm() {
  'use strict';

  const TEXT = {
    puzzle: {
      title: '蝦皮要驗證，請過來處理',
      body: '請真人拖動拼圖。通過後先用手動，不要馬上又開自動。',
    },
    blocked: {
      title: '蝦皮把整頁擋住了',
      body: '沒有拼圖可以拖。請先停掉自動腳本，晚一點再開。',
    },
  };

  /** 判斷現在是哪一種狀況：'puzzle'、'blocked' 或 ''（正常）。 */
  function classify(pathname, hasPuzzle) {
    if (hasPuzzle || /^\/verify\/captcha/i.test(pathname)) return 'puzzle';
    if (/^\/verify\/traffic/i.test(pathname)) return 'blocked';
    return '';
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { classify, TEXT };
    return;
  }

  const PUZZLE = '[class*="captcha" i], [id*="captcha" i], iframe[src*="captcha" i]';
  const SIREN_EVERY = 2600;
  const SIREN_LENGTH = 2.4;
  const NOTIFY_EVERY = 60000;
  const NOTIFY_EVERY_SILENT = 15000; // 聲音被擋時，靠通知的系統音叫人
  const TEST_LENGTH = 8000;
  const TEST_WAIT = 30000;
  const GONE_AFTER = 1500;

  let state = '';
  let muted = false;
  let testing = false;
  let goneSince = 0;
  let lastNotify = 0;
  let sirenTimer = 0;
  let playing = null;
  let audio = null;
  let banner = null;
  let hint = null;
  let testTimer = 0;
  let originalTitle = '';

  function visible(node) {
    if (node === document.body || node === document.documentElement) return false;
    const box = node.getBoundingClientRect();
    if (box.width < 40 || box.height < 40) return false;
    const style = getComputedStyle(node);
    return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) !== 0;
  }

  function hasPuzzle() {
    if ([...document.querySelectorAll(PUZZLE)].some(visible)) return true;
    return [...document.querySelectorAll('[role="dialog"], [class*="modal" i]')]
      .some((node) => visible(node) && /完成拼圖/.test(node.textContent));
  }

  // ── 聲音 ──
  function wakeAudio() {
    try {
      audio = audio || new AudioContext();
      audio.onstatechange = soundReady;
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch { audio = null; }
  }

  const canPlay = () => Boolean(audio) && audio.state === 'running';

  /** 瀏覽器准許出聲的那一刻：收掉提醒；警報中就馬上響。 */
  function soundReady() {
    paintHint();
    if (!canPlay() || !state) return;
    paint();
    if (!playing) siren();
  }

  function tone(at, pitch, length, volume) {
    const source = audio.createOscillator();
    const gain = audio.createGain();
    source.type = 'square';
    source.frequency.value = pitch;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(gain).connect(audio.destination);
    source.start(at);
    source.stop(at + length);
  }

  /** 警笛聲：音調由低升高再降回來。刻意比真的防空警報短而快，避免旁人誤會。 */
  function siren() {
    if (muted || !state) return;
    wakeAudio();
    if (!audio || audio.state !== 'running') return;
    quiet();
    const now = audio.currentTime;
    const source = audio.createOscillator();
    const soften = audio.createBiquadFilter();
    const gain = audio.createGain();
    source.type = 'sawtooth';
    source.frequency.setValueAtTime(420, now);
    source.frequency.linearRampToValueAtTime(980, now + SIREN_LENGTH / 2);
    source.frequency.linearRampToValueAtTime(420, now + SIREN_LENGTH);
    soften.type = 'lowpass';
    soften.frequency.value = 2400;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.35, now + 0.15);
    gain.gain.setValueAtTime(0.35, now + SIREN_LENGTH - 0.15);
    gain.gain.linearRampToValueAtTime(0.0001, now + SIREN_LENGTH);
    source.connect(soften).connect(gain).connect(audio.destination);
    source.start(now);
    source.stop(now + SIREN_LENGTH);
    source.onended = () => { if (playing === source) playing = null; };
    playing = source;
    if (testing && !testTimer) testTimer = setTimeout(endTest, TEST_LENGTH);
  }

  /** 馬上停掉正在響的警笛。 */
  function quiet() {
    if (playing) { try { playing.stop(); } catch { /* 已經播完 */ } }
    playing = null;
  }

  function chime() {
    if (!audio || audio.state !== 'running') return;
    tone(audio.currentTime, 660, 0.3, 0.1);
  }

  // ── 桌面通知 ──
  function notify() {
    lastNotify = Date.now();
    if (typeof GM_notification !== 'function') return;
    GM_notification({
      title: '⚠ ' + TEXT[state].title,
      text: TEXT[state].body,
      timeout: 0,
      silent: false,
      onclick: () => window.focus(),
    });
  }

  // ── 頁面上方的紅色橫幅（放最上面，不會蓋到中間的拼圖）──
  function build() {
    banner = document.createElement('div');
    banner.id = 'xx-verify-alarm';
    const shadow = banner.attachShadow({ mode: 'open' });
    shadow.innerHTML = `<style>
      :host{all:initial;position:fixed;top:0;left:0;right:0;z-index:2147483647;pointer-events:none}
      .bar{display:flex;align-items:center;justify-content:center;gap:16px;min-height:56px;padding:8px 16px;box-sizing:border-box;
        background:#b91c1c;color:#fff;font:700 18px/1.4 "Microsoft JhengHei",sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.35)}
      .bar.done{background:#166534}
      small{display:block;font-size:14px;font-weight:400}
      button{pointer-events:auto;height:34px;padding:0 14px;border:0;border-radius:6px;background:#fff;color:#7f1d1d;
        font:700 14px "Microsoft JhengHei",sans-serif;cursor:pointer;white-space:nowrap}
      button:focus-visible{outline:3px solid #fde047}
    </style><div class="bar" role="alert"><div><span class="title"></span><small class="body"></small></div><button type="button">關掉聲音</button></div>`;
    shadow.querySelector('button').addEventListener('click', () => { muted = true; quiet(); paint(); });
    document.documentElement.append(banner);
  }

  function paint() {
    if (!state) return;
    if (!banner || !banner.isConnected) build();
    const root = banner.shadowRoot;
    const soundBlocked = !muted && !canPlay();
    root.querySelector('.bar').classList.remove('done');
    root.querySelector('.title').textContent = '⚠ ' + (testing ? '【測試】' : '') + TEXT[state].title
      + (soundBlocked ? '　🔇 點一下頁面就有聲音' : '');
    root.querySelector('.body').textContent = TEXT[state].body;
    root.querySelector('button').hidden = muted;
    root.querySelector('button').style.display = muted ? 'none' : '';
  }

  /** 平常的小提醒：Chrome 要有人點過頁面才准出聲。 */
  function paintHint() {
    if (canPlay() || state) { if (hint) hint.remove(); hint = null; return; }
    if (hint) return;
    hint = document.createElement('div');
    hint.id = 'xx-verify-alarm-hint';
    hint.attachShadow({ mode: 'open' }).innerHTML = `<style>
      :host{all:initial;position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483647;pointer-events:none}
      div{padding:8px 16px;border-radius:999px;background:#7f1d1d;color:#fff;font:700 15px/1.4 "Microsoft JhengHei",sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.3);white-space:nowrap}
    </style><div>🔇 點一下頁面，驗證警報才有聲音</div>`;
    document.documentElement.append(hint);
  }

  function start(kind) {
    state = kind;
    muted = false;
    goneSince = 0;
    originalTitle = originalTitle || document.title;
    document.title = '⚠ 要處理！' + originalTitle;
    wakeAudio();
    paintHint();
    paint();
    siren();
    notify();
    clearInterval(sirenTimer);
    sirenTimer = setInterval(siren, SIREN_EVERY);
  }

  function finish() {
    state = '';
    testing = false;
    clearTimeout(testTimer);
    testTimer = 0;
    clearInterval(sirenTimer);
    quiet();
    document.title = originalTitle || document.title;
    originalTitle = '';
    chime();
    if (!banner) return;
    const root = banner.shadowRoot;
    root.querySelector('.bar').classList.add('done');
    root.querySelector('.title').textContent = '✓ 驗證畫面已經不見了';
    root.querySelector('.body').textContent = '先用手動，不要馬上又開自動。';
    root.querySelector('button').style.display = 'none';
    const old = banner;
    setTimeout(() => { if (!state) { old.remove(); if (banner === old) banner = null; } }, 8000);
  }

  function check() {
    if (testing) return;
    const kind = classify(location.pathname, hasPuzzle());
    if (kind) {
      goneSince = 0;
      if (kind !== state) start(kind);
      else if (!muted && Date.now() - lastNotify > (canPlay() ? NOTIFY_EVERY : NOTIFY_EVERY_SILENT)) notify();
    } else if (state) {
      goneSince = goneSince || Date.now();
      if (Date.now() - goneSince >= GONE_AFTER) finish();
    }
  }

  // 有人來點頁面：先讓聲音可以播；警報響著時代表人到了，就不再吵。
  document.addEventListener('pointerdown', (event) => {
    if (!event.isTrusted) return;
    const couldPlay = canPlay();
    wakeAudio();
    if (state && couldPlay && !muted) { muted = true; quiet(); paint(); }
  }, true);
  document.addEventListener('keydown', (event) => { if (event.isTrusted) wakeAudio(); }, true);

  let lastCheck = 0;
  new MutationObserver(() => {
    if (Date.now() - lastCheck < 300) return;
    lastCheck = Date.now();
    check();
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
  setInterval(check, 1000);
  wakeAudio();
  paintHint();
  check();

  function test() {
    if (state) return;
    testing = true;
    start('puzzle');
    // 有聲音才開始算 8 秒；一直沒人點頁面就自己結束。
    setTimeout(() => { if (testing && !testTimer) endTest(); }, TEST_WAIT);
  }

  function endTest() {
    if (testing) finish();
  }
  if (typeof GM_registerMenuCommand === 'function') GM_registerMenuCommand('試聽警報（8 秒）', test);
}());
