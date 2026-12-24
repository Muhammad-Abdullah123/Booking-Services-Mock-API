/**
 * Safe DOM element builders.
 * Every dynamic text value is assigned strictly via `textContent` so untrusted
 * input or API data can never be interpreted as executable HTML.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

export function isSafeAssetUrl(url) {
  if (typeof url !== 'string' || url.trim() === '') {
    return false;
  }
  const trimmed = url.trim();
  // Restrict to safe same-origin root-relative asset paths
  return trimmed.startsWith('/') && !trimmed.startsWith('//');
}

export function clearChildren(node) {
  if (!node) {
    return;
  }
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

export function createEl(tag, options = {}, children = []) {
  const el = document.createElement(tag);

  if (options.className) {
    el.className = options.className;
  }
  if (options.id) {
    el.id = options.id;
  }
  if (options.text !== undefined && options.text !== null) {
    el.textContent = String(options.text);
  }
  if (options.type) {
    el.setAttribute('type', options.type);
  }
  if (options.name) {
    el.setAttribute('name', options.name);
  }
  if (options.value !== undefined) {
    el.value = String(options.value);
  }
  if (options.placeholder) {
    el.setAttribute('placeholder', options.placeholder);
  }
  if (options.role) {
    el.setAttribute('role', options.role);
  }
  if (options.ariaLabel) {
    el.setAttribute('aria-label', options.ariaLabel);
  }
  if (options.for) {
    el.setAttribute('for', options.for);
  }
  if (options.disabled) {
    el.disabled = true;
  }
  if (options.required) {
    el.required = true;
  }
  if (options.attrs && typeof options.attrs === 'object') {
    for (const [key, val] of Object.entries(options.attrs)) {
      if (val !== undefined && val !== null) {
        el.setAttribute(key, String(val));
      }
    }
  }
  if (options.dataset && typeof options.dataset === 'object') {
    for (const [key, val] of Object.entries(options.dataset)) {
      if (val !== undefined && val !== null) {
        el.dataset[key] = String(val);
      }
    }
  }

  for (const child of children) {
    if (child !== null && child !== undefined) {
      el.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    }
  }

  return el;
}

export function createSvgGraphic(width, height, viewBox, shapes, className = '') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.6');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  if (className) {
    svg.setAttribute('class', className);
  }

  for (const shape of shapes) {
    const node = document.createElementNS(SVG_NS, shape.tag);
    for (const [attr, val] of Object.entries(shape.attrs)) {
      node.setAttribute(attr, String(val));
    }
    svg.appendChild(node);
  }

  return svg;
}
