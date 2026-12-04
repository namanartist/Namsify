// Runs only in standalone public documents; the player and login use a separate entry.
const publicPage = document.currentScript;
if (publicPage?.dataset.chips === 'true' && location.origin === publicPage.dataset.origin &&
    ['/', '/index.html', '/listening-guide.html'].includes(location.pathname) && navigator.onLine) {
  const client = document.querySelector('meta[name="google-adsense-account"]')?.content;
  if (/^ca-pub-\d{16}$/.test(client || '')) {
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + client;
    document.head.append(script);
  }
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(error => console.warn('Offline launch unavailable', error));
  });
}
