const header = document.querySelector('[data-header]');
const button = document.querySelector('[data-menu-button]');
const nav = document.querySelector('[data-nav]');

const setHeader = () => header.classList.toggle('scrolled', window.scrollY > 24);
setHeader();
window.addEventListener('scroll', setHeader, { passive: true });

button.addEventListener('click', () => {
  const open = !nav.classList.contains('open');
  nav.classList.toggle('open', open);
  button.setAttribute('aria-expanded', String(open));
});

nav.addEventListener('click', (event) => {
  if (!event.target.closest('a')) return;
  nav.classList.remove('open');
  button.setAttribute('aria-expanded', 'false');
});

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));
} else {
  document.querySelectorAll('.reveal').forEach((element) => element.classList.add('visible'));
}

document.querySelectorAll('[data-audio]').forEach((player) => {
  const playButton = player.querySelector('[data-play]');
  if (!playButton) return;
  const idleLabel = playButton.querySelector('small').textContent;
  playButton.dataset.idleLabel = idleLabel;
  const controls = document.createElement('div');
  controls.className = 'audio-mini';
  controls.innerHTML = '<input type="range" min="0" max="1" step="0.1" value="0" disabled><span>0:00 / —</span>';
  const seek = controls.querySelector('input');
  const time = controls.querySelector('span');
  seek.setAttribute('aria-label', 'Перемотка: ' + (playButton.getAttribute('aria-label') || idleLabel));
  player.append(controls);
  const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const initialTime = Number(player.dataset.audioStart) || 0;
  const initialDuration = Number(player.dataset.audioDuration) || 0;
  if (initialDuration > initialTime) {
    seek.max = initialDuration;
    seek.value = initialTime;
    time.textContent = clock(initialTime) + ' / ' + clock(initialDuration);
  }

  playButton.addEventListener('click', () => {
    const audioSource = player.dataset.audio;

    if (audioSource) {
      let audio = player.querySelector('audio');
      if (!audio) {
        audio = new Audio(audioSource);
        audio.preload = 'none';
        player.append(audio);
        const start = Number(player.dataset.audioStart);
        if (start > 0) audio.addEventListener('loadedmetadata', () => {
          if (audio.duration > start) audio.currentTime = start;
        }, { once: true });
        const sync = () => {
          const ready = Number.isFinite(audio.duration) && audio.duration > 0;
          seek.disabled = !ready;
          seek.max = ready ? audio.duration : 1;
          seek.value = audio.currentTime;
          time.textContent = clock(audio.currentTime) + ' / ' + (ready ? clock(audio.duration) : '—');
        };
        ['loadedmetadata', 'durationchange', 'timeupdate', 'seeked', 'ended'].forEach(event => audio.addEventListener(event, sync));
        seek.addEventListener('input', () => { if (!seek.disabled) audio.currentTime = Number(seek.value); });
        audio.addEventListener('ended', () => {
          player.classList.remove('is-playing');
          playButton.querySelector('small').textContent = idleLabel;
        });
      }

      if (audio.paused) {
        document.querySelectorAll('[data-audio] audio').forEach((other) => {
          if (other === audio) return;
          other.pause();
          const otherPlayer = other.closest('[data-audio]');
          const otherButton = otherPlayer?.querySelector('[data-play]');
          otherPlayer?.classList.remove('is-playing');
          if (otherButton) otherButton.querySelector('small').textContent = otherButton.dataset.idleLabel;
        });
        audio.play().catch(() => {
          player.classList.remove('is-playing');
          playButton.querySelector('small').textContent = idleLabel;
        });
        player.classList.add('is-playing');
        playButton.querySelector('small').textContent = 'Пауза';
      } else {
        audio.pause();
        player.classList.remove('is-playing');
        playButton.querySelector('small').textContent = idleLabel;
      }
    }
  });
});
