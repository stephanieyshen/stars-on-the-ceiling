// The supply tray: click a sticker to put it on the board, or drag it out with a mouse.
(() => {
  const tray = document.getElementById('tray');
  const board = document.getElementById('board');

  // [file, name, width on the board in px]
  const groups = [
    ['Tape', 'wide', [
      ['tape-stars', 'Star tape', 180], ['tape-stripes', 'Striped tape', 180],
      ['tape-gingham', 'Gingham tape', 180], ['tape-dots', 'Dotted tape', 180],
      ['tape-masking', 'Masking tape', 180], ['tape-grid', 'Grid tape', 180],
    ]],
    ['Pins', '', [
      ['pin-red', 'Red pin', 44], ['pin-yellow', 'Yellow pin', 44], ['pin-teal', 'Teal pin', 44],
      ['pin-navy', 'Navy pin', 44], ['pin-pink', 'Pink pin', 44], ['pin-star', 'Gold star pin', 48],
    ]],
    ['Sky', '', [
      ['star-glow', 'Glow star', 72], ['star-mint', 'Mint star', 72], ['star-blue', 'Blue star', 72], ['star-pink', 'Pink star', 72],
      ['moon', 'Moon', 88], ['sparkle', 'Sparkle', 64], ['star-doodle', 'Drawn star', 72], ['planet', 'Planet', 110],
      ['shooting-star', 'Shooting star', 130], ['cloud', 'Cloud', 130],
    ]],
    ['Desk', '', [
      ['paper-clip', 'Paper clip', 36], ['heart', 'Heart', 64], ['sticky-note', 'Sticky note', 130],
      ['kraft-tag', 'Kraft tag', 150], ['ticket', 'Ticket', 150], ['paper-scrap', 'Paper scrap', 170],
    ]],
  ];

  for (const [title, layout, stickers] of groups) {
    const h = document.createElement('h3');
    h.textContent = title;
    const grid = document.createElement('div');
    grid.className = 'tray-grid ' + layout;
    for (const [file, name, w] of stickers) {
      const src = `assets/stickers/${file}.svg`;
      const opts = () => ({ alt: name, w, rot: file.startsWith('pin') ? 0 : undefined });
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'supply';
      b.setAttribute('aria-label', 'Add ' + name.toLowerCase());
      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      img.draggable = false;
      b.append(img);

      let dragged = false;
      b.addEventListener('pointerdown', (e) => {
        dragged = false;
        if (e.pointerType !== 'mouse' || e.button) return; // touch scrolls the tray, so touch is tap-only
        const x0 = e.clientX, y0 = e.clientY;
        const stop = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', stop); };
        const move = (ev) => {
          if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
          stop();
          dragged = true;
          const r = board.getBoundingClientRect();
          Board.startDrag(Board.add('sticker', src, { ...opts(), x: ev.clientX - r.left, y: ev.clientY - r.top }), ev, true);
        };
        addEventListener('pointermove', move);
        addEventListener('pointerup', stop);
      });
      b.addEventListener('click', () => { if (!dragged) Board.add('sticker', src, opts()); });
      grid.append(b);
    }
    tray.append(h, grid);
  }
})();
