// ══ CURSOR ══
const cursor = document.getElementById('cursor');
const trail = document.getElementById('cursor-trail');
let tx = 0, ty = 0;
document.addEventListener('mousemove', e => {
  tx = e.clientX;
  ty = e.clientY;
  cursor.style.left = e.clientX + 'px'; cursor.style.top = e.clientY + 'px';
  setTimeout(() => { trail.style.left = e.clientX + 'px'; trail.style.top = e.clientY + 'px'; }, 80);
});
document.addEventListener('mousedown', () => { cursor.style.transform = 'translate(-50%,-50%) scale(0.5)'; });
document.addEventListener('mouseup', () => { cursor.style.transform = 'translate(-50%,-50%) scale(1)'; });

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

// ══ ADMIN CONFIG ══
const ADMIN_CONFIG_KEY = 'batchAdminConfig';
const MEDIA_OVERRIDES_KEY = 'batchMediaOverrides';

function readStoredJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function getAdminConfig() {
  const cfg = readStoredJson(ADMIN_CONFIG_KEY, {});
  return {
    showCoverFlow: cfg.showCoverFlow !== false,
    showFloating: cfg.showFloating !== false
  };
}

function updateAdminConfig(patch) {
  const prev = getAdminConfig();
  const next = { ...prev, ...patch };
  try {
    localStorage.setItem(ADMIN_CONFIG_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors and keep UI responsive.
  }
}

function initFarewellFloats() {
  const layer = document.querySelector('.farewell-float-layer');
  if (!layer) return;

  const cfg = getAdminConfig();
  if (!cfg.showFloating) {
    layer.style.display = 'none';
    return;
  }

  const phrases = [
    'GRAD DAY', 'WE MADE IT', 'LAST BELL', 'NOSTALGIA',
    'HOSTEL NIGHTS', 'CHAPTER END', 'REUNION SOON'
  ];

  phrases.forEach((text) => {
    const chip = document.createElement('span');
    chip.className = 'farewell-float';
    chip.textContent = text;
    layer.appendChild(chip);
  });

  const floats = Array.from(layer.querySelectorAll('.farewell-float'));
  const placed = [];
  const minDistance = window.innerWidth < 768 ? 92 : 132;

  floats.forEach((el) => {
    let leftPct = randomBetween(3, 91);
    let topPct = randomBetween(8, 90);
    let x = (window.innerWidth * leftPct) / 100;
    let y = (window.innerHeight * topPct) / 100;

    for (let i = 0; i < 80; i++) {
      leftPct = randomBetween(3, 91);
      topPct = randomBetween(8, 90);
      x = (window.innerWidth * leftPct) / 100;
      y = (window.innerHeight * topPct) / 100;

      const tooClose = placed.some((p) => Math.hypot(p.x - x, p.y - y) < minDistance);
      if (!tooClose) break;
    }

    placed.push({ x, y });
    el.style.left = `${leftPct}%`;
    el.style.top = `${topPct}%`;
    el.style.animationDelay = `${randomBetween(0, 4)}s`;
    el.style.animationDuration = `${randomBetween(7, 12)}s`;
    el.style.opacity = `${randomBetween(0.35, 0.68)}`;
  });

  // Cache float centers to prevent layout thrashing
  const floatsData = floats.map(el => {
    const r = el.getBoundingClientRect();
    return { el, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  });

  function applyCursorCollision() {
    for (const data of floatsData) {
      const { el, cx, cy } = data;
      const dx = cx - tx;
      const dy = cy - ty;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const radius = 140;

      if (dist < radius && dist > 0.001) {
        const force = (radius - dist) / radius;
        const push = force * 30;
        const nx = dx / dist;
        const ny = dy / dist;
        const ox = clamp(nx * push, -26, 26);
        const oy = clamp(ny * push, -26, 26);
        el.style.transform = `translate(${ox}px, ${oy}px) scale(${1 + force * 0.1})`;
        if (!el.classList.contains('near-cursor')) el.classList.add('near-cursor');
      } else {
        el.style.transform = '';
        if (el.classList.contains('near-cursor')) el.classList.remove('near-cursor');
      }
    }

    requestAnimationFrame(applyCursorCollision);
  }

  requestAnimationFrame(applyCursorCollision);
}

// ══ STARFIELD ══
const canvas = document.getElementById('stars');
const ctx = canvas.getContext('2d');
let stars = [];
function initStars() {
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  stars = [];
  for (let i = 0; i < 200; i++) stars.push({
    x: Math.random() * canvas.width, y: Math.random() * canvas.height,
    r: Math.random() * 1.5 + 0.3, a: Math.random(), speed: Math.random() * 0.3 + 0.1, da: (Math.random() - 0.5) * 0.01
  });
}
function drawStars() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  stars.forEach(s => {
    s.a += s.da; if (s.a < 0 || s.a > 1) s.da *= -1;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(201,168,76,${s.a * 0.8})`; ctx.fill();
  });
  requestAnimationFrame(drawStars);
}
initStars(); drawStars();
window.addEventListener('resize', initStars);

// ══ NAV SCROLL ══
window.addEventListener('scroll', () => {
  document.getElementById('nav').classList.toggle('scrolled', window.scrollY > 60);
});

// ══ REVEAL ON SCROLL ══
const obs = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.1 });
document.querySelectorAll('.reveal').forEach(el => obs.observe(el));

function setActive(a) { document.querySelectorAll('.nav-links a').forEach(l => l.classList.remove('active')); a.classList.add('active'); }

function startJourney() {
  const targetId = document.body.classList.contains('hide-coverflow') ? 'journey' : 'video-highlight';
  const target = document.getElementById(targetId);
  if (target) target.scrollIntoView({ behavior: 'smooth' });
}

function applyCoverFlowVisibility(isVisible) {
  document.body.classList.toggle('hide-coverflow', !isVisible);
  updateAdminConfig({ showCoverFlow: isVisible });

  if (!isVisible) {
    clearCoverFlowAutoAdvance();
    pauseCoverFlowVideos();
    return;
  }

  renderCoverFlow();
}

function initCoverFlowToggle() {
  const toggle = document.getElementById('toggle-coverflow');
  if (!toggle) return;

  const cfg = getAdminConfig();
  toggle.checked = cfg.showCoverFlow;

  toggle.addEventListener('change', () => {
    applyCoverFlowVisibility(toggle.checked);
  });

  applyCoverFlowVisibility(toggle.checked);
}

const archiveGrid = document.getElementById('archive-grid');
if (archiveGrid) {
  const VAULT_MANIFEST_URL = 'media/vault/manifest.json';
  const VAULT_MEDIA_ROOT = 'media/vault/';
  const lightbox = document.createElement('div');
  lightbox.className = 'vault-lightbox';
  lightbox.setAttribute('aria-hidden', 'true');
  lightbox.innerHTML = `
    <button type="button" class="vault-lightbox-close" aria-label="Close media view">Close</button>
    <div class="vault-lightbox-content"></div>
  `;
  document.body.appendChild(lightbox);

  const lightboxContent = lightbox.querySelector('.vault-lightbox-content');
  const lightboxClose = lightbox.querySelector('.vault-lightbox-close');

  const closeVaultLightbox = () => {
    const activeVideo = lightboxContent.querySelector('video');
    if (activeVideo) activeVideo.pause();
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    lightboxContent.innerHTML = '';
  };

  const openVaultLightbox = (src, video) => {
    lightboxContent.innerHTML = '';
    const media = document.createElement(video ? 'video' : 'img');
    media.src = src;
    media.className = 'vault-lightbox-media';
    media.alt = '';

    if (video) {
      media.controls = true;
      media.playsInline = true;
      media.preload = 'metadata';
      media.autoplay = false;
      media.muted = false;
      media.loop = false;
    }

    lightboxContent.appendChild(media);
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
  };

  lightboxClose.addEventListener('click', closeVaultLightbox);
  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox) closeVaultLightbox();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && lightbox.classList.contains('open')) {
      closeVaultLightbox();
    }
  });

  const isVideoFile = (src) => /\.(mp4|mov|webm|m4v|ogv|ogg)$/i.test(src);

  const resolveVaultSrc = (entry) => {
    if (!entry) return '';
    if (typeof entry === 'string') {
      return entry.startsWith(VAULT_MEDIA_ROOT) ? entry : `${VAULT_MEDIA_ROOT}${entry}`;
    }
    if (typeof entry.src === 'string') {
      return entry.src.startsWith(VAULT_MEDIA_ROOT) ? entry.src : `${VAULT_MEDIA_ROOT}${entry.src}`;
    }
    return '';
  };

  const getOrientation = (width, height) => {
    if (!width || !height) return 'square';
    const ratio = width / height;
    if (ratio > 1.12) return 'landscape';
    if (ratio < 0.89) return 'portrait';
    return 'square';
  };

  const readMediaDimensions = (src, video) => new Promise((resolve) => {
    if (video) {
      const probe = document.createElement('video');
      probe.preload = 'metadata';
      probe.muted = true;
      probe.playsInline = true;
      probe.addEventListener('loadedmetadata', () => {
        resolve({ width: probe.videoWidth, height: probe.videoHeight });
        probe.remove();
      }, { once: true });
      probe.addEventListener('error', () => resolve({ width: 1, height: 1 }), { once: true });
      probe.src = src;
      return;
    }

    const probe = new Image();
    probe.addEventListener('load', () => resolve({ width: probe.naturalWidth, height: probe.naturalHeight }), { once: true });
    probe.addEventListener('error', () => resolve({ width: 1, height: 1 }), { once: true });
    probe.src = src;
  });

  const createVaultCard = async (entry, index) => {
    const src = resolveVaultSrc(entry);
    if (!src) return null;

    const video = isVideoFile(src);
    const { width, height } = await readMediaDimensions(src, video);
    const orientation = getOrientation(width, height);

    const card = document.createElement('article');
    card.className = `archive-item vault-item vault-${orientation}`;
    card.style.animationDelay = `${(index % 12) * 0.05}s`;
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', 'Open media');

    const mediaFrame = document.createElement('div');
    mediaFrame.className = 'vault-frame';

    if (video) {
      const videoPlaceholder = document.createElement('div');
      videoPlaceholder.className = 'vault-video-placeholder';
      videoPlaceholder.innerHTML = `
        <span class="vault-video-pill">Video</span>
        <span class="vault-video-icon">▶</span>
      `;
      mediaFrame.appendChild(videoPlaceholder);
    } else {
      const media = document.createElement('img');
      media.src = src;
      media.loading = index < 8 ? 'eager' : 'lazy';
      media.decoding = 'async';
      media.alt = '';
      mediaFrame.appendChild(media);
    }

    card.addEventListener('click', () => openVaultLightbox(src, video));
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openVaultLightbox(src, video);
      }
    });

    card.appendChild(mediaFrame);
    return card;
  };

  (async () => {
    try {
      const response = await fetch(VAULT_MANIFEST_URL, { cache: 'no-store' });
      if (!response.ok) throw new Error('Manifest not found');

      const entries = await response.json();
      const items = Array.isArray(entries)
        ? entries
        : Array.isArray(entries?.items)
          ? entries.items
          : [];

      if (!items.length) {
        archiveGrid.innerHTML = '<p class="archive-empty">Add media files to media/vault and list them in manifest.json.</p>';
        return;
      }

      archiveGrid.innerHTML = '';
      const cards = await Promise.all(items.map((entry, index) => createVaultCard(entry, index)));
      cards.filter(Boolean).forEach(card => archiveGrid.appendChild(card));
    } catch {
      archiveGrid.innerHTML = '<p class="archive-empty">Add media files to media/vault and list them in manifest.json.</p>';
    }
  })();
}

// ══ MESSAGE WALL ══
const WALL_MESSAGES_KEY = 'batchWallMessages';
const WALL_USER_KEY = 'batchWallUserId';

const defaultWallMessages = [
  { text: '"Atharv... I know a lot of girls are probably already in line to propose to you 😊✨ Competition kaafi tough hai, I won\'t lie 😅 But idk what everyone thinks 🤷 Mujhe bas itna lagta hai... we should start something — maybe small, maybe slow, but definitely a little fun ❤️"', author: 'Anonymous' },
  { text: '"Atharv, I really like you. You\'re so dedicated in the gym, yet such a pookie with me — it just makes you special. And honestly, your name Atharv Rao Rege sounds perfect... especially your surname \'Rege\', I like it very much.❤️🌟"', author: 'Anonymous' },
  { text: '"I am gonna miss my nallee Dayzz🤍"', author: 'Anonymous' },
  { text: '"great idea 💡"', author: 'Anonymous' },
  { text: '"Years will pass, places will change, but a part of us will always stay in these moments."', author: 'Anonymous' },
  { text: '"The library at 2 AM, chai runs between lectures, last-bench jokes — I wouldn\'t trade a second of it."', author: 'A Batchmate' },
  { text: '"Four years felt like forever and like a blink at the same time. Miss you all already."', author: 'Anonymous' },
  { text: '"Wherever we go, we carry a piece of this batch with us. Always."', author: 'Dev S.' },
];

function getWallMessages() {
  return readStoredJson(WALL_MESSAGES_KEY, defaultWallMessages);
}

function getWallUserId() {
  let userId = localStorage.getItem(WALL_USER_KEY);
  if (userId) return userId;

  userId = `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  try {
    localStorage.setItem(WALL_USER_KEY, userId);
  } catch {
    // Ignore storage failures and keep runtime ID.
  }
  return userId;
}

function createWallMessageId() {
  return `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeWallMessages(rawMessages) {
  if (!Array.isArray(rawMessages)) return [];

  return rawMessages
    .filter((m) => m && typeof m.text === 'string')
    .map((m, idx) => ({
      id: typeof m.id === 'string' ? m.id : `legacy_${idx}_${Date.now().toString(36)}`,
      text: m.text,
      author: typeof m.author === 'string' && m.author.trim() ? m.author : 'Anonymous',
      ownerId: typeof m.ownerId === 'string' ? m.ownerId : null
    }));
}

function buildDefaultWallMessages() {
  return defaultWallMessages.map((m, idx) => ({
    id: `default_${idx}`,
    text: m.text,
    author: typeof m.author === 'string' && m.author.trim() ? m.author : 'Anonymous',
    ownerId: null,
    createdAtMs: 0
  }));
}

function messageIdentity(m) {
  return `${String(m.text || '').trim()}__${String(m.author || '').trim()}`;
}

function mergeWithDefaultWallMessages(messages) {
  const normalized = normalizeWallMessages(messages).map((m) => ({
    ...m,
    createdAtMs: typeof m.createdAtMs === 'number' ? m.createdAtMs : 0
  }));

  const defaults = buildDefaultWallMessages();
  const seen = new Set(normalized.map(messageIdentity));

  defaults.forEach((d) => {
    const key = messageIdentity(d);
    if (!seen.has(key)) {
      normalized.push(d);
      seen.add(key);
    }
  });

  return normalized;
}

function saveWallMessages(msgs) {
  try {
    localStorage.setItem(WALL_MESSAGES_KEY, JSON.stringify(msgs));
  } catch {
    // Ignore storage errors
  }
}

const currentWallUserId = getWallUserId();
let wallMessages = mergeWithDefaultWallMessages(getWallMessages());
saveWallMessages(wallMessages);

let wallCollection = null;
let wallUsesCloud = false;

function getWallSortTime(message) {
  if (typeof message.createdAtMs === 'number' && Number.isFinite(message.createdAtMs)) {
    return message.createdAtMs;
  }

  const ts = message.createdAt;
  if (ts && typeof ts.toMillis === 'function') {
    return ts.toMillis();
  }

  if (ts && typeof ts.seconds === 'number') {
    return ts.seconds * 1000;
  }

  return 0;
}

function escapeHtmlForWall(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderWall(msgs) {
  const grid = document.getElementById('wall-grid');
  if (!grid) return;
  grid.innerHTML = msgs.map(m => {
    const canDelete = m.ownerId === currentWallUserId;
    const safeText = escapeHtmlForWall(m.text || '');
    const safeAuthor = escapeHtmlForWall(m.author || 'Anonymous');
    const safeId = escapeHtmlForWall(m.id || '');
    return `
    <div class="wall-card">
      <p class="wall-text">${safeText}</p>
      <p class="wall-author">— ${safeAuthor}</p>
      ${canDelete
        ? `<button onclick="deleteOwnWallMessage('${safeId}')" style="margin-top:0.7rem;padding:0.4rem 0.7rem;border-radius:999px;border:1px solid rgba(220,80,60,0.45);background:rgba(220,80,60,0.14);color:#a83232;font-size:0.66rem;letter-spacing:0.08em;text-transform:uppercase;cursor:pointer;">Delete</button>`
        : ''}
    </div>
  `;
  }).join('');
}

function initWallCloudSync() {
  const hasWall = !!document.getElementById('wall-grid');
  const hasFirebase = typeof window !== 'undefined' && window.firebase && window.BATCH_FIREBASE_CONFIG;
  if (!hasWall || !hasFirebase) return;

  try {
    const app = window.firebase.apps && window.firebase.apps.length
      ? window.firebase.app()
      : window.firebase.initializeApp(window.BATCH_FIREBASE_CONFIG);
    const db = app.firestore();

    wallCollection = db.collection('wallMessages');
    wallUsesCloud = true;

    wallCollection
      .limit(250)
      .onSnapshot((snapshot) => {
        const incoming = snapshot.docs.map((doc) => {
          const data = doc.data() || {};
          return {
            id: doc.id,
            text: typeof data.text === 'string' ? data.text : '',
            author: typeof data.author === 'string' && data.author.trim() ? data.author : 'Anonymous',
            ownerId: typeof data.ownerId === 'string' ? data.ownerId : null,
            createdAt: data.createdAt || null,
            createdAtMs: typeof data.createdAtMs === 'number' ? data.createdAtMs : 0
          };
        });

        incoming.sort((a, b) => getWallSortTime(b) - getWallSortTime(a));
        wallMessages = mergeWithDefaultWallMessages(incoming).map((msg, idx) => ({
          ...msg,
          createdAt: incoming[idx]?.createdAt || msg.createdAt || null,
          createdAtMs: incoming[idx]?.createdAtMs || msg.createdAtMs || 0
        }));
        renderWall(wallMessages);
      }, () => {
        wallUsesCloud = false;
        renderWall(wallMessages);
      });
  } catch {
    wallUsesCloud = false;
  }
}

renderWall(wallMessages);
initWallCloudSync();

function openMsgModal() { document.getElementById('msg-modal').classList.add('open'); }
function closeMsgModal() { document.getElementById('msg-modal').classList.remove('open'); }
async function postMessage() {
  const text = document.getElementById('msg-input').value.trim();
  const author = document.getElementById('msg-author').value.trim() || 'Anonymous';
  if (!text) return;

  const nextMessage = {
    id: createWallMessageId(),
    text: text.substring(0, 500),
    author: author.substring(0, 100),
    ownerId: currentWallUserId,
    createdAtMs: Date.now()
  };

  if (wallUsesCloud && wallCollection) {
    try {
      await wallCollection.add({
        text: nextMessage.text,
        author: nextMessage.author,
        ownerId: nextMessage.ownerId,
        createdAtMs: nextMessage.createdAtMs,
        createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch {
      wallMessages.unshift(nextMessage);
      wallMessages = mergeWithDefaultWallMessages(wallMessages);
      renderWall(wallMessages);
      saveWallMessages(wallMessages);
    }
  } else {
    wallMessages.unshift(nextMessage);
    wallMessages = mergeWithDefaultWallMessages(wallMessages);
    renderWall(wallMessages);
    saveWallMessages(wallMessages);
  }

  closeMsgModal();
  document.getElementById('msg-input').value = '';
  document.getElementById('msg-author').value = '';
  document.getElementById('wall').scrollIntoView({ behavior: 'smooth' });
}

async function deleteOwnWallMessage(messageId) {
  if (wallUsesCloud && wallCollection) {
    const msg = wallMessages.find((m) => m.id === messageId);
    if (!msg || msg.ownerId !== currentWallUserId) return;

    try {
      await wallCollection.doc(messageId).delete();
      return;
    } catch {
      // Fall back to local state below.
    }
  }

  const index = wallMessages.findIndex(
    (m) => m.id === messageId && m.ownerId === currentWallUserId
  );
  if (index < 0) return;
  wallMessages.splice(index, 1);
  wallMessages = mergeWithDefaultWallMessages(wallMessages);
  saveWallMessages(wallMessages);
  renderWall(wallMessages);
}

// ══ VIDEO HIGHLIGHT ══
function togglePlayPause() {
  const vid = document.getElementById('batch-video');
  const btn = document.getElementById('btn-play-pause');
  if (!vid) return;

  if (vid.paused) {
    vid.play();
    btn.innerHTML = `<svg viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>`; // Pause Icon
  } else {
    vid.pause();
    btn.innerHTML = `<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>`; // Play Icon
  }
}

function toggleMute() {
  const vid = document.getElementById('batch-video');
  const btn = document.getElementById('btn-mute');
  if (!vid) return;

  vid.muted = !vid.muted;
  if (vid.muted) {
    btn.innerHTML = `<svg viewBox="0 0 24 24"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>`; // Muted Icon
  } else {
    btn.innerHTML = `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>`; // Volume Icon
  }
}

function toggleFullscreen() {
  const container = document.querySelector('.video-container');
  if (!container) return;
  if (!document.fullscreenElement) {
    container.requestFullscreen().catch(() => { });
  } else {
    document.exitFullscreen();
  }
}

// ══ COVER FLOW ══
function replaceCoverFlowMedia(article, type, src) {
  article.innerHTML = '';

  if (type === 'video') {
    const video = document.createElement('video');
    video.muted = true;
    video.loop = false;
    video.playsInline = true;
    video.preload = 'metadata';
    const source = document.createElement('source');
    source.src = src;
    source.type = 'video/mp4';
    video.appendChild(source);
    article.appendChild(video);
    article.dataset.type = 'video';
    return;
  }

  const img = document.createElement('img');
  img.src = src;
  img.alt = article.dataset.title || 'Cover Flow image';
  article.appendChild(img);
  article.dataset.type = 'image';
}

function applyCoverFlowMediaOverrides() {
  const overrides = readStoredJson(MEDIA_OVERRIDES_KEY, {});
  const items = document.querySelectorAll('#cf-track .cf-item[data-media-slot]');
  if (!items.length) return;

  let anyOverridden = false;
  items.forEach((article) => {
    const slot = article.dataset.mediaSlot;
    const data = overrides[slot];
    if (!data || !data.src) return;

    anyOverridden = true;
    if (data.title && typeof data.title === 'string') {
      article.dataset.title = data.title;
    }

    const type = data.type === 'video' ? 'video' : 'image';
    replaceCoverFlowMedia(article, type, data.src);
  });

  if (anyOverridden) {
    setTimeout(() => {
      if (typeof renderCoverFlow === 'function') {
        renderCoverFlow();
      }
    }, 50);
  }
}

const coverFlowState = {
  index: 0,
  items: [],
  timerId: null,
  activeVideo: null,
  onVideoEnd: null
};

function normalizeCoverFlowIndex(i, len) {
  return ((i % len) + len) % len;
}

function pauseCoverFlowVideos() {
  coverFlowState.items.forEach(item => {
    const v = item.querySelector('video');
    if (v) v.pause();
  });
}

function playCenteredCoverFlowVideo() {
  const centerItem = coverFlowState.items[coverFlowState.index];
  if (!centerItem) return;
  const centerVideo = centerItem.querySelector('video');
  if (centerVideo) {
    centerVideo.loop = false;
    centerVideo.currentTime = 0;
    centerVideo.play().catch(() => { });
  }
}

function clearCoverFlowAutoAdvance() {
  if (coverFlowState.timerId) {
    clearTimeout(coverFlowState.timerId);
    coverFlowState.timerId = null;
  }
  if (coverFlowState.activeVideo && coverFlowState.onVideoEnd) {
    coverFlowState.activeVideo.removeEventListener('ended', coverFlowState.onVideoEnd);
  }
  coverFlowState.activeVideo = null;
  coverFlowState.onVideoEnd = null;
}

function scheduleCoverFlowAutoAdvance() {
  clearCoverFlowAutoAdvance();

  const active = coverFlowState.items[coverFlowState.index];
  if (!active) return;

  const activeVideo = active.querySelector('video');
  if (activeVideo) {
    coverFlowState.activeVideo = activeVideo;
    coverFlowState.onVideoEnd = () => {
      coverFlowNext();
    };
    activeVideo.addEventListener('ended', coverFlowState.onVideoEnd, { once: true });
    return;
  }

  coverFlowState.timerId = setTimeout(() => {
    coverFlowNext();
  }, 5000);
}

function renderCoverFlow() {
  if (document.body.classList.contains('hide-coverflow')) return;

  const len = coverFlowState.items.length;
  if (!len) return;

  const caption = document.getElementById('cf-caption');
  pauseCoverFlowVideos();

  coverFlowState.items.forEach((item, i) => {
    item.className = 'cf-item';

    const rawDiff = i - coverFlowState.index;
    const wrappedDiff = rawDiff > len / 2 ? rawDiff - len : rawDiff < -len / 2 ? rawDiff + len : rawDiff;

    if (wrappedDiff === 0) item.classList.add('is-center');
    else if (wrappedDiff === -1) item.classList.add('is-left-1');
    else if (wrappedDiff === 1) item.classList.add('is-right-1');
    else if (wrappedDiff === -2) item.classList.add('is-left-2');
    else if (wrappedDiff === 2) item.classList.add('is-right-2');
    else item.classList.add('is-hidden');
  });

  const active = coverFlowState.items[coverFlowState.index];
  if (caption && active) {
    caption.textContent = active.dataset.title || '';
  }

  playCenteredCoverFlowVideo();
  scheduleCoverFlowAutoAdvance();
}

function coverFlowPrev() {
  const len = coverFlowState.items.length;
  if (!len) return;
  coverFlowState.index = normalizeCoverFlowIndex(coverFlowState.index - 1, len);
  renderCoverFlow();
}

function coverFlowNext() {
  const len = coverFlowState.items.length;
  if (!len) return;
  coverFlowState.index = normalizeCoverFlowIndex(coverFlowState.index + 1, len);
  renderCoverFlow();
}

function initCoverFlow() {
  const track = document.getElementById('cf-track');
  if (!track) return;

  coverFlowState.items = Array.from(track.querySelectorAll('.cf-item'));
  coverFlowState.index = 0;

  coverFlowState.items.forEach((item, i) => {
    const v = item.querySelector('video');
    if (v) v.loop = false;
    item.addEventListener('click', () => {
      coverFlowState.index = i;
      renderCoverFlow();
    });
  });

  renderCoverFlow();
}

applyCoverFlowMediaOverrides();
initCoverFlow();
initCoverFlowToggle();
initFarewellFloats();
