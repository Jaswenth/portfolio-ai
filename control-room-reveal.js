(() => {
  if (!('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const sections = document.querySelectorAll(
    '.control-room-page .project-heading, ' +
    '.control-room-page .control-film, ' +
    '.control-room-page .project-story, ' +
    '.control-room-page .control-section, ' +
    '.control-room-page .control-process, ' +
    '.control-room-page .control-result, ' +
    '.control-room-page .project-end'
  );
  sections.forEach(section => section.classList.add('reveal-section'));
  document.body.classList.add('reveal-ready');

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
  sections.forEach(section => observer.observe(section));
})();
