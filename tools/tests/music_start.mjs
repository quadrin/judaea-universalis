// Run against a local server, e.g. JU_CHROMIUM=/usr/bin/chromium node tools/tests/music_start.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire((process.env.JU_PW_DIR || '/tmp') + '/')('playwright');
const browser = await chromium.launch({ executablePath: process.env.JU_CHROMIUM });
try {
  for (const [choice, side] of [['auto', 'attackers'], ['shuffle', 'defenders'], ['well', 'attackers'], ['mi-ymalel', 'attackers'],
    ['maoz-tzur', 'defenders'], ['auto', null]]) {
    const page = await browser.newPage();
    await page.goto((process.env.JU_URL || 'http://localhost:8613') + '/js/ui/sound.js');
    await page.evaluate(async choice => {
      // The game normally fetches recordings relative to index.html.
      const base = document.createElement('base');
      base.href = '/';
      document.head.append(base);
      const { initSound } = await import('/js/ui/sound.js');
      const { setSetting } = await import('/js/ui/settings.js');
      setSetting('song', choice);
      initSound({ on() {} }, () => window.game);
    }, choice);
    await page.mouse.click(10, 10);
    await page.waitForFunction(() => window._sound.music.state().now > 0.5);
    await page.evaluate(side => {
      window.game = { paused: true, bookmarkId: '66ce', date: { y: 66 }, playerTag: 'A',
        tags: { A: { alive: true, atWarWith: [] }, B: { alive: true }, C: { alive: true } },
        wars: [{ attackers: [side === 'attackers' ? 'A' : 'B'], defenders: [side === 'defenders' ? 'A' : 'C'] }] };
    }, side);
    await page.waitForFunction(() => window._sound.music.state().song?.at > 0.2 && window._sound.music.meter() > -60,
      null, { timeout: side ? 3000 : 8000 });
    const state = await page.evaluate(() => window._sound.music.state());
    assert.equal(state.mood, side ? 'war' : 'peace');
    assert.equal(state.song.war, !!side);
    assert.equal(state.scoreOn, false);
    if (choice === 'mi-ymalel') assert.equal(state.song.id, choice);
    if (choice === 'well') assert.equal(state.song.id, 'well-war');
    console.log(choice, side, state.song.id, state.now);
    await page.close();
  }
} finally { await browser.close(); }
