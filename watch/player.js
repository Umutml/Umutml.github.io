'use strict';

// The full share link is a bearer credential. Only the opaque file ID goes to the server.
const video = document.querySelector('video');
const statusLine = document.querySelector('[role="status"]');
const heading = document.querySelector('h1');

async function showClip() {
  const match = /^#([a-f0-9]{32})\.([A-Za-z0-9_-]{43})\/([a-z0-9-]{1,64})\.mp4$/.exec(location.hash);
  if (!match) return;
  const [, id, encoded, slug] = match;
  statusLine.textContent = 'Loading video…';
  try {
    const bytes = Uint8Array.from(atob(encoded.replace(/-/g, '+').replace(/_/g, '/') + '='), c => c.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['decrypt']);
    const response = await fetch('./' + id + '.bin', {credentials:'omit', referrerPolicy:'no-referrer'});
    if (!response.ok) throw new Error();
    const payload = new Uint8Array(await response.arrayBuffer());
    // Each file has a separate key. The first 12 bytes are the IV, followed by ciphertext and tag.
    const clear = await crypto.subtle.decrypt({
      name:'AES-GCM', iv:payload.subarray(0,12), additionalData:new TextEncoder().encode(slug)
    }, key, payload.subarray(12));
    const title = slug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    heading.textContent = title;
    document.title = title + ' · Umut Muslihoğlu';
    video.setAttribute('aria-label', title + ' gameplay');
    video.onerror = () => {
      statusLine.hidden = false;
      statusLine.textContent = 'This browser could not play the video. Open the link in a different browser.';
    };
    video.src = URL.createObjectURL(new Blob([clear], {type:'video/mp4'}));
    statusLine.hidden = true;
    video.hidden = false;
    video.play().catch(() => { /* The native play button is available if autoplay is blocked. */ });
  } catch {
    statusLine.textContent = 'This video could not be opened. Check your connection and use the complete link from the PDF.';
  }
}

window.addEventListener('hashchange', () => location.reload());
showClip();
