# Stars on the ceiling

Vision board on a cork board. Static site: open `index.html` in a browser, no build step or server.

## Pictures

- Add pictures button: choose files from the computer, or paste a link.
- Drag image files from Finder, or a picture from another browser tab, onto the cork.
- Copy an image or an image link and press ⌘V on the page.
- Uploaded and pasted files are shrunk to 1400px on the long side and stored as JPEG (transparency and GIF animation are lost).
- Pictures added by link are stored as the link, so they disappear from the board if the source removes them.

## Pinterest

- Pin link (`pinterest.com/pin/...`): adds that pin's image.
- Board link (`pinterest.com/user/board/`): opens a picker with the board's newest pins, up to 50.
- Dragging a picture out of a Pinterest tab adds it at the 736px size.
- No account linking. It reads the public endpoint Pinterest's embed widget uses, which is undocumented and could change.
- Limits: public pins and boards only, no secret boards, no board sections, no `pin.it` short links, no pins past the newest 50 on a board.

## Supplies tray

- 28 SVG stickers in `assets/stickers/`: 6 washi tapes, 6 push pins, 10 sky pieces (glow stars, moon, planet, cloud), 6 desk pieces (paper clip, sticky note, tag, ticket, paper scrap, heart).
- Click a sticker to put it in the middle of the board, or drag it out of the tray (mouse only; on touch, tap).
- Stickers always sit on top of pictures.
- SVG instead of JPEG because JPEG has no transparency.

## Moving things

- Drag to move. Click to select and bring to the front.
- Round handle at the bottom right: drag away from the centre to resize, around it to turn. Snaps to straight within 2 degrees.
- × button, Delete or Backspace removes the selected item. Arrow keys nudge by 4px, 16px with Shift. Escape deselects.

## Saving

- The board saves automatically to IndexedDB in the browser it was made in. It does not sync between browsers or devices, and clearing site data erases it.
- Positions are stored in pixels. Items placed on a large window can end up outside the cork on a smaller one until the window is enlarged again.
- No export to an image file.

## Needs

- A current browser (Chrome, Safari, Firefox, Edge).
- Internet access for Google Fonts (Caveat, Nunito) and for pictures added by link.
