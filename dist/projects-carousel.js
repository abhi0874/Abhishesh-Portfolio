// Keep project details in the DOM so their links and fragment IDs stay stable.
(() => {
  const root = document.querySelector('.arc-carousel');
  const stage = root.querySelector('.arc-stage');
  const cards = [...stage.querySelectorAll('.arc-card')];
  const details = cards.map(card => document.getElementById(card.dataset.project));
  const status = root.querySelector('.arc-status');
  const count = cards.length;
  let current = 0;
  let spacing = 1;
  let gesture = null;
  let suppressClick = false;
  const wrap = index => ((index % count) + count) % count;

  function layout(offset = 0) {
    spacing = cards[0].offsetWidth * 1.08;
    cards.forEach((card, index) => {
      const distance = wrap(index - current + offset + count / 2) - count / 2;
      const abs = Math.abs(distance);
      card.style.setProperty('--x', distance * spacing + 'px');
      card.style.setProperty('--y', Math.min(160, distance ** 2 * 28) + 'px');
      card.style.setProperty('--angle', Math.max(-38, Math.min(38, distance * 12)) + 'deg');
      card.style.zIndex = Math.round(100 - abs * 10);
      card.style.visibility = abs > 3.2 ? 'hidden' : 'visible';
      card.style.opacity = abs > 3 ? '0' : index === current ? '1' : '0.38';
    });
  }

  function select(index) {
    current = wrap(index);
    cards.forEach((card, i) => {
      details[i].hidden = i !== current;
      card.tabIndex = i === current ? 0 : -1;
      card.setAttribute('aria-current', String(i === current));
    });
    status.textContent = String(current + 1).padStart(2, '0') + ' / ' + count;
    status.setAttribute('aria-label', 'Project ' + (current + 1) + ' of ' + count + ': ' + details[current].querySelector('h3').textContent);
    layout();
  }
  root.querySelectorAll('[data-step]').forEach(button =>
    button.addEventListener('click', () => select(current + Number(button.dataset.step))));
  cards.forEach((card, index) => card.addEventListener('click', () => {
    if (!suppressClick) select(index);
  }));
  stage.addEventListener('keydown', event => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = {ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: count - 1}[event.key];
    select(index);
    cards[current].focus({preventScroll:true});
  });
  stage.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    gesture = {id:event.pointerId, start:event.clientX, delta:0, moved:false};
    suppressClick = false;
  });
  stage.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId) return;
    gesture.delta = event.clientX - gesture.start;
    if (!gesture.moved && Math.abs(gesture.delta) < 6) return;
    gesture.moved = true;
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('dragging');
    layout(gesture.delta / spacing);
  });
  function release(event) {
    if (gesture?.id !== event.pointerId) return;
    const {delta, moved} = gesture;
    gesture = null;
    stage.classList.remove('dragging');
    suppressClick = moved;
    const steps = Math.abs(delta) > spacing * .17 ? Math.sign(delta) * Math.max(1, Math.round(Math.abs(delta) / spacing)) : 0;
    select(current - (event.type === 'pointerup' ? steps : 0));
    setTimeout(() => { suppressClick = false; }, 0);
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  function followFragment() {
    const index = details.findIndex(panel => '#' + panel.id === location.hash);
    if (index >= 0) { select(index); stage.scrollIntoView({block:'start'}); }
  }
  new ResizeObserver(() => layout()).observe(stage);
  select(0);
  // Project-specific entry links open the carousel at its first card.
  if (details.some(panel => '#' + panel.id === location.hash)) {
    document.querySelector('#welcome').addEventListener('close', () => {
      history.replaceState(null, '', '#work');
      stage.scrollIntoView({block:'start'});
    }, {once:true});
  }
  window.addEventListener('hashchange', followFragment);
})();
