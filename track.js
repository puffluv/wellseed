'use strict';

// Meta Pixel, WhatsApp buttons and Aigul's videos. Settings live in config.js.
(() => {
  const cfg = window.WELLSEED_CONFIG || {};
  const body = document.body;
  const page = body.dataset.page || 'home';

  // ---- Meta Pixel
  let pixel = false;
  const pixelId = String(cfg.metaPixelId || '').trim();
  if (/^\d{8,20}$/.test(pixelId)) {
    /* eslint-disable */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq('init', pixelId);
    window.fbq('track', 'PageView');
    pixel = true;
  }
  function track(name, params, custom) {
    if (!pixel) return;
    window.fbq(custom ? 'trackCustom' : 'track', name, params || {});
  }

  if (page === 'product') {
    track('ViewContent', {
      content_type: 'product',
      content_ids: [body.dataset.product],
      content_name: body.dataset.productName,
      content_category: body.dataset.systems
    });
  } else if (page === 'system') {
    track('ViewContent', {
      content_type: 'product_group',
      content_ids: [body.dataset.system],
      content_name: body.dataset.systemName,
      content_category: body.dataset.system
    });
  }

  // ---- WhatsApp: the number can be changed in config.js without rebuilding the pages.
  const number = String(cfg.whatsapp || '').replace(/\D/g, '');
  document.querySelectorAll('a[data-wa]').forEach(link => {
    if (number) {
      try {
        const url = new URL(link.href);
        link.href = 'https://wa.me/' + number + url.search;
      } catch {}
    }
    link.addEventListener('click', () => {
      track('Contact', {
        content_name: body.dataset.productName || body.dataset.systemName || 'WELLSEED',
        content_category: page,
        placement: link.dataset.wa
      });
    });
  });

  // ---- Videos
  const videos = cfg.videos || {};
  document.querySelectorAll('[data-video]').forEach(frame => {
    const src = String(videos[frame.dataset.video] || '').trim();
    if (!src) return;
    const title = frame.dataset.title || 'Видео';

    const ig = src.match(/instagram\.com\/(?:[\w.]+\/)?(reels?|p|tv)\/([\w-]+)/i);
    if (ig) {
      const kind = ig[1].toLowerCase() === 'p' ? 'p' : ig[1].toLowerCase() === 'tv' ? 'tv' : 'reel';
      const iframe = document.createElement('iframe');
      iframe.src = 'https://www.instagram.com/' + kind + '/' + ig[2] + '/embed/';
      iframe.title = title;
      iframe.loading = 'lazy';
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      iframe.setAttribute('allowfullscreen', '');
      iframe.setAttribute('scrolling', 'no');
      frame.replaceChildren(iframe);
      frame.classList.add('has-embed', 'is-instagram');
      const fit = () => { iframe.style.height = Math.round(frame.clientWidth * 16 / 9 + 190) + 'px'; };
      fit();
      window.addEventListener('resize', fit, {passive: true});
      // Instagram reports the real height of its embed.
      window.addEventListener('message', event => {
        if (event.source !== iframe.contentWindow) return;
        try {
          if (!/(^|\.)instagram\.com$/.test(new URL(event.origin).hostname)) return;
          const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
          if (data && data.type === 'MEASURE' && data.details && data.details.height) {
            iframe.style.height = data.details.height + 'px';
            window.removeEventListener('resize', fit);
          }
        } catch {}
      });
      frame.addEventListener('pointerdown', () => track('VideoOpen', {content_name: body.dataset.productName}, true), {once: true});
      return;
    }

    if (/\.(mp4|webm|mov)(\?.*)?$/i.test(src)) {
      const video = document.createElement('video');
      video.src = src;
      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.setAttribute('aria-label', title);
      frame.replaceChildren(video);
      frame.classList.add('has-embed');
      const name = body.dataset.productName;
      let half = false;
      video.addEventListener('play', () => track('VideoPlay', {content_name: name}, true), {once: true});
      video.addEventListener('timeupdate', () => {
        if (!half && video.duration && video.currentTime / video.duration >= .5) {
          half = true;
          track('VideoHalf', {content_name: name}, true);
        }
      });
      video.addEventListener('ended', () => track('VideoComplete', {content_name: name}, true), {once: true});
    }
  });
})();
