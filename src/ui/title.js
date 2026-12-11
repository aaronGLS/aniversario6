/** @param {HTMLElement} heading @param {string} text @param {number} leadWords */
export function setTitle(heading, text, leadWords) {
  const words = text.split(' ');
  const cadence = document.createElement('span');
  cadence.className = 'cadencia';
  cadence.textContent = words.slice(leadWords).join(' ');
  heading.replaceChildren(words.slice(0, leadWords).join(' ') + ' ', cadence);
}
