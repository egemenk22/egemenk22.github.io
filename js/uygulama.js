// Yalnizca Play surumunde: internetsiz calisma, arka planda ses kapatma, telefonun geri tusu
(function () {
  const G = window.G;
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(e => console.warn('internetsiz calisma kurulamadi', e));

  G.uygulama = () => {
    // uygulama arka plana gecince cizim durur, ses de sussun
    document.addEventListener('visibilitychange', () => { const a = G.au && G.au.ctx; if (a) document.hidden ? a.suspend() : a.resume(); });
    // geri tusu: surerken menuyu acar, menudeyken uygulamadan cikar
    let kayit = false; const b = document.body;
    new MutationObserver(() => {
      const m = b.classList.contains('menu');
      if (!m && !kayit) { kayit = true; history.pushState({ surus: 1 }, ''); } else if (m && kayit) { kayit = false; history.back(); }
    }).observe(b, { attributes: true, attributeFilter: ['class'] });
    addEventListener('popstate', () => { if (kayit) { kayit = false; if (!b.classList.contains('menu')) G.menu(true); } });
  };
})();
