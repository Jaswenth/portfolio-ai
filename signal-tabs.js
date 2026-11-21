const processTabs = [...document.querySelectorAll('[role="tab"][aria-controls^="week-"]')];
const processPanels = processTabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

function selectProcessWeek(tab, { focus = false, updateHash = true } = {}) {
  processTabs.forEach((candidate, index) => {
    const selected = candidate === tab;
    candidate.setAttribute('aria-selected', String(selected));
    candidate.tabIndex = selected ? 0 : -1;
    processPanels[index].hidden = !selected;
  });
  if (focus) tab.focus();
  if (updateHash) history.replaceState(null, '', `#${tab.getAttribute('aria-controls')}`);
}

processTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectProcessWeek(tab));
  tab.addEventListener('keydown', (event) => {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % processTabs.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + processTabs.length) % processTabs.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = processTabs.length - 1;
    if (nextIndex === undefined) return;
    event.preventDefault();
    selectProcessWeek(processTabs[nextIndex], { focus: true });
  });
});

function selectHashWeek() {
  const tab = processTabs.find((candidate) => `#${candidate.getAttribute('aria-controls')}` === location.hash);
  if (tab) selectProcessWeek(tab, { updateHash: false });
}

selectHashWeek();
addEventListener('hashchange', selectHashWeek);
