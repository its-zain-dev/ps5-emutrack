// The same compact expanding search control on every page. No dependencies.
const slot = document.querySelector('[data-header-search]');
if (slot) {
  const form = slot.querySelector('form');
  const toggle = slot.querySelector('.header-search-toggle');
  const input = slot.querySelector('input');
  const go = slot.querySelector('.header-search-go');
  const close = slot.querySelector('.header-search-close');
  const params = new URLSearchParams(location.search);
  input.value = params.get('search') || params.get('q') || params.get('game') || '';
  let open = false;
  function setOpen(value, restoreFocus = false) {
    open = value;
    slot.classList.toggle('is-open', value);
    toggle.setAttribute('aria-expanded', String(value));
    toggle.setAttribute('aria-label', value ? 'Close search' : 'Open search');
    for (const element of [input, go, close]) element.tabIndex = value ? 0 : -1;
    if (value) {
      // Focus immediately, keeping mobile keyboards on a trusted click gesture.
      input.focus({preventScroll: true});
    } else if (restoreFocus) toggle.focus({preventScroll: true});
  }
  toggle.addEventListener('click', () => setOpen(!open, open));
  close.addEventListener('click', () => setOpen(false, true));
  form.addEventListener('submit', event => {
    if (!open || !input.value.trim()) { event.preventDefault(); setOpen(true); }
  });
  document.addEventListener('pointerdown', event => {
    if (open && !slot.contains(event.target)) setOpen(false);
  });
  // Escape closes the pill and returns focus to its circular trigger.
  document.addEventListener('keydown', event => {
    if (open && event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(false, true); }
  }, true);
  slot.addEventListener('focusout', event => {
    if (open && event.relatedTarget && !slot.contains(event.relatedTarget)) setOpen(false);
  });
}
