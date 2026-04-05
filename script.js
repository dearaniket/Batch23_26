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
    showEmojiGame: cfg.showEmojiGame !== false,
    showNicknames: cfg.showNicknames === true,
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

  function applyCursorCollision() {
    for (const el of floats) {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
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
        el.classList.add('near-cursor');
      } else {
        el.style.transform = 'translate(0px, 0px) scale(1)';
        el.classList.remove('near-cursor');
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

// ══ YEARBOOK DATA ══
const students = [
  { name: 'Batchmate 1', nickname: 'Nickname 1', enrollment: '20230710011B001', initials: 'B1', img: 'https://i.pravatar.cc/150?img=2', msgs: [] },
  { name: 'Batchmate 2', nickname: 'Nickname 2', enrollment: '20230710011B002', initials: 'B2', img: 'https://i.pravatar.cc/150?img=3', msgs: [] },
  { name: 'Batchmate 3', nickname: 'Nickname 3', enrollment: '20230710011B003', initials: 'B3', img: 'https://i.pravatar.cc/150?img=4', msgs: [] },
  { name: 'Batchmate 4', nickname: 'Nickname 4', enrollment: '20230710011B004', initials: 'B4', img: 'https://i.pravatar.cc/150?img=5', msgs: [] },
  { name: 'Batchmate 5', nickname: 'Nickname 5', enrollment: '20230710011B005', initials: 'B5', img: 'https://i.pravatar.cc/150?img=6', msgs: [] },
  { name: 'Batchmate 6', nickname: 'Nickname 6', enrollment: '20230710011B006', initials: 'B6', img: 'https://i.pravatar.cc/150?img=7', msgs: [] },
  { name: 'Batchmate 7', nickname: 'Nickname 7', enrollment: '20230710011B007', initials: 'B7', img: 'https://i.pravatar.cc/150?img=8', msgs: [] },
  { name: 'Batchmate 8', nickname: 'Nickname 8', enrollment: '20230710011B008', initials: 'B8', img: 'https://i.pravatar.cc/150?img=9', msgs: [] },
  { name: 'Batchmate 9', nickname: 'Nickname 9', enrollment: '20230710011B009', initials: 'B9', img: 'https://i.pravatar.cc/150?img=10', msgs: [] },
  { name: 'Batchmate 10', nickname: 'Nickname 10', enrollment: '20230710011B010', initials: 'B10', img: 'https://i.pravatar.cc/150?img=11', msgs: [] },
  { name: 'Batchmate 11', nickname: 'Nickname 11', enrollment: '20230710011B011', initials: 'B11', img: 'https://i.pravatar.cc/150?img=12', msgs: [] },
  { name: 'Batchmate 12', nickname: 'Nickname 12', enrollment: '20230710011B012', initials: 'B12', img: 'https://i.pravatar.cc/150?img=13', msgs: [] },
  { name: 'Batchmate 13', nickname: 'Nickname 13', enrollment: '20230710011B013', initials: 'B13', img: 'https://i.pravatar.cc/150?img=14', msgs: [] },
  { name: 'Batchmate 14', nickname: 'Nickname 14', enrollment: '20230710011B014', initials: 'B14', img: 'https://i.pravatar.cc/150?img=15', msgs: [] },
  { name: 'Batchmate 15', nickname: 'Nickname 15', enrollment: '20230710011B015', initials: 'B15', img: 'https://i.pravatar.cc/150?img=16', msgs: [] },
  { name: 'Batchmate 16', nickname: 'Nickname 16', enrollment: '20230710011B016', initials: 'B16', img: 'https://i.pravatar.cc/150?img=17', msgs: [] },
  { name: 'Batchmate 17', nickname: 'Nickname 17', enrollment: '20230710011B017', initials: 'B17', img: 'https://i.pravatar.cc/150?img=18', msgs: [] },
  { name: 'Batchmate 18', nickname: 'Nickname 18', enrollment: '20230710011B018', initials: 'B18', img: 'https://i.pravatar.cc/150?img=19', msgs: [] },
  { name: 'Batchmate 19', nickname: 'Nickname 19', enrollment: '20230710011B019', initials: 'B19', img: 'https://i.pravatar.cc/150?img=20', msgs: [] },
  { name: 'Batchmate 20', nickname: 'Nickname 20', enrollment: '20230710011B020', initials: 'B20', img: 'https://i.pravatar.cc/150?img=21', msgs: [] },
  { name: 'Batchmate 21', nickname: 'Nickname 21', enrollment: '20230710011B021', initials: 'B21', img: 'https://i.pravatar.cc/150?img=22', msgs: [] },
  { name: 'Batchmate 22', nickname: 'Nickname 22', enrollment: '20230710011B022', initials: 'B22', img: 'https://i.pravatar.cc/150?img=23', msgs: [] },
  { name: 'Batchmate 23', nickname: 'Nickname 23', enrollment: '20230710011B023', initials: 'B23', img: 'https://i.pravatar.cc/150?img=24', msgs: [] },
  { name: 'Batchmate 24', nickname: 'Nickname 24', enrollment: '20230710011B024', initials: 'B24', img: 'https://i.pravatar.cc/150?img=25', msgs: [] },
  { name: 'Batchmate 25', nickname: 'Nickname 25', enrollment: '20230710011B025', initials: 'B25', img: 'https://i.pravatar.cc/150?img=26', msgs: [] },
  { name: 'Batchmate 26', nickname: 'Nickname 26', enrollment: '20230710011B026', initials: 'B26', img: 'https://i.pravatar.cc/150?img=27', msgs: [] },
  { name: 'Batchmate 27', nickname: 'Nickname 27', enrollment: '20230710011B027', initials: 'B27', img: 'https://i.pravatar.cc/150?img=28', msgs: [] },
  { name: 'Batchmate 28', nickname: 'Nickname 28', enrollment: '20230710011B028', initials: 'B28', img: 'https://i.pravatar.cc/150?img=29', msgs: [] },
  { name: 'Batchmate 29', nickname: 'Nickname 29', enrollment: '20230710011B029', initials: 'B29', img: 'https://i.pravatar.cc/150?img=30', msgs: [] },
  { name: 'Batchmate 30', nickname: 'Nickname 30', enrollment: '20230710011B030', initials: 'B30', img: 'https://i.pravatar.cc/150?img=31', msgs: [] },
  { name: 'Batchmate 31', nickname: 'Nickname 31', enrollment: '20230710011B031', initials: 'B31', img: 'https://i.pravatar.cc/150?img=32', msgs: [] },
  { name: 'Batchmate 32', nickname: 'Nickname 32', enrollment: '20230710011B032', initials: 'B32', img: 'https://i.pravatar.cc/150?img=33', msgs: [] },
  { name: 'Batchmate 33', nickname: 'Nickname 33', enrollment: '20230710011B033', initials: 'B33', img: 'https://i.pravatar.cc/150?img=34', msgs: [] },
  { name: 'Batchmate 34', nickname: 'Nickname 34', enrollment: '20230710011B034', initials: 'B34', img: 'https://i.pravatar.cc/150?img=35', msgs: [] },
  { name: 'Batchmate 35', nickname: 'Nickname 35', enrollment: '20230710011B035', initials: 'B35', img: 'https://i.pravatar.cc/150?img=36', msgs: [] },
  { name: 'Batchmate 36', nickname: 'Nickname 36', enrollment: '20230710011B036', initials: 'B36', img: 'https://i.pravatar.cc/150?img=37', msgs: [] },
  { name: 'Batchmate 37', nickname: 'Nickname 37', enrollment: '20230710011B037', initials: 'B37', img: 'https://i.pravatar.cc/150?img=38', msgs: [] },
  { name: 'Batchmate 38', nickname: 'Nickname 38', enrollment: '20230710011B038', initials: 'B38', img: 'https://i.pravatar.cc/150?img=39', msgs: [] },
  { name: 'Batchmate 39', nickname: 'Nickname 39', enrollment: '20230710011B039', initials: 'B39', img: 'https://i.pravatar.cc/150?img=40', msgs: [] },
  { name: 'Batchmate 40', nickname: 'Nickname 40', enrollment: '20230710011B040', initials: 'B40', img: 'https://i.pravatar.cc/150?img=41', msgs: [] },
  { name: 'Batchmate 41', nickname: 'Nickname 41', enrollment: '20230710011B041', initials: 'B41', img: 'https://i.pravatar.cc/150?img=42', msgs: [] },
  { name: 'Batchmate 42', nickname: 'Nickname 42', enrollment: '20230710011B042', initials: 'B42', img: 'https://i.pravatar.cc/150?img=43', msgs: [] },
  { name: 'Batchmate 43', nickname: 'Nickname 43', enrollment: '20230710011B043', initials: 'B43', img: 'https://i.pravatar.cc/150?img=44', msgs: [] },
  { name: 'Batchmate 44', nickname: 'Nickname 44', enrollment: '20230710011B044', initials: 'B44', img: 'https://i.pravatar.cc/150?img=45', msgs: [] },
  { name: 'Batchmate 45', nickname: 'Nickname 45', enrollment: '20230710011B045', initials: 'B45', img: 'https://i.pravatar.cc/150?img=46', msgs: [] },
  { name: 'Batchmate 46', nickname: 'Nickname 46', enrollment: '20230710011B046', initials: 'B46', img: 'https://i.pravatar.cc/150?img=47', msgs: [] },
  { name: 'Batchmate 47', nickname: 'Nickname 47', enrollment: '20230710011B047', initials: 'B47', img: 'https://i.pravatar.cc/150?img=48', msgs: [] },
  { name: 'Batchmate 48', nickname: 'Nickname 48', enrollment: '20230710011B048', initials: 'B48', img: 'https://i.pravatar.cc/150?img=49', msgs: [] },
  { name: 'Batchmate 49', nickname: 'Nickname 49', enrollment: '20230710011B049', initials: 'B49', img: 'https://i.pravatar.cc/150?img=50', msgs: [] },
  { name: 'Batchmate 50', nickname: 'Nickname 50', enrollment: '20230710011B050', initials: 'B50', img: 'https://i.pravatar.cc/150?img=51', msgs: [] },
  { name: 'Batchmate 51', nickname: 'Nickname 51', enrollment: '20230710011B051', initials: 'B51', img: 'https://i.pravatar.cc/150?img=52', msgs: [] },
  { name: 'Batchmate 52', nickname: 'Nickname 52', enrollment: '20230710011B052', initials: 'B52', img: 'https://i.pravatar.cc/150?img=53', msgs: [] },
  { name: 'Batchmate 53', nickname: 'Nickname 53', enrollment: '20230710011B053', initials: 'B53', img: 'https://i.pravatar.cc/150?img=54', msgs: [] },
  { name: 'Batchmate 54', nickname: 'Nickname 54', enrollment: '20230710011B054', initials: 'B54', img: 'https://i.pravatar.cc/150?img=55', msgs: [] },
  { name: 'Batchmate 55', nickname: 'Nickname 55', enrollment: '20230710011B055', initials: 'B55', img: 'https://i.pravatar.cc/150?img=56', msgs: [] },
  { name: 'Batchmate 56', nickname: 'Nickname 56', enrollment: '20230710011B056', initials: 'B56', img: 'https://i.pravatar.cc/150?img=57', msgs: [] },
  { name: 'Batchmate 57', nickname: 'Nickname 57', enrollment: '20230710011B057', initials: 'B57', img: 'https://i.pravatar.cc/150?img=58', msgs: [] },
  { name: 'Batchmate 58', nickname: 'Nickname 58', enrollment: '20230710011B058', initials: 'B58', img: 'https://i.pravatar.cc/150?img=59', msgs: [] },
  { name: 'Batchmate 59', nickname: 'Nickname 59', enrollment: '20230710011B059', initials: 'B59', img: 'https://i.pravatar.cc/150?img=60', msgs: [] },
  { name: 'Batchmate 60', nickname: 'Nickname 60', enrollment: '20230710011B060', initials: 'B60', img: 'https://i.pravatar.cc/150?img=61', msgs: [] },
  { name: 'Batchmate 61', nickname: 'Nickname 61', enrollment: '20230710011B061', initials: 'B61', img: 'https://i.pravatar.cc/150?img=62', msgs: [] },
  { name: 'Batchmate 62', nickname: 'Nickname 62', enrollment: '20230710011B062', initials: 'B62', img: 'https://i.pravatar.cc/150?img=63', msgs: [] },
  { name: 'Batchmate 63', nickname: 'Nickname 63', enrollment: '20230710011B063', initials: 'B63', img: 'https://i.pravatar.cc/150?img=64', msgs: [] },
  { name: 'Batchmate 64', nickname: 'Nickname 64', enrollment: '20230710011B064', initials: 'B64', img: 'https://i.pravatar.cc/150?img=65', msgs: [] },
  { name: 'Batchmate 65', nickname: 'Nickname 65', enrollment: '20230710011B065', initials: 'B65', img: 'https://i.pravatar.cc/150?img=66', msgs: [] },
  { name: 'Batchmate 66', nickname: 'Nickname 66', enrollment: '20230710011B066', initials: 'B66', img: 'https://i.pravatar.cc/150?img=67', msgs: [] },
  { name: 'Batchmate 67', nickname: 'Nickname 67', enrollment: '20230710011B067', initials: 'B67', img: 'https://i.pravatar.cc/150?img=68', msgs: [] },
  { name: 'Batchmate 68', nickname: 'Nickname 68', enrollment: '20230710011B068', initials: 'B68', img: 'https://i.pravatar.cc/150?img=69', msgs: [] },
  { name: 'Batchmate 69', nickname: 'Nickname 69', enrollment: '20230710011B069', initials: 'B69', img: 'https://i.pravatar.cc/150?img=70', msgs: [] },
  { name: 'Batchmate 70', nickname: 'Nickname 70', enrollment: '20230710011B070', initials: 'B70', img: 'https://i.pravatar.cc/150?img=1', msgs: [] },
  { name: 'Batchmate 71', nickname: 'Nickname 71', enrollment: '20230710011B071', initials: 'B71', img: 'https://i.pravatar.cc/150?img=2', msgs: [] },
  { name: 'Batchmate 72', nickname: 'Nickname 72', enrollment: '20230710011B072', initials: 'B72', img: 'https://i.pravatar.cc/150?img=3', msgs: [] },
  { name: 'Batchmate 73', nickname: 'Nickname 73', enrollment: '20230710011B073', initials: 'B73', img: 'https://i.pravatar.cc/150?img=4', msgs: [] },
  { name: 'Batchmate 74', nickname: 'Nickname 74', enrollment: '20230710011B074', initials: 'B74', img: 'https://i.pravatar.cc/150?img=5', msgs: [] },
  { name: 'Batchmate 75', nickname: 'Nickname 75', enrollment: '20230710011B075', initials: 'B75', img: 'https://i.pravatar.cc/150?img=6', msgs: [] },
  { name: 'Batchmate 76', nickname: 'Nickname 76', enrollment: '20230710011B076', initials: 'B76', img: 'https://i.pravatar.cc/150?img=7', msgs: [] },
  { name: 'Batchmate 77', nickname: 'Nickname 77', enrollment: '20230710011B077', initials: 'B77', img: 'https://i.pravatar.cc/150?img=8', msgs: [] },
  { name: 'Batchmate 78', nickname: 'Nickname 78', enrollment: '20230710011B078', initials: 'B78', img: 'https://i.pravatar.cc/150?img=9', msgs: [] },
  { name: 'Batchmate 79', nickname: 'Nickname 79', enrollment: '20230710011B079', initials: 'B79', img: 'https://i.pravatar.cc/150?img=10', msgs: [] },
  { name: 'Batchmate 80', nickname: 'Nickname 80', enrollment: '20230710011B080', initials: 'B80', img: 'https://i.pravatar.cc/150?img=11', msgs: [] },
  { name: 'Batchmate 81', nickname: 'Nickname 81', enrollment: '20230710011B081', initials: 'B81', img: 'https://i.pravatar.cc/150?img=12', msgs: [] },
  { name: 'Batchmate 82', nickname: 'Nickname 82', enrollment: '20230710011B082', initials: 'B82', img: 'https://i.pravatar.cc/150?img=13', msgs: [] },
  { name: 'Batchmate 83', nickname: 'Nickname 83', enrollment: '20230710011B083', initials: 'B83', img: 'https://i.pravatar.cc/150?img=14', msgs: [] },
  { name: 'Batchmate 84', nickname: 'Nickname 84', enrollment: '20230710011B084', initials: 'B84', img: 'https://i.pravatar.cc/150?img=15', msgs: [] },
  { name: 'Batchmate 85', nickname: 'Nickname 85', enrollment: '20230710011B085', initials: 'B85', img: 'https://i.pravatar.cc/150?img=16', msgs: [] },
  { name: 'Batchmate 86', nickname: 'Nickname 86', enrollment: '20230710011B086', initials: 'B86', img: 'https://i.pravatar.cc/150?img=17', msgs: [] },
  { name: 'Batchmate 87', nickname: 'Nickname 87', enrollment: '20230710011B087', initials: 'B87', img: 'https://i.pravatar.cc/150?img=18', msgs: [] },
  { name: 'Batchmate 88', nickname: 'Nickname 88', enrollment: '20230710011B088', initials: 'B88', img: 'https://i.pravatar.cc/150?img=19', msgs: [] },
  { name: 'Batchmate 89', nickname: 'Nickname 89', enrollment: '20230710011B089', initials: 'B89', img: 'https://i.pravatar.cc/150?img=20', msgs: [] },
  { name: 'Batchmate 90', nickname: 'Nickname 90', enrollment: '20230710011B090', initials: 'B90', img: 'https://i.pravatar.cc/150?img=21', msgs: [] },
  { name: 'Batchmate 91', nickname: 'Nickname 91', enrollment: '20230710011B091', initials: 'B91', img: 'https://i.pravatar.cc/150?img=22', msgs: [] },
  { name: 'Batchmate 92', nickname: 'Nickname 92', enrollment: '20230710011B092', initials: 'B92', img: 'https://i.pravatar.cc/150?img=23', msgs: [] },
  { name: 'Batchmate 93', nickname: 'Nickname 93', enrollment: '20230710011B093', initials: 'B93', img: 'https://i.pravatar.cc/150?img=24', msgs: [] },
  { name: 'Batchmate 94', nickname: 'Nickname 94', enrollment: '20230710011B094', initials: 'B94', img: 'https://i.pravatar.cc/150?img=25', msgs: [] },
  { name: 'Batchmate 95', nickname: 'Nickname 95', enrollment: '20230710011B095', initials: 'B95', img: 'https://i.pravatar.cc/150?img=26', msgs: [] },
  { name: 'Batchmate 96', nickname: 'Nickname 96', enrollment: '20230710011B096', initials: 'B96', img: 'https://i.pravatar.cc/150?img=27', msgs: [] },
  { name: 'Batchmate 97', nickname: 'Nickname 97', enrollment: '20230710011B097', initials: 'B97', img: 'https://i.pravatar.cc/150?img=28', msgs: [] },
  { name: 'Batchmate 98', nickname: 'Nickname 98', enrollment: '20230710011B098', initials: 'B98', img: 'https://i.pravatar.cc/150?img=29', msgs: [] },
  { name: 'Batchmate 99', nickname: 'Nickname 99', enrollment: '20230710011B099', initials: 'B99', img: 'https://i.pravatar.cc/150?img=30', msgs: [] },
  { name: 'Batchmate 100', nickname: 'Nickname 100', enrollment: '20230710011B100', initials: 'B100', img: 'https://i.pravatar.cc/150?img=31', msgs: [] },
  { name: 'Batchmate 101', nickname: 'Nickname 101', enrollment: '20230710011B101', initials: 'B101', img: 'https://i.pravatar.cc/150?img=32', msgs: [] },
  { name: 'Batchmate 102', nickname: 'Nickname 102', enrollment: '20230710011B102', initials: 'B102', img: 'https://i.pravatar.cc/150?img=33', msgs: [] },
  { name: 'Batchmate 103', nickname: 'Nickname 103', enrollment: '20230710011B103', initials: 'B103', img: 'https://i.pravatar.cc/150?img=34', msgs: [] },
  { name: 'Batchmate 104', nickname: 'Nickname 104', enrollment: '20230710011B104', initials: 'B104', img: 'https://i.pravatar.cc/150?img=35', msgs: [] },
  { name: 'Batchmate 105', nickname: 'Nickname 105', enrollment: '20230710011B105', initials: 'B105', img: 'https://i.pravatar.cc/150?img=36', msgs: [] },
  { name: 'Batchmate 106', nickname: 'Nickname 106', enrollment: '20230710011B106', initials: 'B106', img: 'https://i.pravatar.cc/150?img=37', msgs: [] },
  { name: 'Batchmate 107', nickname: 'Nickname 107', enrollment: '20230710011B107', initials: 'B107', img: 'https://i.pravatar.cc/150?img=38', msgs: [] },
  { name: 'Batchmate 108', nickname: 'Nickname 108', enrollment: '20230710011B108', initials: 'B108', img: 'https://i.pravatar.cc/150?img=39', msgs: [] },
  { name: 'Batchmate 109', nickname: 'Nickname 109', enrollment: '20230710011B109', initials: 'B109', img: 'https://i.pravatar.cc/150?img=40', msgs: [] },
  { name: 'Batchmate 110', nickname: 'Nickname 110', enrollment: '20230710011B110', initials: 'B110', img: 'https://i.pravatar.cc/150?img=41', msgs: [] },
  { name: 'Batchmate 111', nickname: 'Nickname 111', enrollment: '20230710011B111', initials: 'B111', img: 'https://i.pravatar.cc/150?img=42', msgs: [] },
  { name: 'Batchmate 112', nickname: 'Nickname 112', enrollment: '20230710011B112', initials: 'B112', img: 'https://i.pravatar.cc/150?img=43', msgs: [] },
  { name: 'Batchmate 113', nickname: 'Nickname 113', enrollment: '20230710011B113', initials: 'B113', img: 'https://i.pravatar.cc/150?img=44', msgs: [] },
  { name: 'Batchmate 114', nickname: 'Nickname 114', enrollment: '20230710011B114', initials: 'B114', img: 'https://i.pravatar.cc/150?img=45', msgs: [] },
  { name: 'Batchmate 115', nickname: 'Nickname 115', enrollment: '20230710011B115', initials: 'B115', img: 'https://i.pravatar.cc/150?img=46', msgs: [] },
  { name: 'Batchmate 116', nickname: 'Nickname 116', enrollment: '20230710011B116', initials: 'B116', img: 'https://i.pravatar.cc/150?img=47', msgs: [] },
  { name: 'Batchmate 117', nickname: 'Nickname 117', enrollment: '20230710011B117', initials: 'B117', img: 'https://i.pravatar.cc/150?img=48', msgs: [] },
  { name: 'Batchmate 118', nickname: 'Nickname 118', enrollment: '20230710011B118', initials: 'B118', img: 'https://i.pravatar.cc/150?img=49', msgs: [] },
  { name: 'Batchmate 119', nickname: 'Nickname 119', enrollment: '20230710011B119', initials: 'B119', img: 'https://i.pravatar.cc/150?img=50', msgs: [] },
  { name: 'Batchmate 120', nickname: 'Nickname 120', enrollment: '20230710011B120', initials: 'B120', img: 'https://i.pravatar.cc/150?img=51', msgs: [] },
];

let activeFilter = 'all', activeSearch = '';
let selectedStudent = null;

function filterBranch(branch, btn) {
  activeFilter = branch;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderYearbook();
}

function toggleNicknames() {
  const toggle = document.getElementById('nickname-toggle');
  if (!toggle) return;
  const isChecked = toggle.checked;
  const grid = document.getElementById('yb-grid');
  if (grid) {
    if (isChecked) grid.classList.add('show-nicknames');
    else grid.classList.remove('show-nicknames');
  }
  updateAdminConfig({ showNicknames: isChecked });
}

function initYearbookNicknameDefault() {
  const toggle = document.getElementById('nickname-toggle');
  if (!toggle) return;
  const cfg = getAdminConfig();
  toggle.checked = cfg.showNicknames;
  toggleNicknames();
}

function filterYearbook() { activeSearch = document.getElementById('yb-search').value.toLowerCase(); renderYearbook(); }

function renderYearbook() {
  const grid = document.getElementById('yb-grid');
  if (!grid) return;
  const filtered = students.filter(s => {
    const branchMatch = true;
    const searchMatch = !activeSearch || s.name.toLowerCase().includes(activeSearch);
    return branchMatch && searchMatch;
  });
  grid.innerHTML = filtered.map((s, i) => `
    <div class="yb-card" onclick="openYBModal(${students.indexOf(s)})" style="animation-delay:${(i % 15) * 0.05}s">
      <div class="yb-avatar"><img src="${s.img}" alt="${s.name}"></div>
      <div class="yb-info">
        <p class="yb-name">${s.name}</p>
        <div class="nickname-text">${s.nickname}</div>
        <p class="yb-roll" style="margin-top:0.2rem;">${s.enrollment}</p>
      </div>
    </div>
  `).join('');
}
renderYearbook();

function openYBModal(i) {
  selectedStudent = i;
  const s = students[i];
  document.getElementById('modal-name').textContent = s.name;
  document.getElementById('modal-branch').textContent = `${s.enrollment}`;
  document.getElementById('modal-messages').innerHTML = s.msgs.length ? s.msgs.map(m => `<p style="margin-bottom:0.5rem;font-style:italic;">"${m}"</p>`).join('') : '<p style="color:var(--muted);">Be the first to leave a message!</p>';
  document.getElementById('modal-input').value = '';
  document.getElementById('yb-modal').classList.add('open');
}
function closeYBModal() { document.getElementById('yb-modal').classList.remove('open'); }

function signYearbook() {
  const msg = document.getElementById('modal-input').value.trim();
  if (!msg) return;
  students[selectedStudent].msgs.push(msg + ' — Anonymous');
  document.getElementById('modal-messages').innerHTML = students[selectedStudent].msgs.map(m => `<p style="margin-bottom:0.5rem;font-style:italic;">"${m}"</p>`).join('');
  document.getElementById('modal-input').value = '';
}

// ══ ARCHIVE ══
const archiveData = [
  { label: 'Opening Day 2022', cls: 'arch-g1' }, { label: 'Lab Partners', cls: 'arch-g2' }, { label: 'First Fest', cls: 'arch-g3' },
  { label: 'Night Study Session', cls: 'arch-g4' }, { label: 'Farewell Juniors', cls: 'arch-g1' }, { label: 'Hackathon Win', cls: 'arch-g2' },
  { label: 'Fiesta \'23', cls: 'arch-g3' }, { label: 'Industrial Visit', cls: 'arch-g4' }, { label: 'Project Demo Day', cls: 'arch-g1' },
  { label: 'Friendship Day', cls: 'arch-g2' }, { label: 'Fiesta \'25', cls: 'arch-g3' }, { label: 'Farewell 2026', cls: 'arch-g4' },
];
const archiveGrid = document.getElementById('archive-grid');
if (archiveGrid) {
  archiveGrid.innerHTML = archiveData.map(a => `
  <div class="archive-item">
    <div class="arch-img ${a.cls}">
      <div class="arch-overlay"></div>
      <div class="arch-placeholder">✦</div>
      <p class="arch-label">${a.label}</p>
    </div>
  </div>
`).join('');
}

// ══ MESSAGE WALL ══
const WALL_MESSAGES_KEY = 'batchWallMessages';

const defaultWallMessages = [
  { text: '"Four years of fees for a full horror experience.... 😂"', author: 'Anonymous' },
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

function saveWallMessages(msgs) {
  try {
    localStorage.setItem(WALL_MESSAGES_KEY, JSON.stringify(msgs));
  } catch {
    // Ignore storage errors
  }
}

let wallMessages = getWallMessages();

function renderWall(msgs) {
  const grid = document.getElementById('wall-grid');
  if (!grid) return;
  grid.innerHTML = msgs.map(m => `
    <div class="wall-card">
      <p class="wall-text">${m.text}</p>
      <p class="wall-author">— ${m.author}</p>
    </div>
  `).join('');
}
renderWall(wallMessages);

function openMsgModal() { document.getElementById('msg-modal').classList.add('open'); }
function closeMsgModal() { document.getElementById('msg-modal').classList.remove('open'); }
function postMessage() {
  const text = document.getElementById('msg-input').value.trim();
  const author = document.getElementById('msg-author').value.trim() || 'Anonymous';
  if (!text) return;
  wallMessages.unshift({ text: `"${text}"`, author });
  renderWall(wallMessages);
  saveWallMessages(wallMessages);
  closeMsgModal();
  document.getElementById('msg-input').value = '';
  document.getElementById('msg-author').value = '';
  document.getElementById('wall').scrollIntoView({ behavior: 'smooth' });
}

function deleteWallMessage(index) {
  wallMessages.splice(index, 1);
  saveWallMessages(wallMessages);
  renderWall(wallMessages);
}

// ══ FILTER BTN for archive ══
document.querySelectorAll('#archive ~ * .filter-btn, #archive .filter-btn').forEach(btn => {
  btn.addEventListener('click', function () {
    this.closest('.filter-bar').querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
  });
});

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
initYearbookNicknameDefault();
initFarewellFloats();
