// <BRAND> landing-page A/B variants — Cloudflare Worker
// Route: <LANDING_HOST>/paie*   (zone: <ZONE_DOMAIN>)
// What it does:
//   ?utm_content=g1 -> V1 悬念:  background = eu-g1.mp4, hook + CTA from V1
//   ?utm_content=g2 -> V2 情感:  background = eu-g2.mp4, hook + CTA from V2
//   ?utm_content=g3 -> V3 直给:  background = eu-g3.mp4, hook + CTA from V3
//   no utm_content (or any other value) -> origin page untouched (pass-through).
// How it works: fetches the origin HTML and rewrites it in place with
// HTMLRewriter, so everything else on the page (Pixel, legal links, the CTA
// href with its c/utm_content pass-through) is preserved byte-for-byte.
// The origin background is a <video> element: its src is swapped for the
// variant video. The hook line is injected right above the CTA button and
// the CTA text is replaced. Brand "<BRAND>" is left alone.

// ---- 1. Point this at where the 3 videos are publicly hosted ----
// Recommended: R2 in the same Cloudflare account. Create a bucket, upload
// eu-g1.mp4 / eu-g2.mp4 / eu-g3.mp4, enable public access (R2.dev subdomain
// or a custom domain), then paste the base URL here, e.g.
//   const ASSETS = 'https://<R2_PUBLIC_BASE>';
// Any public file host works as long as the 3 files keep these names.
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
    video: `${ASSETS}/eu-g1.mp4`,
    hook: ['I MADE HER PHOTO MOVE', 'THEN IT BLINKED…'],
    cta: 'Try Your Photo',
  },
  g2: {
    video: `${ASSETS}/eu-g2.mp4`,
    hook: ['SHE SMILED AGAIN', 'THIS PHOTO CAME BACK TO LIFE'],
    cta: 'Bring Your Photo To Life',
  },
  g3: {
    video: `${ASSETS}/eu-g3.mp4`,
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

// Desktop fix: the background video is 9:16 with object-fit: cover and
// object-position: center top, so on a wide screen only the TOP slice of
// the video is visible (half a face). On landscape screens show the whole
// video instead (black bars on the sides); portrait phones keep cover,
// which already fills correctly there.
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
  constructor(videoUrl) {
    this.videoUrl = videoUrl;
  }
  element(el) {
    // The origin background is a <video>. Swap its source, keep the
    // element (and its sizing) exactly where it is.
    el.setAttribute('src', this.videoUrl);
    el.setAttribute('autoplay', '');
    el.setAttribute('muted', '');
    el.setAttribute('loop', '');
    el.setAttribute('playsinline', '');
    el.removeAttribute('poster');
    // If the video loads its media from <source> children instead of src,
    // rewrite those too (handled by the source-element handler below).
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
    // el is <main>. The CTA link lives inside it; put the hook right
    // above the button.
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
    // el is the <a> inside <main> — the "Come Alive" button. Keep its
    // href (with the c/utm_content pass-through) and replace only the text.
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

    // Only GETs to the landing page are variant-eligible. Everything else
    // (other paths, POSTs, assets) goes straight to the origin.
    if (request.method !== 'GET' || !url.pathname.startsWith('/paie')) {
      return fetch(request);
    }

    const key = url.searchParams.get('utm_content');
    const variant = VARIANTS[key];
    if (!variant) return fetch(request); // no (known) utm -> origin untouched

    // Strip conditional headers so the origin always returns a full 200
    // for us to rewrite. (A 304 has no body and cannot be rewritten — a
    // stale pre-Worker cache entry would otherwise keep serving the
    // original page for that URL.)
    const originReq = new Request(request);
    originReq.headers.delete('if-none-match');
    originReq.headers.delete('if-modified-since');
    originReq.headers.delete('if-range');
    const origin = await fetch(originReq);
    const contentType = origin.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) return origin;

    const rewriter = new HTMLRewriter()
      .on('video', new SwapBackgroundVideo(variant.video))
      .on('video source', new SwapSource(variant.video))
      .on('main', new InjectHook(variant))
      .on('main a', new SwapCta(variant.cta))
      .on('head', new InjectStyle(DESKTOP_FIX_CSS));

    // Distinct URLs per variant, so edge caching stays correct per variant.
    // Mark the response so we can tell from headers that the Worker ran,
    // and keep variant pages out of caches (a cached pre-Worker copy of
    // the same URL must never win).
    const rewritten = rewriter.transform(origin);
    const headers = new Headers(rewritten.headers);
    headers.set('X-AB-Variant', key);
    headers.set('Cache-Control', 'no-store');
    return new Response(rewritten.body, { status: rewritten.status, headers });
  },
};
