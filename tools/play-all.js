// Plays every level in all three modes, in a real browser. For development only.
// With the dev server running, open http://127.0.0.1:5199/?all and paste this into the console.
// It saves scores as it goes, so use an address you don't play on.
(async () => {
  const nap = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (q) => document.querySelector(q);
  const out = (window.report = { done: 0, bad: [] });
  addEventListener('error', (e) => out.bad.push(`error: ${e.message} (${game().level})`));
  const only = window.only;
  for (const l of LEVELS.filter((x) => !only || only.includes(x.branch) || only.includes(x.id))) {
    for (const mode of ['drag', 'tweak', 'solve']) {
      if ($('#app').dataset.screen === 'play') $('#to-map').click();
      $(`[data-id="${l.id}"]`).click();
      $(`[data-mode="${mode}"]`).click();
      const { answer } = game().puzzle;
      const say = (m) => out.bad.push(`${l.id} ${mode}: ${m} [${JSON.stringify(game().vals)}] ${$('#note')?.textContent}`);
      const go = async () => {
        $('.actions .primary').click();
        for (let i = 0; i < 200 && game().busy; i++) stage.tick(i < 3 ? 0.05 : 0.6);
        stage.tick(0.05);
      };
      if (mode === 'solve') {
        for (const b of document.querySelectorAll('[data-pick]')) { if (!b.isConnected) break; b.click(); }
        const fill = (extra) => document.querySelectorAll('[data-in]').forEach((f) => { f.value = String(answer[f.dataset.in] + extra); f.dispatchEvent(new Event('input', { bubbles: true })); });
        if (document.querySelectorAll('[data-in]').length !== l.free.length) say('wrong number of boxes');
        fill(0);
      } else {
        await go();
        if (!$('#note').classList.contains('miss')) say('the opening numbers did not miss');
        setVals(answer);
      }
      await go();
      if (!$('#note').classList.contains('hit')) say('the answer did not win');
      else if ($('.numbers em:not(.met)')) say('won, but a line still says what it needs');
      else if (mode === 'tweak' && !$('#note').textContent.includes('yellow line')) say('no line bonus');
      if ($('#panel').scrollHeight > $('#panel').clientHeight + 4) out.tall = [...(out.tall ?? []), `${l.id} ${mode} ${$('#panel').scrollHeight}`];
      out.done++;
      await nap(0);
    }
  }
  out.finished = true;
})();
