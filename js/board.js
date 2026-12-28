// The cork board: items you can move, resize, turn and remove, saved in this browser.
window.Board = (() => {
  const board = document.getElementById('board');
  const hint = document.getElementById('hint');
  const status = document.getElementById('status');
  const dialog = document.getElementById('addDialog');

  let items = []; // { id, kind: 'photo' | 'sticker', src, alt, x, y, w, rot, z } with x, y at the item's centre
  let selected = null;
  let zTop = 1;
  const els = new Map();

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const rand = (n) => (Math.random() * 2 - 1) * n;
  const isImage = (f) => f.type.startsWith('image/');

  // ---- saving (IndexedDB, because uploaded pictures outgrow localStorage) ----
  const db = new Promise((resolve, reject) => {
    const req = indexedDB.open('stars-on-the-ceiling', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  let saveTimer;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        const tx = (await db).transaction('kv', 'readwrite');
        tx.objectStore('kv').put(items, 'board');
        tx.onerror = tx.onabort = () => say('Could not save the board in this browser');
      } catch { say('Could not save the board in this browser'); }
    }, 300);
  }
  async function load() {
    try {
      const store = (await db).transaction('kv').objectStore('kv');
      const saved = await new Promise((res) => {
        const q = store.get('board');
        q.onsuccess = () => res(q.result);
        q.onerror = () => res(null);
      });
      items = Array.isArray(saved) ? saved : [];
    } catch { items = []; }
    zTop = items.reduce((m, it) => Math.max(m, it.z), 1);
    items.forEach(render);
    changed();
  }

  function say(msg) {
    status.textContent = msg;
    status.hidden = false;
    clearTimeout(say.timer);
    say.timer = setTimeout(() => { status.hidden = true; }, 5000);
  }

  function changed() { hint.hidden = items.length > 0; }

  // ---- drawing ----
  function place(it) {
    const el = els.get(it.id);
    el.style.left = it.x + 'px';
    el.style.top = it.y + 'px';
    el.style.width = it.w + 'px';
    el.style.transform = `translate(-50%, -50%) rotate(${it.rot}deg)`;
    // tape, pins and stars always sit on top of pictures
    el.style.zIndex = (it.kind === 'sticker' ? 100000 : 0) + it.z;
  }

  function render(it) {
    const el = document.createElement('div');
    el.className = 'item ' + it.kind;
    el.tabIndex = 0;
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', it.alt || (it.kind === 'photo' ? 'Picture' : 'Sticker'));
    const img = document.createElement('img');
    img.src = it.src;
    img.alt = '';
    img.draggable = false;
    el.append(img);
    el.insertAdjacentHTML('beforeend',
      '<button class="ctl del" type="button" aria-label="Remove"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>' +
      '<span class="ctl turn" title="Drag to resize and turn"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9a5 5 0 1 0 2-5"/><path d="M5 1v3H2"/></svg></span>');
    el.querySelector('.del').addEventListener('click', () => remove(it));
    el.addEventListener('pointerdown', (e) => {
      if (e.button || e.target.closest('.del')) return;
      select(it);
      if (e.target.closest('.turn')) startTurn(it, e); else startDrag(it, e);
    });
    el.addEventListener('focus', () => { if (selected !== it) select(it); });
    els.set(it.id, el);
    board.append(el);
    place(it);
  }

  function select(it) {
    if (selected && els.has(selected.id)) els.get(selected.id).classList.remove('selected');
    selected = it;
    if (!it) return;
    it.z = ++zTop;
    els.get(it.id).classList.add('selected');
    place(it);
  }

  function add(kind, src, o = {}) {
    const r = board.getBoundingClientRect();
    const it = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      kind, src, alt: o.alt || '',
      x: clamp(o.x ?? r.width / 2 + rand(96), 0, r.width),
      y: clamp(o.y ?? r.height / 2 + rand(64), 0, r.height),
      w: o.w || 240,
      rot: o.rot ?? rand(4),
      z: ++zTop,
    };
    items.push(it);
    render(it);
    select(it);
    changed();
    save();
    return it;
  }

  function remove(it) {
    items = items.filter((x) => x !== it);
    els.get(it.id).remove();
    els.delete(it.id);
    if (selected === it) selected = null;
    changed();
    save();
  }

  // ---- moving, resizing, turning ----
  function track(e, move) {
    e.preventDefault();
    const stop = () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', stop);
      removeEventListener('pointercancel', stop);
      save();
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', stop);
    addEventListener('pointercancel', stop);
  }

  // centred: keep the item's centre under the pointer (used when it is dragged out of the tray)
  function startDrag(it, e, centred) {
    const r = board.getBoundingClientRect();
    const dx = centred ? 0 : it.x - (e.clientX - r.left);
    const dy = centred ? 0 : it.y - (e.clientY - r.top);
    track(e, (ev) => {
      it.x = clamp(ev.clientX - r.left + dx, 0, r.width);
      it.y = clamp(ev.clientY - r.top + dy, 0, r.height);
      place(it);
    });
  }

  // one handle does both: distance from the centre sets the size, angle sets the turn
  function startTurn(it, e) {
    const r = board.getBoundingClientRect();
    const cx = r.left + it.x;
    const cy = r.top + it.y;
    const d0 = Math.hypot(e.clientX - cx, e.clientY - cy) || 1;
    const a0 = Math.atan2(e.clientY - cy, e.clientX - cx);
    const w0 = it.w;
    const rot0 = it.rot;
    track(e, (ev) => {
      it.w = clamp(w0 * Math.hypot(ev.clientX - cx, ev.clientY - cy) / d0, 24, 1600);
      let rot = rot0 + (Math.atan2(ev.clientY - cy, ev.clientX - cx) - a0) * 180 / Math.PI;
      rot = ((rot + 180) % 360 + 360) % 360 - 180;
      it.rot = Math.abs(rot) < 2 ? 0 : rot; // settle on straight when close
      place(it);
    });
  }

  board.addEventListener('pointerdown', (e) => { if (e.target === board || e.target.closest('#hint')) select(null); });

  document.addEventListener('keydown', (e) => {
    if (!selected || dialog.open || e.target.closest?.('input, textarea')) return;
    const step = e.shiftKey ? 16 : 4;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(selected); }
    else if (e.key === 'Escape') select(null);
    else if (moves[e.key]) {
      e.preventDefault();
      const r = board.getBoundingClientRect();
      selected.x = clamp(selected.x + moves[e.key][0], 0, r.width);
      selected.y = clamp(selected.y + moves[e.key][1], 0, r.height);
      place(selected);
      save();
    }
  });

  // ---- adding pictures ----
  // Files are shrunk and stored inside the board; links are stored as links.
  async function addFile(file, at) {
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k);
      c.height = Math.round(bmp.height * k);
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(bmp, 0, 0, c.width, c.height);
      add('photo', c.toDataURL('image/jpeg', 0.85), { w: c.width >= c.height ? 300 : 220, ...at });
    } catch { say('This browser could not read that file as a picture'); }
  }

  function addUrl(url, at) {
    const tries = api.candidates(url);
    const img = new Image();
    const next = () => {
      const u = tries.shift();
      if (!u) return say('No picture could be loaded from that link');
      img.src = u;
    };
    img.onload = () => add('photo', img.src, { w: img.naturalWidth >= img.naturalHeight ? 300 : 220, ...at });
    img.onerror = next;
    next();
  }

  // Returns 'open' when a handler wants the add sheet left open.
  async function addLink(text, at) {
    const url = (text || '').trim();
    if (!/^https?:\/\/\S+$/i.test(url)) { say('That is not a link to a picture'); return; }
    for (const handler of api.linkHandlers) {
      const result = await handler(url, at);
      if (result) return result;
    }
    addUrl(url, at);
  }

  // drop from the desktop or from another browser tab
  document.addEventListener('dragover', (e) => e.preventDefault());
  document.addEventListener('drop', (e) => {
    e.preventDefault();
    const r = board.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    const at = inside ? { x: e.clientX - r.left, y: e.clientY - r.top } : {};
    const files = [...e.dataTransfer.files].filter(isImage);
    if (files.length) {
      files.forEach((f, i) => addFile(f, inside ? { x: at.x + i * 24, y: at.y + i * 24 } : {}));
      return;
    }
    const html = e.dataTransfer.getData('text/html');
    const src = html && new DOMParser().parseFromString(html, 'text/html').querySelector('img')?.getAttribute('src');
    if (src && /^(https?:|data:image\/)/i.test(src)) { addUrl(src, at); return; }
    const uri = e.dataTransfer.getData('text/uri-list').split(/\r?\n/).find((l) => l && !l.startsWith('#'));
    addLink(uri || e.dataTransfer.getData('text/plain'), at);
  });

  document.addEventListener('paste', (e) => {
    if (e.target.closest?.('input, textarea')) return;
    const files = [...e.clipboardData.files].filter(isImage);
    if (files.length) { e.preventDefault(); files.forEach((f) => addFile(f)); return; }
    const text = e.clipboardData.getData('text/plain');
    if (text) addLink(text);
  });

  // ---- add pictures sheet ----
  document.getElementById('addBtn').addEventListener('click', () => dialog.showModal());
  document.getElementById('fileInput').addEventListener('change', (e) => {
    [...e.target.files].forEach((f) => addFile(f));
    e.target.value = '';
    dialog.close();
  });
  document.getElementById('linkForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('linkInput');
    const result = await addLink(input.value);
    input.value = '';
    if (result !== 'open') dialog.close();
  });

  const api = {
    add, addUrl, addLink, startDrag, say,
    linkHandlers: [],          // async (url, at) => truthy when the link was handled
    candidates: (url) => [url], // image addresses to try for a link, best first
    ready: load(),
  };
  return api;
})();
