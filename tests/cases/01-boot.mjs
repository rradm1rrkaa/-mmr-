import { serve } from '../server.mjs';

export default {
  async 'титул открывается без ошибок и весит меньше 3 МБ'({ page, check, note }) {
    const site = await serve(), p = await page(`${site.url}?test=1&fresh=1`, {});
    await p.until(() => window.mmr?.app.ready, 20000);
    const mb = site.sent.bytes / 1048576;
    check(await p.eval(() => mmr.app.name === 'title' && !!document.querySelector('.title .modes')), 'титул не показан');
    await p.eval(() => { mmr.step(120); mmr.draw(); });
    check(mb < 3, `до титула загружено ${mb.toFixed(2)} МБ`);
    site.server.close();
    note(`до титула ${mb.toFixed(2)} МБ`);
  },
  async 'пропавший файл показывает понятную ошибку и кнопку'({ check, page }) {
    const site = await serve(); // its own server: other tests run at the same time
    site.broken.add('teacher/idle.png');
    const p = await page(`${site.url}?test=1&fresh=1&broken`, {});
    p.allowErrors = true;
    await p.until(() => /Повторить/.test(document.getElementById('boot').textContent), 15000);
    check(await p.eval(() => /teacher\/idle\.png/.test(document.getElementById('boot').textContent)), 'не назван файл');
    site.server.close();
  },
  async 'сохранение переживает перезапуск, испорченное не ломает игру'({ open, check }) {
    const p = await open({ title: 1 });
    await p.eval(() => { const s = mmr.save(); s.gifts = 777; s.heroes.naruto = 1; mmr.flush(); });
    check(await p.eval(() => Object.keys(localStorage).every(k => k.startsWith('-mmr-'))), 'ключи без имени репозитория');
    const q = await open({ fresh: false, title: 1 });
    check(await q.eval(() => mmr.save().gifts === 777 && mmr.save().heroes.naruto === 1), 'сохранение не прочитано');
    await q.eval(() => { for (const k of Object.keys(localStorage)) localStorage.setItem(k, '{"gifts":"много","heroes":[],"settings":7}');
      });
    const r = await open({ fresh: false, title: 1 });
    check(await r.eval(() => Number.isFinite(mmr.save().gifts) && mmr.app.name === 'title'), 'испорченное сохранение сломало запуск');
  },
};
