const POSTS = [
  { id: 1, image: 'Tutankamon.png', title: 'Tutankamón', desc: 'El rey niño de Egipto. Subió al trono a los 9 años y gobernó hace 3000 años.' },
  { id: 2, image: 'Cleopatra.png', title: 'Cleopatra VII', desc: 'La última reina faraón. Legendaria por su inteligencia y belleza.' },
  { id: 3, image: 'Julio Cesar.png', title: 'Julio César', desc: 'Conquistador romano que cruzó el Rubicón y cambió la historia.' },
  { id: 4, image: 'Juana De Arco.png', title: 'Juana de Arco', desc: 'La Doncella de Orléans. Liberó Francia vestida de Caballero.' }
];

let currentIndex = 0;
let loading = false;
let deferredPrompt = null;
let swReg = null;

const feed = document.getElementById('feed');
const modal = document.getElementById('modal');
const modalImage = document.getElementById('modalImage');
const modalTitle = document.getElementById('modalTitle');
const modalDesc = document.getElementById('modalDesc');
const modalClose = document.getElementById('modalClose');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const installPrompt = document.getElementById('installPrompt');
const installBtn = document.getElementById('installBtn');

function renderFeed() {
  feed.innerHTML = POSTS.map((post, i) => `
    <article class="post" data-index="${i}">
      <img src="${post.image}" alt="${post.title}" loading="lazy">
      <span class="post-title">${post.title}</span>
    </article>
  `).join('');

  feed.querySelectorAll('.post').forEach(el => {
    el.addEventListener('click', () => openModal(+el.dataset.index));
  });
}

function renderBatch() {
  const fragment = document.createDocumentFragment();
  const batchSize = 12;

  for (let i = currentIndex; i < Math.min(currentIndex + batchSize, POSTS.length); i++) {
    const post = POSTS[i];
    const article = document.createElement('article');
    article.className = 'post';
    article.dataset.index = i;
    article.innerHTML = `
      <img src="${post.image}" alt="${post.title}" loading="lazy">
      <span class="post-title">${post.title}</span>
    `;
    article.addEventListener('click', () => openModal(+article.dataset.index));
    fragment.appendChild(article);
  }

  feed.appendChild(fragment);
  currentIndex += batchSize;
}

function openModal(index) {
  if (index < 0 || index >= POSTS.length) return;
  currentIndex = index;
  updateModal();
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modal.classList.remove('active');
  document.body.style.overflow = '';
}

function updateModal() {
  const post = POSTS[currentIndex];
  modalImage.src = post.image;
  modalTitle.textContent = post.title;
  modalDesc.textContent = post.desc;
  prevBtn.disabled = currentIndex === 0;
  nextBtn.disabled = currentIndex === POSTS.length - 1;
}

function navigate(direction) {
  const newIndex = currentIndex + direction;
  if (newIndex >= 0 && newIndex < POSTS.length) {
    openModal(newIndex);
  }
}

function handleKeydown(e) {
  if (!modal.classList.contains('active')) return;
  if (e.key === 'Escape') closeModal();
  if (e.key === 'ArrowUp' || e.key === 'w') navigate(-1);
  if (e.key === 'ArrowDown' || e.key === 's') navigate(1);
}

let touchStartY = null;

function handleTouch(e) {
  if (!modal.classList.contains('active')) return;
  touchStartY = e.touches[0].clientY;

  const onEnd = (endEvent) => {
    const endY = endEvent.changedTouches[0].clientY;
    const deltaY = touchStartY - endY;
    if (Math.abs(deltaY) > 50) {
      navigate(deltaY > 0 ? -1 : 1);
    }
    touchStartY = null;
    document.removeEventListener('touchend', onEnd);
  };

  const onCancel = () => {
    touchStartY = null;
    document.removeEventListener('touchend', onEnd);
  };

  document.addEventListener('touchend', onEnd);
  document.addEventListener('touchcancel', onCancel, { once: true });
}

function handleScroll() {
  if (loading || currentIndex >= POSTS.length) return;

  const threshold = 100;
  const isNearBottom = feed.scrollTop + feed.clientHeight >= feed.scrollHeight - threshold;

  if (isNearBottom) {
    loading = true;
    setTimeout(() => {
      renderBatch();
      loading = false;
    }, 50);
  }
}

async function registerSW() {
  if ('serviceWorker' in navigator) {
    try {
      swReg = await navigator.serviceWorker.register('service-worker.js');
      console.log('SW registered');
    } catch (e) {
      console.log('SW registration failed:', e);
    }
  }
}

async function setupInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installPrompt.classList.add('show');
  });

  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    installPrompt.classList.remove('show');
  });
}

modalClose.addEventListener('click', closeModal);
prevBtn.addEventListener('click', () => navigate(-1));
nextBtn.addEventListener('click', () => navigate(1));
document.addEventListener('keydown', handleKeydown);
document.addEventListener('touchstart', handleTouch);

modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});

if ('visualViewport' in window) {
  visualViewport.addEventListener('resize', () => {
    document.documentElement.style.setProperty('--vh', `${visualViewport.height * 0.01}px`);
  });
}

feed.addEventListener('scroll', handleScroll);
renderBatch();
registerSW();
setupInstallPrompt();
