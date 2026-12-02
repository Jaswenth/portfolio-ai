(() => {
  const splash = document.querySelector('.control-splash');
  const video = splash?.querySelector('video');
  const cue = splash?.querySelector('.control-splash-cue');
  const project = document.querySelector('#project-content');
  if (!splash || !video || !cue || !project) return;

  if (!window.location.hash) {
    window.history.scrollRestoration = 'manual';
    window.addEventListener('pageshow', () => window.scrollTo(0, 0), { once: true });
  }
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;

  const finish = () => splash.classList.add('is-finished');
  video.addEventListener('playing', () => splash.classList.add('is-playing'), { once: true });
  video.addEventListener('ended', finish, { once: true });
  video.addEventListener('error', finish, { once: true });

  window.setTimeout(() => {
    const playback = video.play();
    if (playback) playback.catch(finish);
  }, 1050);

  let entering = false;
  const enterProject = () => {
    if (entering) return;
    entering = true;
    if (!video.ended) video.pause();
    finish();
    window.scrollTo({ top: project.getBoundingClientRect().top + window.scrollY, behavior: 'smooth' });
  };

  window.addEventListener('scroll', () => {
    if (window.scrollY >= project.offsetTop - 2) entering = false;
  }, { passive: true });

  window.addEventListener('wheel', event => {
    if (event.deltaY <= 0 || window.scrollY > 12) return;
    event.preventDefault();
    enterProject();
  }, { passive: false });

  let touchStartY = null;
  splash.addEventListener('touchstart', event => {
    touchStartY = event.touches[0]?.clientY ?? null;
  }, { passive: true });
  splash.addEventListener('touchend', event => {
    if (touchStartY === null || window.scrollY > 12) return;
    const touchEndY = event.changedTouches[0]?.clientY ?? touchStartY;
    if (touchStartY - touchEndY < 35) return;
    if (event.cancelable) event.preventDefault();
    enterProject();
  }, { passive: false });

  cue.addEventListener('click', () => {
    if (!video.ended) video.pause();
    finish();
  });
})();
