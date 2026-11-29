'use strict';

const conceptTabs = [...document.querySelectorAll('.concept-tabs [role="tab"]')];

function selectConceptTab(index, focus = false) {
  conceptTabs.forEach((tab, current) => {
    const selected = current === index;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
  });
  if (focus) conceptTabs[index].focus();
}

conceptTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectConceptTab(index));
  tab.addEventListener('keydown', event => {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % conceptTabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + conceptTabs.length) % conceptTabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = conceptTabs.length - 1;
    else return;
    event.preventDefault();
    selectConceptTab(next, true);
  });
});
