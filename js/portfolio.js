'use strict';

// Video keys stay stable when articles move. Galleries have separate navigation.
const local = (title, file, poster, description, portrait = false) =>
  ({ title, file: 'media/' + file + '.mp4', poster: 'media/' + poster + '.webp', description, portrait });
const youtube = (title, id) => ({ title, id, description: 'If the player is unavailable, open this video on YouTube.' });
const films = {
  grow: local('Grow Manor', 'grow-manor-gameplay-1080', 'gm-worker', 'A greenhouse worker, harvest, phone orders and a trip across town. Police arrive at dusk. The manor lights up at night.'),
  short: local('Grow Manor · Short cut', 'grow-manor-gameplay', 'gm-garage', 'From the first garage to a greenhouse, a scooter delivery, a police raid and the manor.'),
  juger: local('Juger Rick','juger-rick','juger-rick','Rick dodges shots, changes weapons and refuels in midair across three stages.'),
  pops: local('Connect the Pops','connect-the-pops','connect-the-pops','Chains of matching pearls clear rows and columns across three reefs.',true),
  sumo: local('Sumo Fight','sumo-fight','sumo-fight','One player faces seven local bots. A dash from behind doubles the knockback.',true),
  heroes: youtube('No Surrender Heroes', '39Z9xFfhqWQ'),
  zombie: youtube('Zombie Survival Apocalyptic', 'TGd-jZM_Trw'),
  war: youtube('NS The War', 'hFh32XwrhJg'),
  first: local('Clash Card Battler · Day one','clash-1','clash-1','The first units cross the test board after a player spends mana.',true),
  last: local('Clash Card Battler · Final day','clash-2','clash-2','Two clients see the same units fight across two bridges.'),
  clash: youtube('Clash Card Battler','hEWqoCLH-uQ'),
  city: local('City Jam','city-puzzle','city-puzzle','Pick objects from the city to clear three matching pieces from the tray.',true),
  lidre: local('Lidre','tower-defence','tower-defence','An archer defends the tower as waves of enemies close in.',true),
};

const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const featured = [
  ['grow', '#grow-manor', 'Building Grow Manor in Unity 6', '00:42'],
  ['juger', '#juger', 'Juger Rick', '00:28'],
  ['heroes', '#heroes', 'No Surrender Heroes', 'Trailer'],
  ['zombie', '#zombie', 'Zombie Survival Apocalyptic', 'Gameplay'],
  ['pops', '#pops', 'Connect the Pops', '00:19'],
  ['sumo', '#sumo', 'Sumo Fight', '00:21']
];
let feature = 0;
all('[data-step]').forEach(button => button.addEventListener('click', () => {
  feature = (feature + Number(button.dataset.step) + featured.length) % featured.length;
  const [key, hash, text, duration] = featured[feature];
  const film = films[key];
  const screen = $('.lcd');
  screen.dataset.open = key;
  screen.classList.toggle('vertical', !!film.portrait);
  $('.lcd img').removeAttribute('srcset');
  $('.lcd img').src = film.poster?.replace('media/gm-worker.webp', 'img/preview/gameplay.webp') || $(hash + ' img').src;
  $('.screen-caption b').textContent = film.title;
  $('.screen-caption span').textContent = duration;
  $('.selector a').href = hash;
  $('.selector a').textContent = text;
}));

const dialog = $('dialog');
const stage = $('.stage');
const external = $('#external');
let items = [];
let index = 0;
let opener;
function clearStage() {
  const old = stage.querySelector('video');
  if (old) {
    old.pause();
    old.removeAttribute('src');
    old.load();
  }
  stage.replaceChildren();
}
function show(delta) {
  clearStage();
  index = (index + delta + items.length) % items.length;
  const item = items[index];
  $('#media-name').textContent = item.title;
  $('#description').textContent = item.description;
  $('#count').textContent = (index + 1) + ' / ' + items.length;
  dialog.classList.toggle('portrait', !!item.portrait);
  external.hidden = !item.id;
  external.removeAttribute('href');
  if (item.id) {
    const frame = document.createElement('iframe');
    frame.title = item.title;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    frame.allowFullscreen = true;
    frame.src = 'https://www.youtube-nocookie.com/embed/' + item.id + '?autoplay=1&rel=0';
    external.href = 'https://www.youtube.com/watch?v=' + item.id;
    stage.append(frame);
  } else if (item.file) {
    const video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'none';
    video.poster = item.poster;
    video.src = item.file;
    video.setAttribute('aria-label',item.title);
    video.setAttribute('aria-describedby','description');
    video.onerror = () => {
      if (!video.isConnected) return;
      const direct = document.createElement('a');
      direct.href = item.file;
      direct.textContent = 'Open the MP4 directly';
      $('#description').replaceChildren('Playback failed. ', direct);
    };
    stage.append(video);
    video.play().catch(() => { /* Native controls remain available if autoplay is blocked. */ });
  } else {
    const image = new Image();
    image.alt = item.description;
    image.src = item.src;
    stage.append(image);
  }
}
all('[data-open], [data-gallery]').forEach(el => {
  el.setAttribute('aria-haspopup','dialog');
  el.addEventListener('click', event => {
    event.preventDefault();
    opener = el;
    if (el.dataset.gallery) {
      const group = all('[data-gallery]').filter(btn => btn.dataset.gallery === el.dataset.gallery);
      index = group.indexOf(el);
      items = group.map(btn => ({
        src: btn.dataset.full,
        title: btn.querySelector('span').textContent,
        description: btn.dataset.caption
      }));
    } else {
      items = Object.values(films);
      index = items.indexOf(films[el.dataset.open]);
    }
    dialog.showModal();
    show(0);
  });
});
$('.close').onclick = () => dialog.close();
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  clearStage();
  opener?.focus({preventScroll:true});
});
dialog.addEventListener('keydown', event => {
  if (event.target.closest('video,iframe') || event.altKey || event.ctrlKey || event.metaKey) return;
  if (['ArrowLeft','ArrowRight'].includes(event.key)) {
    event.preventDefault();
    const leavingLink = document.activeElement === external;
    show(event.key === 'ArrowRight' ? 1 : -1);
    if (leavingLink && external.hidden) $('.close').focus();
  }
});
all('[data-move]').forEach(button => button.onclick = () => show(Number(button.dataset.move)));

const rail = $('.rail');
const [left, right] = all('[data-shift]');
function updateRail() {
  const atStart = rail.scrollLeft <= 1;
  const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
  if (left.disabled !== atStart) left.disabled = atStart;
  if (right.disabled !== atEnd) right.disabled = atEnd;
}
for (const button of [left, right]) {
  button.onclick = () => {
    const step = rail.children[1].offsetLeft - rail.children[0].offsetLeft;
    rail.scrollBy({left: Number(button.dataset.shift) * step * Math.floor(rail.clientWidth / step + .1),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  };
}
rail.addEventListener('scroll', updateRail,{passive:true});
new ResizeObserver(updateRail).observe(rail);

function revealTarget() {
  const target = document.getElementById(location.hash.slice(1));
  const details = target?.closest('details');
  if (details && !details.open) {
    details.open = true;
    target.scrollIntoView();
  }
}
window.addEventListener('hashchange',revealTarget);
revealTarget();

const nav = all('nav a').sort((a,b) =>
  $(a.hash).compareDocumentPosition($(b.hash)) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
function updateNavigation() {
  const current = nav.filter(a => $(a.hash).getBoundingClientRect().top < innerHeight * .4).pop();
  const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  for (const link of nav) {
    const active = bottom ? link.hash === '#contact' : link === current ||
      (link.hash === '#project' && current?.closest('.heading'));
    if (active && !link.hasAttribute('aria-current')) link.setAttribute('aria-current', 'location');
    if (!active) link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll',updateNavigation,{passive:true});
new ResizeObserver(updateNavigation).observe(document.body);

const toggle = $('.toggle');
function setMenu(open) { toggle.setAttribute('aria-expanded', String(open)); }
toggle.onclick = () => setMenu(toggle.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', e => {
  if (!toggle.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    toggle.focus();
  }
});
$('.menu').addEventListener('focusout', e => {
  if (!$('.menu').contains(e.relatedTarget)) setMenu(false);
});

let notification;
all('.share').forEach(a => {
  a.addEventListener('click', async e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const toast = $('.toast');
    try {
      await navigator.clipboard.writeText(a.href);
      toast.textContent = 'Project link copied';
    } catch {
      toast.textContent = a.href;
    }
    clearTimeout(notification);
    notification = setTimeout(() => { toast.textContent = ''; }, 4000);
  });
});
