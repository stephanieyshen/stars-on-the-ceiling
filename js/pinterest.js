// Pinterest import without an account: reads public pins and boards through the same
// endpoint Pinterest's own embed widget uses. Secret boards and pin.it short links are out of reach.
(() => {
  const API = 'https://widgets.pinterest.com/v3/pidgets/';
  const dialog = document.getElementById('addDialog');
  const picker = document.getElementById('picker');
  let calls = 0;

  function jsonp(url) {
    return new Promise((resolve, reject) => {
      const name = '__pinterest' + (++calls);
      const script = document.createElement('script');
      const finish = (fn, value) => { clearTimeout(timer); window[name] = () => {}; script.remove(); fn(value); };
      const timer = setTimeout(() => finish(reject, new Error('timeout')), 10000);
      window[name] = (data) => finish(resolve, data);
      script.onerror = () => finish(reject, new Error('network'));
      script.src = url + (url.includes('?') ? '&' : '?') + 'callback=' + name;
      document.head.append(script);
    });
  }

  const PINIMG = /^https:\/\/i\.pinimg\.com\//;
  const sized = (url, size) => url.replace(/^(https:\/\/i\.pinimg\.com\/)(?:\d+x\d*(?:_RS)?|originals)\//, `$1${size}/`);
  const imageOf = (pin) => {
    const url = pin?.images?.['564x']?.url || pin?.images?.['236x']?.url || '';
    return PINIMG.test(url) ? url : null;
  };

  // Pictures dragged out of a Pinterest tab are thumbnails; ask for the larger size first.
  const fallback = Board.candidates;
  Board.candidates = (url) => (PINIMG.test(url) ? [...new Set([sized(url, '736x'), url])] : fallback(url));

  const pinId = (url) => (url.match(/pinterest\.[a-z.]+\/pin\/(?:[^/?#]*-)?(\d+)/i) || [])[1];
  const boardPath = (url) => {
    const m = url.match(/pinterest\.[a-z.]+\/([^/?#]+)\/([^/?#]+)\/?(?:[?#]|$)/i);
    return m && !['pin', 'search', 'ideas', 'today', 'business'].includes(m[1]) ? m[1] + '/' + m[2] : null;
  };

  function showPicker(urls) {
    picker.replaceChildren();
    const title = document.createElement('p');
    title.className = 'picker-title';
    title.textContent = `Pick pins to add (${urls.length} newest)`;
    const grid = document.createElement('div');
    grid.className = 'picker-grid';
    for (const url of urls) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pick';
      b.setAttribute('aria-label', 'Add this pin');
      const img = document.createElement('img');
      img.src = sized(url, '236x');
      img.alt = '';
      img.loading = 'lazy';
      b.append(img);
      b.addEventListener('click', () => {
        Board.addUrl(url);
        b.classList.add('picked');
        b.disabled = true;
      });
      grid.append(b);
    }
    picker.append(title, grid);
    picker.hidden = false;
    if (!dialog.open) dialog.showModal();
  }
  dialog.addEventListener('close', () => { picker.hidden = true; picker.replaceChildren(); });

  Board.linkHandlers.push(async (url, at) => {
    if (/^https?:\/\/pin\.it\//i.test(url)) {
      Board.say('Short pin.it links cannot be read here. Open the pin and copy the link from the address bar');
      return true;
    }
    if (!/^https?:\/\/([a-z0-9-]+\.)?pinterest\.[a-z.]+\//i.test(url)) return false;
    const id = pinId(url);
    const path = id ? null : boardPath(url);
    if (!id && !path) { Board.say('Use a link to a single pin or to a board'); return true; }
    try {
      if (id) {
        const res = await jsonp(API + 'pins/info/?pin_ids=' + id);
        const src = imageOf(res?.data?.[0]);
        if (!src) throw new Error('empty');
        Board.addUrl(src, at);
        return true;
      }
      const res = await jsonp(API + 'boards/' + path + '/pins/');
      const urls = (res?.data?.pins || []).map(imageOf).filter(Boolean);
      if (!urls.length) throw new Error('empty');
      showPicker(urls);
      return 'open';
    } catch {
      Board.say('Pinterest returned nothing for that link. Only public pins and boards can be read');
      return true;
    }
  });
})();
