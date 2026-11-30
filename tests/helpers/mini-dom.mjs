/**
 * Lightweight DOM simulator for testing Chrome extension content-script extractors
 * against realistic ChatGPT, Claude, Gemini, and Grok HTML structures.
 */

function parseSimpleSelector(part) {
  const tokens = [];
  let rest = part.trim();
  if (!rest) return tokens;

  const tagMatch = rest.match(/^([a-zA-Z][a-zA-Z0-9-]*)/);
  if (tagMatch) {
    tokens.push({ type: "tag", value: tagMatch[1].toLowerCase() });
    rest = rest.slice(tagMatch[1].length);
  }

  while (rest.length > 0) {
    if (rest[0] === "#") {
      const m = rest.match(/^#([a-zA-Z0-9_-]+)/);
      if (!m) break;
      tokens.push({ type: "id", value: m[1] });
      rest = rest.slice(m[0].length);
    } else if (rest[0] === ".") {
      const m = rest.match(/^\.([a-zA-Z0-9_-]+)/);
      if (!m) break;
      tokens.push({ type: "class", value: m[1] });
      rest = rest.slice(m[0].length);
    } else if (rest[0] === "[") {
      const m = rest.match(/^\[([a-zA-Z0-9_-]+)(?:([\^*]?=)['"]?([^'"\]]*)['"]?)?\]/);
      if (!m) break;
      tokens.push({ type: "attr", name: m[1], op: m[2] || null, value: m[3] ?? null });
      rest = rest.slice(m[0].length);
    } else {
      break;
    }
  }
  return tokens;
}

function matchesSimple(el, part) {
  if (!el || el.nodeType !== 1) return false;
  const tokens = parseSimpleSelector(part);
  if (tokens.length === 0) return false;

  for (const t of tokens) {
    if (t.type === "tag" && el.tagName.toLowerCase() !== t.value) return false;
    if (t.type === "id" && el.getAttribute("id") !== t.value) return false;
    if (t.type === "class") {
      const classes = (el.className || "").split(/\s+/).filter(Boolean);
      if (!classes.includes(t.value)) return false;
    }
    if (t.type === "attr") {
      const actual = el.getAttribute(t.name);
      if (t.op === null) {
        if (actual === null || actual === undefined) return false;
      } else if (t.op === "=") {
        if (actual !== t.value) return false;
      } else if (t.op === "^=") {
        if (!actual || !actual.startsWith(t.value)) return false;
      } else if (t.op === "*=") {
        if (!actual || !actual.includes(t.value)) return false;
      }
    }
  }
  return true;
}

function matchesSelector(el, selector) {
  const commaParts = selector.split(",").map((s) => s.trim()).filter(Boolean);
  for (const branch of commaParts) {
    const chain = branch.split(/\s+/).filter(Boolean);
    if (chain.length === 0) continue;
    if (!matchesSimple(el, chain[chain.length - 1])) continue;
    let current = el.parentElement;
    let idx = chain.length - 2;
    while (idx >= 0 && current) {
      if (matchesSimple(current, chain[idx])) {
        idx--;
      }
      current = current.parentElement;
    }
    if (idx < 0) return true;
  }
  return false;
}

export class MiniTextNode {
  constructor(value) {
    this.nodeType = 3;
    this.nodeValue = value;
    this.textContent = value;
    this.parentElement = null;
  }
}

export class MiniElement {
  constructor(tagName, attrs = {}, children = []) {
    this.nodeType = 1;
    this.tagName = tagName.toUpperCase();
    this.attributes = { ...attrs };
    this.className = attrs.class || "";
    this.childNodes = [];
    this.parentElement = null;
    for (const child of children) {
      this.appendChild(child);
    }
  }

  appendChild(child) {
    if (typeof child === "string") {
      const txt = new MiniTextNode(child);
      txt.parentElement = this;
      this.childNodes.push(txt);
    } else if (child) {
      child.parentElement = this;
      this.childNodes.push(child);
    }
    return child;
  }

  get children() {
    return this.childNodes.filter((c) => c.nodeType === 1);
  }

  get firstElementChild() {
    return this.children[0] || null;
  }

  get previousElementSibling() {
    if (!this.parentElement) return null;
    const siblings = this.parentElement.children;
    const idx = siblings.indexOf(this);
    return idx > 0 ? siblings[idx - 1] : null;
  }

  getAttribute(name) {
    if (name === "class") return this.className || this.attributes.class || null;
    return this.attributes[name] !== undefined ? String(this.attributes[name]) : null;
  }

  get textContent() {
    return this.childNodes.map((c) => c.textContent).join("");
  }

  get innerText() {
    return this.childNodes
      .map((c) => (c.nodeType === 3 ? c.nodeValue : c.innerText))
      .join(this.tagName === "DIV" || this.tagName === "P" ? "" : "");
  }

  contains(other) {
    if (other === this) return true;
    for (const c of this.children) {
      if (c === other || c.contains(other)) return true;
    }
    return false;
  }

  closest(selector) {
    if (matchesSelector(this, selector)) return this;
    let cur = this.parentElement;
    while (cur) {
      if (matchesSelector(cur, selector)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  querySelectorAll(selector) {
    const results = [];
    const walk = (node) => {
      for (const child of node.children) {
        if (matchesSelector(child, selector)) {
          results.push(child);
        }
        walk(child);
      }
    };
    walk(this);
    return results;
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
}

export function h(tag, attrs = {}, ...children) {
  const flat = children.flat(Infinity).filter((c) => c !== null && c !== undefined);
  return new MiniElement(tag, attrs, flat);
}

export function createDocument(rootEl) {
  return {
    body: rootEl,
    querySelectorAll: (sel) => rootEl.querySelectorAll(sel),
    querySelector: (sel) => rootEl.querySelector(sel),
  };
}
