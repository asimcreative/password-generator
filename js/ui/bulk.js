/**
 * Renders the bulk list. Each row has its own copy button; values are set
 * with textContent only.
 *
 * @param {HTMLOListElement} list
 * @param {string[]} items
 * @param {(value: string, index: number) => void} onCopy
 */
export function renderBulk(list, items, onCopy) {
  const rows = items.map((value, index) => {
    const li = document.createElement('li');
    const code = document.createElement('code');
    code.textContent = value;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'icon-btn';
    button.setAttribute('aria-label', `Copy item ${index + 1}`);
    button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>';
    button.addEventListener('click', () => onCopy(value, index));

    li.append(code, button);
    return li;
  });
  list.replaceChildren(...rows);
}
