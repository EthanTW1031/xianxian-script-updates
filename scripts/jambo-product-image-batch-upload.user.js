// ==UserScript==
// @name         Jambo 商品圖片批次上傳
// @namespace    https://jambolive.tv/
// @version      1.0.7
// @description  依商品名稱中的代碼配對本機圖片，逐件安全上傳並儲存商品圖片
// @match        https://jambolive.tv/console/commodity/*
// @grant        unsafeWindow
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';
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
  let dock=null;

  const PANEL_ID = 'jambo-product-image-uploader';
  const PREVIEW_ID = 'jambo-product-image-preview';
  const PANEL_POSITION_STORAGE_KEY = 'jambo-image-upload-panel-position-v1';
  const CODE_PATTERN = /(?:^|[^A-Z0-9])([A-Z]\d{2,3})(?=$|[^A-Z0-9])/i;
  const EXACT_FILE_CODE_PATTERN = /^([A-Z]\d{2,3})([\u3400-\u9fff]+)?$/i;
  // 1.0.7（Ethan 2026-12-20）：現貨改用「日期-代碼」命名，例如「【現貨】🌈1104-P37 品名」配 1104-P37.jpg。
  // 日期和代碼整組都要一樣才配；只有【現貨】商品用這個規則，直播商品照舊只看字母代碼。
  const SPOT_PREFIX_PATTERN = /^【現貨】[^0-9A-Z\u3400-\u9fff]*/iu;
  const DATED_CODE_PATTERN = /^(\d{4})[\s\-－–—_]*(預|[A-Z])\s*(\d{2,3})(?!\d)/iu;
  const SUPPORTED_IMAGE_PATTERN = /\.(?:jpe?g|png)$/i;
  const DEFAULT_IMAGE_PATTERN = /(?:default_photo|ic-upload-photo)\.(?:jpg|jpeg|png|svg)/i;
  const PREVIEW_IMAGE_SELECTOR =
    '.product-main-info-cover-preview img, img.jb-upload-preview';
  const PAGE_FAILURE_PATTERN =
    /失敗|未授權|唯獨|唯讀|請輸入|請指定|請修正|請選擇|錯誤|太長|不可|需同時|需大於|未加入/;
  const LOAD_MORE_LABEL = '載入更多';
  const MAXIMUM_LOADS = 100;
  const EDIT_OPEN_TIMEOUT = 30000;
  const PHOTO_UPLOAD_TIMEOUT = 120000;
  const PRODUCT_SAVE_TIMEOUT = 90000;

  if (document.getElementById(PANEL_ID)) return;
  if(document.documentElement.hasAttribute('data-ethan-boot-image'))return;
  document.documentElement.setAttribute('data-ethan-boot-image','1');

  const state = {
    imageFiles: [],
    imageMap: new Map(),
    imageGroups: new Map(),
    duplicateImageCodes: new Set(),
    completedProductKeys: new Set(),
    scanEntries: [],
    orphanImageCodes: [],
    isBusy: false,
    stopRequested: false,
    alertMessages: [],
    restoreAlert: null,
  };

  const cleanText = (value) =>
    String(value ?? '')
      .replace(/[\t\r\n]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const delay = (milliseconds) =>
    new Promise((resolve) => window.setTimeout(resolve, milliseconds));

  function makePanelDraggable(panel, handle, storageKey) {
    const viewportPadding = 8;
    let dragState = null;

    const clampPosition = () => {
      if (!panel.style.left || panel.style.left === 'auto') return;

      const rect = panel.getBoundingClientRect();
      const maximumLeft = Math.max(
        viewportPadding,
        window.innerWidth - rect.width - viewportPadding
      );
      const maximumTop = Math.max(
        viewportPadding,
        window.innerHeight - rect.height - viewportPadding
      );
      const left = Math.min(
        maximumLeft,
        Math.max(viewportPadding, Number.parseFloat(panel.style.left) || rect.left)
      );
      const top = Math.min(
        maximumTop,
        Math.max(viewportPadding, Number.parseFloat(panel.style.top) || rect.top)
      );

      panel.style.left = `${left}px`;
      panel.style.top = `${top}px`;
    };

    const savePosition = () => {
      const rect = panel.getBoundingClientRect();
      try {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({ left: rect.left, top: rect.top })
        );
      } catch (error) {
        console.warn('[Jambo 圖片上傳] 無法記住面板位置', error);
      }
    };

    const finishDrag = (event) => {
      if (!dragState || event.pointerId !== dragState.pointerId) return;
      dragState = null;
      handle.classList.remove('jpi-dragging');
      try {
        handle.releasePointerCapture(event.pointerId);
      } catch {
        // 指標可能已經被瀏覽器釋放。
      }
      clampPosition();
      savePosition();
    };

    handle.addEventListener('pointerdown', (event) => {
      if (
        event.button !== 0 ||
        event.target.closest('button, input, select, textarea, a, label')
      ) {
        return;
      }

      const rect = panel.getBoundingClientRect();
      panel.style.left = `${rect.left}px`;
      panel.style.top = `${rect.top}px`;
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
      dragState = {
        pointerId: event.pointerId,
        offsetX: event.clientX - rect.left,
        offsetY: event.clientY - rect.top,
      };
      handle.setPointerCapture(event.pointerId);
      handle.classList.add('jpi-dragging');
      event.preventDefault();
    });

    handle.addEventListener('pointermove', (event) => {
      if (!dragState || event.pointerId !== dragState.pointerId) return;

      const maximumLeft = Math.max(
        viewportPadding,
        window.innerWidth - panel.offsetWidth - viewportPadding
      );
      const maximumTop = Math.max(
        viewportPadding,
        window.innerHeight - panel.offsetHeight - viewportPadding
      );
      const left = Math.min(
        maximumLeft,
        Math.max(viewportPadding, event.clientX - dragState.offsetX)
      );
      const top = Math.min(
        maximumTop,
        Math.max(viewportPadding, event.clientY - dragState.offsetY)
      );

      panel.style.left = `${left}px`;
      panel.style.top = `${top}px`;
    });

    handle.addEventListener('pointerup', finishDrag);
    handle.addEventListener('pointercancel', finishDrag);

    try {
      const savedPosition = JSON.parse(
        window.localStorage.getItem(storageKey) || 'null'
      );
      if (
        savedPosition &&
        Number.isFinite(savedPosition.left) &&
        Number.isFinite(savedPosition.top)
      ) {
        panel.style.left = `${savedPosition.left}px`;
        panel.style.top = `${savedPosition.top}px`;
        panel.style.right = 'auto';
        panel.style.bottom = 'auto';
      }
    } catch (error) {
      console.warn('[Jambo 圖片上傳] 無法讀取面板位置', error);
    }

    window.addEventListener('resize', clampPosition);
    window.requestAnimationFrame(clampPosition);
    return clampPosition;
  }

  function extractDatedCode(value) {
    const match = value.match(DATED_CODE_PATTERN);
    return match ? `${match[1]}-${match[2].toUpperCase()}${match[3]}` : '';
  }

  function isDatedCode(code) {
    return /^\d{4}-/.test(code);
  }

  function extractProductCode(value) {
    const name = cleanText(value);
    if (SPOT_PREFIX_PATTERN.test(name)) {
      const body = name.replace(SPOT_PREFIX_PATTERN, '');
      const datedCode = extractDatedCode(body);
      if (datedCode) return datedCode;
      // 日期開頭但看不出代碼時不猜，免得配到別天同代碼的圖片。
      if (/^\d{4}/.test(body)) return '';
    }
    const match = name.match(CODE_PATTERN);
    return match ? match[1].toUpperCase() : '';
  }

  function parseFileCode(fileName) {
    const baseName = String(fileName ?? '').replace(/\.[^.]+$/, '').trim();
    // 日期檔名後面可以接品名（1008-F01 萊卡棉上衣.jpeg），品名不拿來比對。
    const datedCode = extractDatedCode(baseName.replace(SPOT_PREFIX_PATTERN, ''));
    if (datedCode) return { key: datedCode, baseCode: datedCode, variant: '' };

    const match = baseName.match(EXACT_FILE_CODE_PATTERN);
    if (!match) return null;

    const baseCode = match[1].toUpperCase();
    const variant = match[2] || '';
    return {
      key: `${baseCode}${variant}`,
      baseCode,
      variant,
    };
  }

  function getPageWindow() {
    return typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
  }

  // 2026-10 起 Jambo 商品頁改成新版表格（#commodity-table），舊版 p.name 讀法保留。
  function getModernTable() {
    const table = document.getElementById('commodity-table');
    return table?.querySelector('tbody [data-jb-cell="title"]') ? table : null;
  }

  function getModernRows() {
    const table = getModernTable();
    return table ? Array.from(table.querySelectorAll(':scope > tbody > tr')) : [];
  }

  function getModernNameElement(row) {
    // 商品描述（例如「+1出3」）也是 .u-block，要排除 .jb-caption。
    return row.querySelector(
      ':scope > [data-jb-cell="title"] .jb-media-cell__body > .u-block:not(.jb-caption)'
    );
  }

  function getModernProductName(nameElement) {
    // 「1 個樣式」是名稱裡的子元素，不屬於商品名稱。
    return cleanText(
      Array.from(nameElement.childNodes)
        .filter((node) => node.nodeType === 3)
        .map((node) => node.textContent)
        .join('')
    );
  }

  function normalizeImageUrl(value) {
    if (!value) return '';
    try {
      // 網站會在圖片網址後面加 _t= 防快取，比對時要拿掉。
      const url = new URL(value, window.location.href);
      url.searchParams.delete('_t');
      return url.href;
    } catch {
      return String(value);
    }
  }

  function waitUntil(predicate, timeout, errorMessage, interval = 150) {
    const startedAt = Date.now();

    return new Promise((resolve, reject) => {
      const check = async () => {
        try {
          const result = await predicate();
          if (result) {
            resolve(result);
            return;
          }
        } catch (error) {
          reject(error);
          return;
        }

        if (Date.now() - startedAt >= timeout) {
          reject(new Error(errorMessage));
          return;
        }

        window.setTimeout(check, interval);
      };

      check();
    });
  }

  function setStatus(message, isError = false) {
    const status = document.querySelector(`#${PANEL_ID} .jpi-status`);
    if (!status) return;
    dock?.status(isError);
    status.textContent = message;
    status.classList.toggle('jpi-error', isError);
  }

  function setProgress(completed, total) {
    const bar = document.querySelector(`#${PANEL_ID} .jpi-progress-value`);
    if (!bar) return;
    dock?.setBadge({running:state.isBusy,done:completed,total});
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    bar.style.width = `${Math.min(100, Math.max(0, percentage))}%`;
  }

  function setBusy(isBusy) {
    state.isBusy = isBusy;dock?.setBadge({running:isBusy,start:isBusy});
    const panel = document.getElementById(PANEL_ID);
    if (!panel) return;

    panel.querySelectorAll('[data-busy-lock]').forEach((control) => {
      control.disabled = isBusy;
    });

    const stopButton = panel.querySelector('.jpi-stop');
    if (stopButton) stopButton.disabled = !isBusy;
  }

  function getProductProgress() {
    const loaded = getModernTable()
      ? getModernRows().filter(getModernNameElement).length
      : document.querySelectorAll('p.name').length;
    const progressElement = Array.from(
      document.querySelectorAll('div, span, p')
    ).find((element) =>
      /^總數\s*\d+\s*\/\s*\d+$/.test(cleanText(element.textContent))
    );
    const match = cleanText(progressElement?.textContent).match(
      /^總數\s*(\d+)\s*\/\s*(\d+)$/
    );

    return {
      loaded,
      reportedLoaded: match ? Number(match[1]) : null,
      total: match ? Number(match[2]) : null,
    };
  }

  function findLoadMoreButton() {
    return (
      Array.from(document.querySelectorAll('button')).find(
        (button) =>
          !button.closest(`#${PANEL_ID}`) &&
          cleanText(button.textContent).startsWith(LOAD_MORE_LABEL)
      ) ?? null
    );
  }

  function isAllProductsLoaded() {
    if (getModernTable()) {
      const progress = getProductProgress();
      const marker = document.querySelector('#commodity-app .jb-table-scroll__foot');
      return (
        cleanText(marker?.textContent).includes('載入完成') &&
        !findLoadMoreButton() &&
        progress.total !== null &&
        progress.loaded === progress.total &&
        progress.reportedLoaded === progress.total
      );
    }
    return Array.from(document.querySelectorAll('.loading-indicator')).some(
      (indicator) => cleanText(indicator.textContent).includes('載入完成')
    );
  }

  async function waitForLoadState(timeout = 30000) {
    const startedAt = Date.now();

    while (Date.now() - startedAt < timeout) {
      const progress = getProductProgress();
      const loadMoreButton = findLoadMoreButton();

      setStatus(
        `等待商品資料：${progress.loaded}${
          progress.total === null ? '' : `/${progress.total}`
        }`
      );

      if (loadMoreButton && !loadMoreButton.disabled) {
        return { type: 'more', progress };
      }

      if (isAllProductsLoaded()) {
        await delay(500);
        const confirmedButton = findLoadMoreButton();
        const confirmedProgress = getProductProgress();

        if (confirmedButton && !confirmedButton.disabled) continue;
        if (
          isAllProductsLoaded() &&
          confirmedProgress.loaded === progress.loaded
        ) {
          return { type: 'complete', progress: confirmedProgress };
        }
      }

      await delay(250);
    }

    throw new Error('等待 Jambo 商品資料完成逾時');
  }

  async function waitForBatchLoad(previousCount, timeout = 30000) {
    const startedAt = Date.now();
    let didIncrease = false;
    let lastCount = previousCount;
    let stableSince = Date.now();

    while (Date.now() - startedAt < timeout) {
      const progress = getProductProgress();
      if (progress.loaded !== lastCount) {
        lastCount = progress.loaded;
        stableSince = Date.now();
      }
      if (progress.loaded > previousCount) didIncrease = true;

      setStatus(
        `載入商品中：${progress.loaded}${
          progress.total === null ? '' : `/${progress.total}`
        }`
      );

      const loadMoreButton = findLoadMoreButton();
      if (
        didIncrease &&
        Date.now() - stableSince >= 750 &&
        ((loadMoreButton && !loadMoreButton.disabled) || isAllProductsLoaded())
      ) {
        return;
      }

      await delay(250);
    }

    throw new Error('等待下一批商品載入逾時');
  }

  async function loadAllProducts() {
    let loadCount = 0;

    for (let attempt = 0; attempt < MAXIMUM_LOADS; attempt += 1) {
      const loadState = await waitForLoadState();
      if (loadState.type === 'complete') break;

      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: 'auto',
      });
      await delay(300);

      const loadMoreButton = findLoadMoreButton();
      if (!loadMoreButton || loadMoreButton.disabled) continue;

      loadMoreButton.scrollIntoView({ block: 'center', behavior: 'auto' });
      loadMoreButton.click();
      loadCount += 1;
      await waitForBatchLoad(loadState.progress.loaded);
    }

    const progress = getProductProgress();
    if (!isAllProductsLoaded()) {
      throw new Error('商品載入尚未完成');
    }
    if (progress.total !== null && progress.loaded < progress.total) {
      throw new Error(`商品尚未全部載入（${progress.loaded}/${progress.total}）`);
    }

    return { ...progress, loadCount };
  }

  function isInventoryExpanded(icon) {
    const transform = window.getComputedStyle(icon).transform;
    if (!transform || transform === 'none') return false;

    try {
      const matrix = new DOMMatrixReadOnly(transform);
      return matrix.a < 0 && matrix.d < 0;
    } catch {
      return transform.startsWith('matrix(-1');
    }
  }

  function getCollapsedInventoryControls() {
    return Array.from(document.querySelectorAll('p.name'))
      .map((nameElement) => {
        const icon = nameElement.parentElement?.querySelector(
          'svg[data-testid="ExpandCircleDownIcon"]'
        );

        if (!icon || isInventoryExpanded(icon)) return null;
        return icon.parentElement;
      })
      .filter(Boolean);
  }

  async function waitForCollapsedCountToDrop(previousCount, timeout = 3500) {
    const startedAt = Date.now();

    while (Date.now() - startedAt < timeout) {
      await delay(75);
      if (getCollapsedInventoryControls().length < previousCount) return true;
    }

    return false;
  }

  async function expandAllProducts() {
    const initialCount = getCollapsedInventoryControls().length;
    let expandedCount = 0;
    let failedAttempts = 0;

    while (true) {
      const controls = getCollapsedInventoryControls();
      if (controls.length === 0) break;

      const control = controls[0];
      if (!control?.isConnected) {
        await delay(100);
        continue;
      }

      control.scrollIntoView({ block: 'center', behavior: 'auto' });
      await delay(75);
      control.click();

      const didExpand = await waitForCollapsedCountToDrop(controls.length);
      if (didExpand) {
        expandedCount += 1;
        failedAttempts = 0;
        setStatus(`展開商品中：${expandedCount}/${initialCount}`);
        continue;
      }

      failedAttempts += 1;
      if (failedAttempts >= 3) break;
      await delay(500);
    }

    const remaining = getCollapsedInventoryControls().length;
    if (remaining > 0) {
      throw new Error(`仍有 ${remaining} 個商品無法展開，已停止圖片上傳`);
    }

    return {
      expandedCount,
      expandableCount: initialCount,
    };
  }

  async function prepareAllProducts() {
    const loadResult = await loadAllProducts();
    const expandResult = await expandAllProducts();
    const confirmedProgress = getProductProgress();
    const remainingCollapsed = getCollapsedInventoryControls().length;

    if (!isAllProductsLoaded()) {
      throw new Error('無法確認所有商品已載入，已停止圖片上傳');
    }
    if (
      confirmedProgress.total !== null &&
      confirmedProgress.loaded < confirmedProgress.total
    ) {
      throw new Error(
        `商品尚未全部載入（${confirmedProgress.loaded}/${confirmedProgress.total}）`
      );
    }
    if (remainingCollapsed > 0) {
      throw new Error(`仍有 ${remainingCollapsed} 個商品尚未展開`);
    }

    return { loadResult, expandResult };
  }

  function buildProduct({ row, editButton, name, productId, styleText, image }) {
    const code = extractProductCode(name);
    if (!editButton || !code) return null;

    const productKey = productId ? `id:${productId}` : `name:${name}`;
    const imageUrl = image?.currentSrc || image?.src || '';

    return {
      code,
      name,
      productId,
      productKey,
      styleText,
      row,
      editButton,
      imageUrl,
      hasExistingPhoto:
        Boolean(imageUrl) && !DEFAULT_IMAGE_PATTERN.test(imageUrl),
    };
  }

  function getModernProductRows() {
    return getModernRows()
      .map((row) => {
        const nameElement = getModernNameElement(row);
        if (!nameElement) return null;

        const idText = cleanText(
          row.querySelector(':scope > [data-jb-cell="head"]')?.textContent
        );
        // 新版頁面款式直接列在「總庫存/樣式」欄，不用展開。
        const styleText = Array.from(
          row.querySelectorAll('[data-label="總庫存/樣式"] .jb-rowlines .u-truncate')
        )
          .map((cell) => cleanText(cell.getAttribute('title') || cell.textContent))
          .filter(Boolean)
          .join(' ');

        return buildProduct({
          row,
          editButton: row.querySelector(
            ':scope > [data-jb-cell="actions"] button[title="編輯"]'
          ),
          name: getModernProductName(nameElement),
          productId: /^\d{6,}$/.test(idText) ? idText : '',
          styleText,
          image: row.querySelector(':scope > [data-jb-cell="title"] img'),
        });
      })
      .filter(Boolean);
  }

  function getProductRows() {
    if (getModernTable()) return getModernProductRows();

    return Array.from(document.querySelectorAll('tr'))
      .map((row) => {
        const nameElement = row.querySelector('p.name');
        if (!nameElement) return null;

        const productId = Array.from(row.querySelectorAll('p'))
          .map((element) => cleanText(element.textContent))
          .find((text) => /^\d{6,}$/.test(text)) || '';
        const styleText = Array.from(row.querySelectorAll('table tr'))
          .map((inventoryRow) =>
            Array.from(inventoryRow.children).find(
              (element) => element.tagName === 'TD'
            )
          )
          .filter(Boolean)
          .map((cell) => cleanText(cell.textContent))
          .join(' ');

        return buildProduct({
          row,
          editButton: row.querySelector('button.icon-edit, button[title="編輯"]'),
          name: cleanText(nameElement.textContent),
          productId,
          styleText,
          image: row.querySelector('img.photo'),
        });
      })
      .filter(Boolean);
  }

  function rebuildImageMap(files) {
    state.imageFiles = [];
    state.imageMap = new Map();
    state.imageGroups = new Map();
    state.duplicateImageCodes = new Set();

    for (const originalFile of files) {
      if (!SUPPORTED_IMAGE_PATTERN.test(originalFile.name)) continue;

      const parsedCode = parseFileCode(originalFile.name);
      if (!parsedCode) continue;

      let file = originalFile;
      if (!file.type) {
        const mimeType = /\.png$/i.test(file.name)
          ? 'image/png'
          : 'image/jpeg';
        file = new File([file], file.name, {
          type: mimeType,
          lastModified: file.lastModified,
        });
      }

      state.imageFiles.push(file);
      if (state.imageMap.has(parsedCode.key)) {
        state.duplicateImageCodes.add(parsedCode.key);
      } else {
        state.imageMap.set(parsedCode.key, file);
        const group = state.imageGroups.get(parsedCode.baseCode) || [];
        group.push({ ...parsedCode, file });
        state.imageGroups.set(parsedCode.baseCode, group);
      }
    }
  }

  function findImageMatch(product, sameCodeProductCount) {
    const candidates = state.imageGroups.get(product.code) || [];
    if (!candidates.length) {
      return { imageFile: null, imageKey: '', reason: 'missing' };
    }

    // 同一組日期代碼就是同一款；有幾件商品用到，交給 scanLoadedProducts 判斷。
    if (isDatedCode(product.code)) {
      return { imageFile: candidates[0].file, imageKey: candidates[0].key, reason: '' };
    }

    const variantCandidates = candidates.filter(({ variant }) => variant);
    const upperName = product.name.toUpperCase();
    const titleMatches = variantCandidates.filter(({ key }) =>
      upperName.includes(key.toUpperCase())
    );
    if (titleMatches.length === 1) {
      const match = titleMatches[0];
      return { imageFile: match.file, imageKey: match.key, reason: '' };
    }

    const styleMatches = variantCandidates.filter(({ variant }) =>
      product.styleText.includes(variant)
    );
    if (styleMatches.length === 1) {
      const match = styleMatches[0];
      return { imageFile: match.file, imageKey: match.key, reason: '' };
    }

    const baseCandidate = candidates.find(({ variant }) => !variant);
    if (sameCodeProductCount === 1 && baseCandidate) {
      return {
        imageFile: baseCandidate.file,
        imageKey: baseCandidate.key,
        reason: '',
      };
    }

    if (sameCodeProductCount === 1 && candidates.length === 1) {
      const match = candidates[0];
      return { imageFile: match.file, imageKey: match.key, reason: '' };
    }

    return { imageFile: null, imageKey: '', reason: 'ambiguous' };
  }

  function scanLoadedProducts() {
    const overwriteExisting = Boolean(
      document.querySelector(`#${PANEL_ID} .jpi-overwrite`)?.checked
    );
    const products = getProductRows();
    const productCounts = new Map();

    for (const product of products) {
      productCounts.set(product.code, (productCounts.get(product.code) ?? 0) + 1);
    }

    const matches = products.map((product) => ({
      product,
      match: findImageMatch(product, productCounts.get(product.code) ?? 1),
    }));
    const imageUsageCounts = new Map();
    const datedNames = new Map();
    for (const { product, match } of matches) {
      if (!match.imageKey) continue;
      if (isDatedCode(match.imageKey)) {
        // 同日期代碼又同品名＝同一款再次上架，可以共用圖片；品名不同才算衝突。
        const names = datedNames.get(match.imageKey) ?? new Set();
        names.add(product.name);
        datedNames.set(match.imageKey, names);
        imageUsageCounts.set(match.imageKey, names.size);
        continue;
      }
      imageUsageCounts.set(
        match.imageKey,
        (imageUsageCounts.get(match.imageKey) ?? 0) + 1
      );
    }

    state.scanEntries = matches.map(({ product, match }) => {
      const { imageFile, imageKey } = match;
      const displayCode = imageKey || product.code;
      let status = 'ready';
      let statusLabel = '準備上傳';

      if (state.completedProductKeys.has(product.productKey)) {
        status = 'success';
        statusLabel = '本次已上傳完成';
      } else if (imageKey && (imageUsageCounts.get(imageKey) ?? 0) > 1) {
        status = 'duplicate-product';
        statusLabel = '多件商品配到同一張圖片，已跳過';
      } else if (imageKey && state.duplicateImageCodes.has(imageKey)) {
        status = 'duplicate-image';
        statusLabel = '圖片代碼重複，已跳過';
      } else if (!imageFile) {
        status = 'missing-image';
        statusLabel = match.reason === 'ambiguous'
          ? '同代碼有多張圖片，無法判斷顏色'
          : '找不到對應圖片';
      } else if (product.hasExistingPhoto && !overwriteExisting) {
        status = 'existing-photo';
        statusLabel = '已有商品圖，已跳過';
      }

      return {
        ...product,
        imageFile,
        imageKey,
        displayCode,
        status,
        statusLabel,
        resultMessage: '',
      };
    });

    const matchedImageKeys = new Set(
      matches.map(({ match }) => match.imageKey).filter(Boolean)
    );
    state.orphanImageCodes = Array.from(state.imageMap.keys())
      .filter((code) => !matchedImageKeys.has(code))
      .sort();

    updateSummary();
    renderPreview();
    return state.scanEntries;
  }

  function getSummary() {
    const counts = {
      total: state.scanEntries.length,
      ready: 0,
      success: 0,
      error: 0,
      skipped: 0,
    };

    for (const entry of state.scanEntries) {
      if (entry.status === 'ready') counts.ready += 1;
      else if (entry.status === 'success') counts.success += 1;
      else if (entry.status === 'error') counts.error += 1;
      else counts.skipped += 1;
    }

    return counts;
  }

  function updateSummary() {
    const summary = getSummary();
    const summaryElement = document.querySelector(`#${PANEL_ID} .jpi-summary`);
    if (summaryElement) {
      summaryElement.textContent = state.scanEntries.length
        ? `商品 ${summary.total}｜可上傳 ${summary.ready}｜跳過 ${summary.skipped}`
        : `已選 ${state.imageFiles.length} 張有效圖片`;
    }

    const startButton = document.querySelector(`#${PANEL_ID} .jpi-start`);
    if (startButton) {
      startButton.disabled = state.isBusy || summary.ready === 0;
    }
    const testButton = document.querySelector(`#${PANEL_ID} .jpi-test-one`);
    if (testButton) {
      testButton.disabled = state.isBusy || summary.ready === 0;
    }

    const previewButton = document.querySelector(`#${PANEL_ID} .jpi-preview-button`);
    if (previewButton) previewButton.disabled = state.scanEntries.length === 0;
  }

  function getEntryStatusClass(status) {
    if (status === 'ready') return 'jpi-ready';
    if (status === 'success') return 'jpi-success';
    if (status === 'error') return 'jpi-failed';
    return 'jpi-skipped';
  }

  function renderPreview() {
    const preview = document.getElementById(PREVIEW_ID);
    if (!preview) return;

    const tbody = preview.querySelector('tbody');
    tbody.replaceChildren();

    for (const entry of state.scanEntries) {
      const row = document.createElement('tr');
      row.className = getEntryStatusClass(entry.status);

      const codeCell = document.createElement('td');
      codeCell.textContent = entry.displayCode;

      const nameCell = document.createElement('td');
      nameCell.textContent = entry.name;

      const fileCell = document.createElement('td');
      fileCell.textContent = entry.imageFile?.name || '—';

      const statusCell = document.createElement('td');
      statusCell.textContent = entry.resultMessage || entry.statusLabel;

      row.append(codeCell, nameCell, fileCell, statusCell);
      tbody.append(row);
    }

    const orphan = preview.querySelector('.jpi-orphans');
    orphan.textContent = state.orphanImageCodes.length
      ? `資料夾內尚未找到商品的圖片：${state.orphanImageCodes.join('、')}`
      : '資料夾內沒有多出的圖片代碼。';
  }

  function getEditModal() {
    return document.querySelector(
      '.ReactModal__Content.ReactModal__Content--after-open[role="dialog"]'
    );
  }

  function findProductByKey(productKey) {
    return (
      getProductRows().find((product) => product.productKey === productKey) ?? null
    );
  }

  async function openProductEditor(entry) {
    if (getEditModal()) {
      throw new Error('頁面目前已有商品編輯視窗，請先關閉後再執行');
    }

    const product = findProductByKey(entry.productKey);
    if (!product) {
      throw new Error(`頁面上找不到商品 ${entry.displayCode}`);
    }

    if (!product.editButton?.isConnected) {
      throw new Error(`找不到 ${entry.displayCode} 的編輯按鈕`);
    }

    product.row.scrollIntoView({ block: 'center', behavior: 'auto' });
    await delay(150);
    product.editButton.click();

    const modal = await waitUntil(
      () => {
        const currentModal = getEditModal();
        const nameInput = currentModal?.querySelector('input[name="name"]');
        if (!currentModal || !nameInput) return null;
        return cleanText(nameInput.value) === entry.name
          ? currentModal
          : null;
      },
      EDIT_OPEN_TIMEOUT,
      `等待 ${entry.displayCode} 編輯視窗逾時`
    );

    return modal;
  }

  async function uploadPhotoToModal(modal, entry) {
    const fileInput = modal.querySelector(
      'input[type="file"][accept*="image/jpeg"]'
    );
    const previewImage = modal.querySelector(PREVIEW_IMAGE_SELECTOR);

    if (!fileInput || !previewImage) {
      throw new Error(`${entry.displayCode} 的圖片上傳欄位不存在`);
    }

    const previousImageUrl = normalizeImageUrl(
      previewImage.currentSrc || previewImage.src || ''
    );
    const messageIndex = state.alertMessages.length;
    const pageWindow = getPageWindow();
    const transfer = new pageWindow.DataTransfer();
    transfer.items.add(entry.imageFile);
    try {
      fileInput.files = transfer.files;
    } catch {
      Object.defineProperty(fileInput, 'files', {
        configurable: true,
        value: transfer.files,
      });
    }
    fileInput.dispatchEvent(
      new pageWindow.Event('change', { bubbles: true, composed: true })
    );

    await waitUntil(
      () => {
        const failure = state.alertMessages
          .slice(messageIndex)
          .find(({ isError }) => isError);
        if (failure) {
          throw new Error(`${entry.displayCode}：${failure.message}`);
        }

        const currentModal = getEditModal();
        if (!currentModal) return null;

        const currentImage = currentModal.querySelector(PREVIEW_IMAGE_SELECTOR);
        const currentFileInput = currentModal.querySelector(
          'input[type="file"][accept*="image/jpeg"]'
        );
        const uploadLabel = currentFileInput?.closest('label');
        const uploadText = cleanText(uploadLabel?.textContent);
        const currentImageUrl = normalizeImageUrl(
          currentImage?.currentSrc || currentImage?.src || ''
        );
        const imageChanged =
          Boolean(currentImageUrl) &&
          currentImageUrl !== previousImageUrl &&
          !DEFAULT_IMAGE_PATTERN.test(currentImageUrl);
        const stillUploading = /照片(?:讀取|裁切|上傳)中/.test(uploadText);

        return imageChanged && !stillUploading && !currentFileInput?.disabled
          ? currentImageUrl
          : null;
      },
      PHOTO_UPLOAD_TIMEOUT,
      `${entry.displayCode} 圖片上傳逾時`
    );
  }

  function startAlertCapture() {
    if (state.restoreAlert) return;

    const pageWindow = getPageWindow();
    const originalAlert = pageWindow.alert;
    state.alertMessages = [];

    try {
      pageWindow.alert = (message) => {
        state.alertMessages.push({
          message: cleanText(message),
          time: Date.now(),
        });
      };
    } catch (error) {
      throw new Error(`無法接管網站成功提示：${error.message}`);
    }

    if (pageWindow.alert === originalAlert) {
      throw new Error('無法接管網站成功提示，批次上傳已停止');
    }

    // 新版頁面的成功／失敗改用右下角提示框（.jb-toast），不再跳 alert。
    const seenToasts = new WeakSet();
    const recordToast = (toast) => {
      if (seenToasts.has(toast)) return;
      seenToasts.add(toast);
      state.alertMessages.push({
        // ✕ 關閉鈕是提示框的子元素，只取文字。
        message: cleanText(
          Array.from(toast.childNodes)
            .filter((node) => node.nodeType === 3)
            .map((node) => node.textContent)
            .join('')
        ),
        isError: toast.classList.contains('jb-toast--error'),
        time: Date.now(),
      });
    };
    document.querySelectorAll('.jb-toast').forEach((toast) => seenToasts.add(toast));
    const toastObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (node.matches('.jb-toast')) recordToast(node);
          node.querySelectorAll('.jb-toast').forEach(recordToast);
        }
      }
    });
    toastObserver.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });

    state.restoreAlert = () => {
      toastObserver.disconnect();
      try {
        pageWindow.alert = originalAlert;
      } catch (error) {
        console.warn('[Jambo 圖片上傳] 還原 alert 失敗', error);
      }
      state.restoreAlert = null;
    };
  }

  function getOpenPageConfirm() {
    return (
      Array.from(document.querySelectorAll('dialog[open]')).find((dialog) =>
        dialog.querySelector('[data-jb-confirm]')
      ) ?? null
    );
  }

  function stopAlertCapture() {
    state.restoreAlert?.();
  }

  async function saveProduct(modal, entry) {
    const confirmButton = Array.from(modal.querySelectorAll('button')).find(
      (button) => cleanText(button.textContent) === '確定'
    );
    if (!confirmButton) {
      throw new Error(`${entry.displayCode} 找不到確定按鈕`);
    }

    const alertIndex = state.alertMessages.length;
    const previousRowImageUrl = normalizeImageUrl(
      findProductByKey(entry.productKey)?.imageUrl
    );
    confirmButton.click();

    await waitUntil(
      () => {
        const messages = state.alertMessages.slice(alertIndex);
        const failure = messages.find(
          ({ message, isError }) => isError || PAGE_FAILURE_PATTERN.test(message)
        );
        if (failure) {
          throw new Error(`${entry.displayCode}：${failure.message}`);
        }

        // 網站的確認視窗（例如「場次不存在，是否建立？」）不代按，交給人處理。
        const pageConfirm = getOpenPageConfirm();
        if (pageConfirm) {
          const question = cleanText(
            pageConfirm.querySelector('.jb-modal__body')?.textContent ||
              pageConfirm.textContent
          );
          throw new Error(
            `${entry.displayCode}：網站跳出「${question}」，請手動處理後再繼續`
          );
        }

        const success = messages.some(({ message }) =>
          /編輯商品成功|商品成功/.test(message)
        );
        const updatedProduct = findProductByKey(entry.productKey);
        const rowImageUpdated =
          Boolean(updatedProduct?.hasExistingPhoto) &&
          normalizeImageUrl(updatedProduct.imageUrl) !== previousRowImageUrl;
        return !modal.isConnected && (success || rowImageUpdated);
      },
      PRODUCT_SAVE_TIMEOUT,
      `${entry.displayCode} 儲存商品逾時`
    );
  }

  async function processEntry(entry) {
    const modal = await openProductEditor(entry);
    await uploadPhotoToModal(modal, entry);
    await saveProduct(modal, entry);
  }

  async function runBatchUpload(limit = null) {
    if (state.isBusy) return;
    if (getEditModal()) {
      setStatus('請先關閉目前的商品編輯視窗', true);
      return;
    }

    setBusy(true);
    try {
      setStatus('上傳前再次確認：載入全部並展開全部商品');
      await prepareAllProducts();
      scanLoadedProducts();
    } catch (error) {
      console.error('[Jambo 商品圖片上傳前檢查]', error);
      setStatus(`無法開始：${error.message}`, true);
      return;
    } finally {
      setBusy(false);
      updateSummary();
    }

    const allReadyEntries = state.scanEntries.filter(
      (entry) => entry.status === 'ready'
    );
    const readyEntries = Number.isInteger(limit)
      ? allReadyEntries.slice(0, Math.max(0, limit))
      : allReadyEntries;
    if (!readyEntries.length) {
      setStatus('沒有可上傳的商品', true);
      return;
    }

    const approved = window.confirm(
      `${limit === 1 ? '測試模式：' : ''}即將依序更新 ${readyEntries.length} 件商品圖片。\n\n` +
        '每件商品都會等待上傳與儲存完成後才處理下一件，是否開始？'
    );
    if (!approved) return;

    state.stopRequested = false;
    setBusy(true);
    setProgress(0, readyEntries.length);

    let completed = 0;
    try {
      startAlertCapture();

      for (let index = 0; index < readyEntries.length; index += 1) {
        if (state.stopRequested) {
          setStatus(`已停止；本次完成 ${completed} 件`);
          break;
        }

        const entry = readyEntries[index];
        dock?.setBadge({running:true,done:index+1,total:readyEntries.length});
        setStatus(
          `處理 ${index + 1}/${readyEntries.length}：${entry.displayCode} 上傳中`
        );

        try {
          await processEntry(entry);
          entry.status = 'success';
          entry.statusLabel = '上傳成功';
          entry.resultMessage = '上傳成功';
          state.completedProductKeys.add(entry.productKey);
          completed += 1;
          setProgress(completed, readyEntries.length);
          updateSummary();
          renderPreview();
          await delay(500);
        } catch (error) {
          entry.status = 'error';
          entry.statusLabel = '上傳失敗';
          entry.resultMessage = error.message;
          updateSummary();
          renderPreview();
          throw error;
        }
      }

      if (!state.stopRequested && completed === readyEntries.length) {
        dock?.setBadge({outcome:"complete"});
        setStatus(`全部完成：成功上傳 ${completed} 件商品圖片`);
      }
    } catch (error) {
      console.error('[Jambo 商品圖片批次上傳]', error);
      setStatus(`已暫停：${error.message}`, true);
    } finally {
      stopAlertCapture();
      setBusy(false);
      updateSummary();
    }
  }

  async function loadAndScan() {
    if (state.isBusy) return;
    if (!state.imageFiles.length) {
      setStatus('請先選擇圖片資料夾', true);
      return;
    }
    if (getEditModal()) {
      setStatus('請先關閉目前的商品編輯視窗', true);
      return;
    }

    setBusy(true);
    try {
      const { loadResult, expandResult } = await prepareAllProducts();
      const entries = scanLoadedProducts();
      const readyCount = entries.filter((entry) => entry.status === 'ready').length;
      const expandText = getModernTable()
        ? ''
        : `、展開 ${expandResult.expandedCount} 件`;
      setStatus(
        `準備完成：載入 ${loadResult.loaded} 件${expandText}，可上傳 ${readyCount} 件`
      );
      dock?.setBadge({outcome:"complete"});
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch (error) {
      console.error('[Jambo 商品圖片配對]', error);
      setStatus(error.message, true);
    } finally {
      setBusy(false);
      updateSummary();
    }
  }

  function chooseFolder() {
    const input = document.querySelector(`#${PANEL_ID} .jpi-folder-input`);
    input?.click();
  }

  function handleFolderSelected(event) {
    const files = Array.from(event.target.files ?? []);
    rebuildImageMap(files);
    state.scanEntries = [];
    state.orphanImageCodes = [];
    setProgress(0, 0);

    if (!state.imageFiles.length) {
      setStatus(
        '資料夾內沒有名稱為 1104-P37、A248、S02灰這類格式的 JPG／PNG 圖片',
        true
      );
    } else {
      const duplicateText = state.duplicateImageCodes.size
        ? `；重複代碼 ${state.duplicateImageCodes.size} 組`
        : '';
      setStatus(`已讀取 ${state.imageFiles.length} 張圖片${duplicateText}`);
    }

    updateSummary();
    renderPreview();
  }

  function showPreview() {
    renderPreview();
    document.getElementById(PREVIEW_ID)?.classList.add('jpi-visible');
  }

  function hidePreview() {
    document.getElementById(PREVIEW_ID)?.classList.remove('jpi-visible');
  }

  function createPreview() {
    const preview = document.createElement('div');
    preview.id = PREVIEW_ID;
    preview.innerHTML = `
      <div class="jpi-preview-card" role="dialog" aria-modal="true" aria-label="圖片配對清單">
        <div class="jpi-preview-header">
          <strong>商品圖片配對清單</strong>
          <button type="button" class="jpi-preview-close" aria-label="關閉">×</button>
        </div>
        <div class="jpi-preview-scroll">
          <table>
            <thead>
              <tr><th>代碼</th><th>商品名稱</th><th>圖片檔案</th><th>狀態</th></tr>
            </thead>
            <tbody></tbody>
          </table>
          <div class="jpi-orphans"></div>
        </div>
      </div>
    `;
    preview.querySelector('.jpi-preview-close').addEventListener('click', hidePreview);
    preview.addEventListener('click', (event) => {
      if (event.target === preview) hidePreview();
    });
    document.body.append(preview);
  }

  function createPanel() {
    const style = document.createElement('style');
    style.textContent = `
      #${PANEL_ID} {
        position: fixed;
        right: 288px;
        bottom: 56px;
        visibility:hidden;
        z-index: 2147483000;
        width: 340px;
        box-sizing: border-box;
        padding: 12px;
        border: 1px solid #cfd6df;
        border-radius: 14px;
        background: rgba(255, 255, 255, 0.97);
        box-shadow: 0 8px 28px rgba(26, 35, 50, 0.18);
        color: #273142;
        font: 14px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      #${PANEL_ID} * { box-sizing: border-box; }
      #${PANEL_ID} .jpi-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 10px;
        font-size: 16px;
        font-weight: 700;
        cursor: grab;
        touch-action: none;
        user-select: none;
      }
      #${PANEL_ID} .jpi-header.jpi-dragging { cursor: grabbing; }
      #${PANEL_ID} .jpi-collapse {
        width: 27px;
        height: 27px;
        padding: 0;
        border: 1px solid #cfd6df;
        border-radius: 7px;
        background: #fff;
        color: #445064;
        cursor: pointer;
        font-size: 19px;
        line-height: 23px;
      }
      #${PANEL_ID}.jpi-collapsed { width: auto; }
      #${PANEL_ID}.jpi-collapsed .jpi-body { display: none; }
      #${PANEL_ID}.jpi-collapsed .jpi-header { margin: 0; gap: 10px; }
      #${PANEL_ID} .jpi-button {
        width: 100%;
        min-height: 39px;
        margin-top: 8px;
        border: 0;
        border-radius: 8px;
        background: #0c8755;
        color: #fff;
        cursor: pointer;
        font-weight: 700;
      }
      #${PANEL_ID} .jpi-button.jpi-secondary { background: #3478d4; }
      #${PANEL_ID} .jpi-button.jpi-preview-button { background: #6b55bd; }
      #${PANEL_ID} .jpi-button.jpi-test-one { background: #d17a20; }
      #${PANEL_ID} .jpi-button.jpi-stop { background: #c3454d; }
      #${PANEL_ID} button:disabled { cursor: not-allowed; opacity: 0.48; }
      #${PANEL_ID} .jpi-options {
        display: flex;
        align-items: center;
        gap: 7px;
        margin-top: 10px;
        font-size: 13px;
      }
      #${PANEL_ID} .jpi-summary {
        margin-top: 9px;
        color: #566174;
        font-size: 13px;
      }
      #${PANEL_ID} .jpi-progress {
        height: 7px;
        margin-top: 9px;
        overflow: hidden;
        border-radius: 999px;
        background: #e8edf3;
      }
      #${PANEL_ID} .jpi-progress-value {
        width: 0;
        height: 100%;
        background: #0c8755;
        transition: width 0.2s ease;
      }
      #${PANEL_ID} .jpi-status {
        min-height: 38px;
        margin-top: 9px;
        color: #167452;
        font-size: 13px;
        overflow-wrap: anywhere;
      }
      #${PANEL_ID} .jpi-status.jpi-error { color: #c43d49; }
      #${PANEL_ID} .jpi-hint {
        margin-top: 4px;
        color: #7c8797;
        font-size: 11px;
      }
      #${PREVIEW_ID} {
        position: fixed;
        inset: 0;
        z-index: 2147483100;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 4vh 4vw;
        background: rgba(20, 27, 38, 0.48);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      #${PREVIEW_ID}.jpi-visible { display: flex; }
      #${PREVIEW_ID} .jpi-preview-card {
        display: flex;
        flex-direction: column;
        width: min(980px, 92vw);
        max-height: 82vh;
        overflow: hidden;
        border-radius: 14px;
        background: #fff;
        box-shadow: 0 18px 60px rgba(0,0,0,.28);
      }
      #${PREVIEW_ID} .jpi-preview-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 17px;
        border-bottom: 1px solid #dfe4ea;
        color: #273142;
        font-size: 17px;
      }
      #${PREVIEW_ID} .jpi-preview-close {
        border: 0;
        background: transparent;
        color: #526071;
        cursor: pointer;
        font-size: 28px;
      }
      #${PREVIEW_ID} .jpi-preview-scroll { overflow: auto; padding: 0 15px 15px; }
      #${PREVIEW_ID} table { width: 100%; border-collapse: collapse; font-size: 13px; }
      #${PREVIEW_ID} th, #${PREVIEW_ID} td {
        padding: 9px 8px;
        border-bottom: 1px solid #e5e9ee;
        text-align: left;
        vertical-align: top;
      }
      #${PREVIEW_ID} th { position: sticky; top: 0; background: #f3f6f9; }
      #${PREVIEW_ID} td:first-child { white-space: nowrap; font-weight: 700; }
      #${PREVIEW_ID} .jpi-ready td:last-child { color: #167452; }
      #${PREVIEW_ID} .jpi-success td:last-child { color: #087543; font-weight: 700; }
      #${PREVIEW_ID} .jpi-failed td:last-child { color: #c43d49; font-weight: 700; }
      #${PREVIEW_ID} .jpi-skipped { color: #7a8492; background: #fafbfc; }
      #${PREVIEW_ID} .jpi-orphans {
        margin-top: 13px;
        padding: 11px;
        border-radius: 8px;
        background: #f5f2ff;
        color: #5c4a99;
        font-size: 13px;
      }
    `;
    document.head.append(style);

    const panel = document.createElement('section');
    panel.id = PANEL_ID;
    // 展開的完整面板由工具列控制可見性。
    panel.innerHTML = `
      <div class="jpi-header">
        <span>Jambo 商品圖片上傳</span>
        <button type="button" class="jpi-collapse" aria-label="展開面板" aria-expanded="false">+</button>
      </div>
      <div class="jpi-body">
        <input class="jpi-folder-input" type="file" accept="image/jpeg,image/png" multiple webkitdirectory hidden>
        <button type="button" class="jpi-button jpi-choose" data-busy-lock>1. 選擇圖片資料夾</button>
        <button type="button" class="jpi-button jpi-secondary jpi-scan" data-busy-lock>2. 載入＋展開＋預覽配對</button>
        <label class="jpi-options">
          <input type="checkbox" class="jpi-overwrite" data-busy-lock>
          <span>已有商品圖片也要覆蓋</span>
        </label>
        <div class="jpi-summary">尚未選擇圖片資料夾</div>
        <button type="button" class="jpi-button jpi-preview-button" data-busy-lock disabled>查看配對清單</button>
        <button type="button" class="jpi-button jpi-test-one" data-busy-lock disabled>先測試上傳 1 件</button>
        <button type="button" class="jpi-button jpi-start" data-busy-lock disabled>3. 開始批次上傳</button>
        <button type="button" class="jpi-button jpi-stop" disabled>停止</button>
        <div class="jpi-progress"><div class="jpi-progress-value"></div></div>
        <div class="jpi-status">請先選擇含有 1104-P37.jpg、A248.jpg 這類檔名的資料夾</div>
        <div class="jpi-hint">基於瀏覽器安全限制，每次重新整理後需重新選擇資料夾。</div>
      </div>
    `;

    const dragHandle = panel.querySelector('.jpi-header');
    let clampPanelPosition = () => {};

    panel.querySelector('.jpi-choose').addEventListener('click', chooseFolder);
    panel
      .querySelector('.jpi-folder-input')
      .addEventListener('change', handleFolderSelected);
    panel.querySelector('.jpi-scan').addEventListener('click', loadAndScan);
    panel.querySelector('.jpi-preview-button').addEventListener('click', showPreview);
    panel.querySelector('.jpi-test-one').addEventListener('click', () =>
      runBatchUpload(1)
    );
    panel.querySelector('.jpi-start').addEventListener('click', () =>
      runBatchUpload()
    );
    panel.querySelector('.jpi-stop').addEventListener('click', () => {
      state.stopRequested = true;
      setStatus('收到停止要求；目前這件處理完就會停止');
    });
    panel.querySelector('.jpi-overwrite').addEventListener('change', () => {
      if (state.scanEntries.length) {
        scanLoadedProducts();
        setStatus('覆蓋設定已更新，請再確認配對清單');
      }
    });

    document.body.append(panel);
    dock=createEthanToolDock({id:"jambo-image",label:"圖片",name:"Jambo 商品圖片批次上傳",version:"1.0.7",order:10,colour:"#0f766e",panel,collapse:panel.querySelector(".jpi-collapse"),lockRunning:true,lockText:"上傳中"});
    clampPanelPosition = makePanelDraggable(
      panel,
      dragHandle,
      PANEL_POSITION_STORAGE_KEY
    );
  }

  function initialize() {
    createPreview();
    createPanel();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    initialize();
  }
})();
