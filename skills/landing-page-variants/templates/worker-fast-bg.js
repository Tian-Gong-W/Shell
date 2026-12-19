// <BRAND> landing-page A/B variants — FAST-BACKGROUND version (draft, NOT deployed)
// Based on worker.js (live, route <LANDING_HOST>/paie*), with only the
// background-video handling changed to fix the slow first paint:
//   - background videos are the light re-encodes eu-g1-bg.mp4 / eu-g2-bg.mp4 /
//     eu-g3-bg.mp4 (720x1280, no audio, ~0.6/1.0/0.8 MB vs 3.3/4.8/3.9 MB)
//   - each variant now SETS a poster frame (eu-gX-poster.jpg, ~100 KB, 2s frame)
//     instead of stripping it, so the first paint shows the face, not black.
// The live worker.js removes the poster (removeAttribute('poster')) while
// serving a 5.3–7.7 Mbps video — that combination is why g2/g3 opened to a
// black screen for a few seconds. moov is already at the front of the
// originals, so faststart was not the cause.
// Everything else is identical to worker.js: hooks, CTAs, desktop
// full-face fix, no-store, X-AB-Variant. Ad creatives (eu-g1/2/3.mp4) and
// EU-PhotoAnim-import-clean.xlsx are untouched.

const ASSETS = 'https://<R2_PUBLIC_BASE>';

// ---- Pixel swap (2026-12-02, user decision: replace with <BRAND_B>'s) ----
// The pages' config.js ships the client's pixel <PIXEL_ID_OLD>, which
// nobody uses any more; the user's ads optimize Purchase on <BRAND_B>'s
// <PIXEL_ID_ALT>, which the pages never fire. Rewrite the pixel ID in
// config.js at the edge so PageView (landing page) and Purchase (app) go
// to the <BRAND_B> pixel. The pixel ID lives ONLY in config.js on both
// hosts (verified: neither HTML hardcodes it), so this one rewrite covers
// the whole funnel. Requires the Worker route to also cover
// <APP_HOST>/config.js (in addition to <LANDING_HOST>/paie*).
const OLD_PIXEL = '<PIXEL_ID_OLD>';
const NEW_PIXEL = '<PIXEL_ID_NEW>';

const VARIANTS = {
  g1: {
    video: `${ASSETS}/eu-g1-bg.mp4`,
    poster: `${ASSETS}/eu-g1-poster.jpg`,
    hook: ['I MADE HER PHOTO MOVE', 'THEN IT BLINKED…'],
    cta: 'Try Your Photo',
  },
  g2: {
    video: `${ASSETS}/eu-g2-bg.mp4`,
    poster: `${ASSETS}/eu-g2-poster.jpg`,
    hook: ['SHE SMILED AGAIN', 'THIS PHOTO CAME BACK TO LIFE'],
    cta: 'Bring Your Photo To Life',
  },
  g3: {
    video: `${ASSETS}/eu-g3-bg.mp4`,
    poster: `${ASSETS}/eu-g3-poster.jpg`,
    hook: ['ANY PHOTO. 10 SECONDS. MOVING.', 'UPLOAD → BLINK → SMILE'],
    cta: 'Try It In Seconds',
  },
};

const HOOK_STYLE =
  'text-align:center;color:#fff;font-family:Arial,Helvetica,sans-serif;' +
  'font-weight:800;font-size:22px;line-height:1.25;letter-spacing:.5px;' +
  'text-shadow:0 2px 12px rgba(0,0,0,.85),0 0 2px rgba(0,0,0,.9);' +
  'margin:0 18px 14px;padding:0;position:relative;z-index:2;';
const HOOK_SUB_STYLE =
  'display:block;font-size:16px;font-weight:700;opacity:.95;margin-top:4px;';

const DESKTOP_FIX_CSS =
  '@media (min-aspect-ratio: 1/1) {' +
  '.bg-video{object-fit:contain !important;background:#000 !important;}' +
  '}';

class InjectStyle {
  constructor(css) {
    this.css = css;
  }
  element(el) {
    el.append(`<style>${this.css}</style>`, { html: true });
  }
}

class SwapBackgroundVideo {
  constructor(variant) {
    this.variant = variant;
  }
  element(el) {
    el.setAttribute('src', this.variant.video);
    el.setAttribute('poster', this.variant.poster);
    el.setAttribute('preload', 'auto');
    el.setAttribute('autoplay', '');
    el.setAttribute('muted', '');
    el.setAttribute('loop', '');
    el.setAttribute('playsinline', '');
  }
}

class SwapSource {
  constructor(videoUrl) {
    this.videoUrl = videoUrl;
  }
  element(el) {
    el.setAttribute('src', this.videoUrl);
  }
}

class InjectHook {
  constructor(variant) {
    this.variant = variant;
  }
  element(el) {
    const [line1, line2] = this.variant.hook;
    el.prepend(
      `<div class="ab-hook" style="${HOOK_STYLE}">${line1}<span style="${HOOK_SUB_STYLE}">${line2}</span></div>`,
      { html: true },
    );
  }
}

class SwapCta {
  constructor(cta) {
    this.cta = cta;
  }
  element(el) {
    el.setInnerContent(this.cta);
  }
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    // Pixel swap: config.js on either host — landing page (/paie/config.js)
    // and app (/config.js). Replace the pixel ID in the JS text; everything
    // else passes through untouched. no-store so no stale (old-pixel) copy
    // can linger at the edge.
    if (
      request.method === 'GET' &&
      ((url.hostname === '<LANDING_HOST>' && url.pathname === '/paie/config.js') ||
        (url.hostname === '<APP_HOST>' && url.pathname === '/config.js'))
    ) {
      const originReq = new Request(request);
      originReq.headers.delete('if-none-match');
      originReq.headers.delete('if-modified-since');
      originReq.headers.delete('if-range');
      const origin = await fetch(originReq);
      const text = await origin.text();
      const swapped = text.split(OLD_PIXEL).join(NEW_PIXEL);
      const headers = new Headers(origin.headers);
      headers.set('Cache-Control', 'no-store');
      headers.set('X-Pixel-Swap', 'ruyera');
      return new Response(swapped, { status: origin.status, headers });
    }

    if (request.method !== 'GET' || !url.pathname.startsWith('/paie')) {
      return fetch(request);
    }

    const key = url.searchParams.get('utm_content');
    const variant = VARIANTS[key];
    if (!variant) return fetch(request);

    const originReq = new Request(request);
    originReq.headers.delete('if-none-match');
    originReq.headers.delete('if-modified-since');
    originReq.headers.delete('if-range');
    const origin = await fetch(originReq);
    const contentType = origin.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) return origin;

    const rewriter = new HTMLRewriter()
      .on('video', new SwapBackgroundVideo(variant))
      .on('video source', new SwapSource(variant.video))
      .on('main', new InjectHook(variant))
      .on('main a', new SwapCta(variant.cta))
      .on('head', new InjectStyle(DESKTOP_FIX_CSS));

    const rewritten = rewriter.transform(origin);
    const headers = new Headers(rewritten.headers);
    headers.set('X-AB-Variant', key);
    headers.set('Cache-Control', 'no-store');
    return new Response(rewritten.body, { status: rewritten.status, headers });
  },
};
