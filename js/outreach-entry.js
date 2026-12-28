// Only extend the adult dashboard. Keep the welcome screen and intro intact.
(() => {
  function mount() {
    const footer = document.querySelector('#homeSection .mc-home-footer');
    if (!footer || footer.querySelector('[data-outreach]')) return;
    const link = document.createElement('a');
    link.href = 'https://mindcheck-outreach.speakout-platform-api.workers.dev/outreach/';
    link.dataset.outreach = 'true';
    link.textContent = 'Outreach';
    link.setAttribute('aria-label','MindCheck Outreach for organisations');
    footer.append(link);
    footer.style.gridTemplateColumns = 'repeat(5,minmax(0,1fr))';
  }
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded',mount);
  else mount();
})();
