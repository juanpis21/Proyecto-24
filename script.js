
let stories = [];
let currentIndex = 0;
let interval = null;
const STORAGE_KEY = 'stories24h';
const HOURS_24 = 24 * 60 * 60 * 1000;

const el = {
    list: document.getElementById('storiesList'),
    empty: document.getElementById('emptyState'),
    addBtn: document.getElementById('addStoryBtn'),
    modal: document.getElementById('uploadModal'),
    closeModal: document.getElementById('closeModal'),
    uploadArea: document.getElementById('uploadArea'),
    imageInput: document.getElementById('imageInput'),
    selectBtn: document.getElementById('selectImageBtn'),
    previewCont: document.getElementById('previewContainer'),
    previewImg: document.getElementById('imagePreview'),
    changeBtn: document.getElementById('changeImageBtn'),
    cancelBtn: document.getElementById('cancelUploadBtn'),
    uploadBtn: document.getElementById('uploadBtn'),
    progressBar: document.getElementById('progressFill'),
    viewer: document.getElementById('storyViewer'),
    closeViewer: document.getElementById('closeViewer'),
    storyImg: document.getElementById('currentStoryImage'),
    timeLeft: document.getElementById('storyTime'),
    counter: document.getElementById('storyCounter'),
    prevBtn: document.getElementById('prevStoryBtn'),
    nextBtn: document.getElementById('nextStoryBtn'),
    progressBars: document.getElementById('progressBars'),
    clearBtn: document.getElementById('clearStorageBtn')
};

document.addEventListener('DOMContentLoaded', () => {
    loadStories();
    setupEvents();
    checkExpired();
});

function setupEvents() {
    el.addBtn.addEventListener('click', () => showModal(true));
    el.closeModal.addEventListener('click', () => showModal(false));
    el.selectBtn.addEventListener('click', () => el.imageInput.click());
    el.changeBtn.addEventListener('click', () => el.imageInput.click());
    el.imageInput.addEventListener('change', handleImage);
    el.cancelBtn.addEventListener('click', () => showModal(false));
    el.uploadBtn.addEventListener('click', uploadStory);
    el.closeViewer.addEventListener('click', () => showViewer(false));
    el.prevBtn.addEventListener('click', prevStory);
    el.nextBtn.addEventListener('click', nextStory);
    el.clearBtn.addEventListener('click', clearStories);

    ['dragover', 'dragleave', 'drop'].forEach(event => 
        el.uploadArea.addEventListener(event, handleDrag)
    );
    document.addEventListener('keydown', handleKeys);
    el.viewer.addEventListener('touchstart', e => touchStart = e.touches[0].clientX);
    el.viewer.addEventListener('touchend', e => {
        const diff = touchStart - e.changedTouches[0].clientX;
        Math.abs(diff) > 50 && (diff > 0 ? nextStory() : prevStory());
    });
    el.modal.addEventListener('click', e => e.target === el.modal && showModal(false));
    el.viewer.addEventListener('click', e => e.target === el.viewer && showViewer(false));
}

function loadStories() {
    const saved = localStorage.getItem(STORAGE_KEY);
    stories = saved ? JSON.parse(saved) : [];
    renderStories();
}

function saveStories() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stories));
}

function checkExpired() {
    const now = Date.now();
    const active = stories.filter(s => now - new Date(s.time).getTime() <= HOURS_24);
    if (active.length !== stories.length) {
        stories = active;
        saveStories();
        renderStories();
        notify(`${stories.length - active.length} historias expiradas`, 'info');
    }
}

function renderStories() {
    el.list.innerHTML = '';
    if (stories.length === 0) {
        el.empty.style.display = 'flex';
        el.list.appendChild(el.empty);
        return;
    }
    el.empty.style.display = 'none';

    stories.forEach((story, i) => {
        const hoursLeft = 24 - Math.floor((Date.now() - new Date(story.time).getTime()) / (60 * 60 * 1000));
        const item = document.createElement('div');
        item.className = 'story-item';
        item.innerHTML = `
            <div class="story-avatar">
                <img src="${story.img}" alt="Story">
                <div class="story-time">${hoursLeft}h</div>
            </div>
            <div class="story-username">Historia ${i + 1}</div>
        `;
        item.addEventListener('click', () => openStory(i));
        el.list.appendChild(item);
    });
}

function showModal(show) {
    el.modal.classList.toggle('active', show);
    if (!show) resetUpload();
}

function resetUpload() {
    el.uploadArea.style.display = 'block';
    el.previewCont.style.display = 'none';
    el.imageInput.value = '';
    el.previewImg.innerHTML = '';
}

function handleImage(e) {
    const file = e.target.files?.[0] || e.dataTransfer?.files?.[0];
    if (!file?.type.startsWith('image/')) return notify('Solo imágenes', 'error');
    if (file.size > 5e6) return notify('Máximo 5MB', 'error');
    const reader = new FileReader();
    reader.onload = e => showPreview(e.target.result);
    reader.readAsDataURL(file);
}
function handleDrag(e) {
    e.preventDefault();
    if (e.type === 'dragover') el.uploadArea.classList.add('drag-over');
    if (e.type === 'dragleave') el.uploadArea.classList.remove('drag-over');
    if (e.type === 'drop') {
        el.uploadArea.classList.remove('drag-over');
        handleImage(e);
    }
}

function showPreview(imgData) {
    const img = new Image();
    img.onload = () => {
        if (img.width > 1080 || img.height > 1920) {
            return notify('Máximo 1080x1920px', 'error');
        }
        el.uploadArea.style.display = 'none';
        el.previewCont.style.display = 'block';
        el.previewImg.innerHTML = `<img src="${imgData}" alt="Preview">`;
    };
    img.src = imgData;
}

function uploadStory() {
    const img = el.previewImg.querySelector('img');
    if (!img) return notify('No hay imagen', 'error');
    
    stories.unshift({
        img: img.src,
        time: new Date().toISOString()
    });
    saveStories();
    renderStories();
    showModal(false);
    notify('¡Historia publicada!', 'success');
}

function showViewer(show) {
    el.viewer.classList.toggle('active', show);
    document.body.style.overflow = show ? 'hidden' : 'auto';
    if (show) startProgress();
    else stopProgress();
}

function openStory(index) {
    currentIndex = index;
    showViewer(true);
    showCurrentStory();
    setupProgress();
}

function showCurrentStory() {
    const story = stories[currentIndex];
    if (!story) return showViewer(false);
    el.storyImg.src = story.img;
    const hoursLeft = 24 - Math.floor((Date.now() - new Date(story.time).getTime()) / (60 * 60 * 1000));
    el.timeLeft.textContent = `${hoursLeft}h`;
    el.counter.textContent = `${currentIndex + 1}/${stories.length}`;
}

function setupProgress() {
    el.progressBars.innerHTML = stories.map(() => 
        '<div class="progress-bar-story"><div class="progress-fill-story"></div></div>'
    ).join('');
    updateProgress();
}

function updateProgress() {
    document.querySelectorAll('.progress-fill-story').forEach((bar, i) => {
        bar.style.width = i < currentIndex ? '100%' : i === currentIndex ? '0%' : '0%';
    });
}

function startProgress() {
    stopProgress();
    interval = setInterval(() => {
        const bar = document.querySelector(`.progress-fill-story:nth-child(${currentIndex + 1})`);
        if (bar) {
            const width = parseFloat(bar.style.width) || 0;
            bar.style.width = `${width + (100 / 300)}%`;
            if (width >= 100) nextStory();
        }
    }, 10);
}

function stopProgress() {
    if (interval) clearInterval(interval);
    interval = null;
}

function resetProgress() {
    stopProgress();
    startProgress();
}

function prevStory() {
    if (currentIndex > 0) {
        currentIndex--;
        showCurrentStory();
        updateProgress();
        resetProgress();
    }
}

function nextStory() {
    if (currentIndex < stories.length - 1) {
        currentIndex++;
        showCurrentStory();
        updateProgress();
        resetProgress();
    } else {
        showViewer(false);
    }
}

// Teclado
function handleKeys(e) {
    if (!el.viewer.classList.contains('active')) return;
    if (e.key === 'ArrowLeft') prevStory();
    if (e.key === 'ArrowRight' || e.key === ' ') nextStory();
    if (e.key === 'Escape') showViewer(false);
}


function clearStories() {
    if (!stories.length || !confirm(`¿Eliminar ${stories.length} historias?`)) return;
    stories = [];
    saveStories();
    renderStories();
    notify('Historias eliminadas', 'success');
}
function notify(msg, type = 'info') {
    const icons = { error: 'exclamation-circle', success: 'check-circle', info: 'info-circle' };
    const colors = { error: '#ff6b6b', success: '#2ecc71', info: '#3498db' };
    
    const notif = document.createElement('div');
    notif.className = 'notification';
    notif.style.cssText = `
        position: fixed; top: 20px; right: 20px; background: white;
        padding: 15px 20px; border-radius: 10px; box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        border-left: 4px solid ${colors[type]}; z-index: 9999; transform: translateX(150%);
        transition: transform 0.3s ease; display: flex; align-items: center; gap: 10px;
    `;
    notif.innerHTML = `<i class="fas fa-${icons[type]}"></i><span>${msg}</span>`;
    document.body.appendChild(notif);
    setTimeout(() => notif.style.transform = 'translateX(0)', 10);
    setTimeout(() => {
        notif.style.transform = 'translateX(150%)';
        setTimeout(() => notif.remove(), 300);
    }, 4000);
}
setInterval(checkExpired, 60000);