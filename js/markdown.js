/* Safe, zero-dependency Markdown renderer using DOM nodes (no unsafe innerHTML). */
(() => {
  function appendInline(parent, text) {
    const tokenRe = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
    let last = 0;
    let match;
    while ((match = tokenRe.exec(text)) !== null) {
      if (match.index > last) {
        parent.appendChild(document.createTextNode(text.slice(last, match.index)));
      }
      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        const el = document.createElement('strong');
        el.textContent = token.slice(2, -2);
        parent.appendChild(el);
      } else if (token.startsWith('*') && token.endsWith('*')) {
        const el = document.createElement('em');
        el.textContent = token.slice(1, -1);
        parent.appendChild(el);
      } else if (token.startsWith('`') && token.endsWith('`')) {
        const el = document.createElement('code');
        el.textContent = token.slice(1, -1);
        parent.appendChild(el);
      } else if (token.startsWith('[')) {
        const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
        if (m) {
          const href = m[2].trim();
          if (/^(https?:\/\/|\/|#)/i.test(href)) {
            const a = document.createElement('a');
            a.href = href;
            a.textContent = m[1];
            if (/^https?:\/\//i.test(href)) {
              a.target = '_blank';
              a.rel = 'noopener noreferrer';
            }
            parent.appendChild(a);
          } else {
            parent.appendChild(document.createTextNode(m[1]));
          }
        }
      }
      last = tokenRe.lastIndex;
    }
    if (last < text.length) {
      parent.appendChild(document.createTextNode(text.slice(last)));
    }
  }

  function renderToElement(container, markdown) {
    if (!container) return;
    const frag = document.createDocumentFragment();
    const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (!line.trim()) {
        i++;
        continue;
      }

      if (line.trim().startsWith('```')) {
        const codeLines = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        i++;
        const pre = document.createElement('pre');
        const code = document.createElement('code');
        code.textContent = codeLines.join('\n');
        pre.appendChild(code);
        frag.appendChild(pre);
        continue;
      }

      const hMatch = /^(#{1,3})\s+(.*)$/.exec(line);
      if (hMatch) {
        const level = Math.min(3, hMatch[1].length + 1);
        const h = document.createElement(`h${level}`);
        appendInline(h, hMatch[2].trim());
        frag.appendChild(h);
        i++;
        continue;
      }

      if (line.startsWith('>')) {
        const quoteLines = [];
        while (i < lines.length && lines[i].startsWith('>')) {
          quoteLines.push(lines[i].replace(/^>\s?/, ''));
          i++;
        }
        const bq = document.createElement('blockquote');
        const p = document.createElement('p');
        appendInline(p, quoteLines.join(' '));
        bq.appendChild(p);
        frag.appendChild(bq);
        continue;
      }

      if (/^[-*]\s+/.test(line)) {
        const ul = document.createElement('ul');
        while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
          const li = document.createElement('li');
          appendInline(li, lines[i].replace(/^[-*]\s+/, ''));
          ul.appendChild(li);
          i++;
        }
        frag.appendChild(ul);
        continue;
      }

      const paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(#{1,3}\s+|>\s?|[-*]\s+|```)/.test(lines[i])
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }
      const p = document.createElement('p');
      appendInline(p, paraLines.join(' '));
      frag.appendChild(p);
    }

    container.replaceChildren(frag);
  }

  window.MapleMarkdown = { renderToElement };
})();
