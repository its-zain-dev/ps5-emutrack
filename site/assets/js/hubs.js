// The static cards remain visible and usable when JavaScript is unavailable.
const hub = document.querySelector('[data-hub]');
const field = hub?.querySelector('#hub-filter-input');
if (hub && field) {
  const groups = [...hub.querySelectorAll('[data-hub-group]')];
  const cards = [...hub.querySelectorAll('[data-hub-card]')];
  const indexed = cards.map(card => ({ card, text: card.textContent.toLowerCase() }));
  const run = () => {
    const words = field.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let visible = 0;
    for (const { card, text } of indexed) {
      card.hidden = !words.every(word => text.includes(word));
      if (!card.hidden) visible++;
    }
    for (const group of groups) {
      const count = [...group.querySelectorAll('[data-hub-card]')].filter(card => !card.hidden).length;
      group.hidden = !count;
      group.querySelector('[data-group-count]').textContent = String(count);
    }
    hub.querySelector('[data-hub-count]').textContent = `${visible} of ${cards.length} results`;
    hub.querySelector('[data-hub-empty]').hidden = visible > 0;
  };
  hub.querySelector('[data-hub-filter]').hidden = false;
  field.addEventListener('input', run);
  run();
}
