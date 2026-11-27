/* Alineado NB1 · PWA: activa el modo sin conexión solo cuando se sirve por http(s) en su propia pestaña (no en WebView con file:// ni dentro de otra página) */
(function(){try{if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&window.top===window.self)navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}})();
