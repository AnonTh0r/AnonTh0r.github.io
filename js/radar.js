/* 16-Dimension Listening Index Radar Chart (editorial print style) */
(() => {
  const DIMENSIONS = [
    '旋律', '和声', '节奏', '推进',
    '层次', '编曲', '配器', '演奏',
    '音色', '录音', '混音', 'VOCAL',
    '词作', '曲序', '美学', '影响'
  ];

  const GRADE_SCORE = {
    'S+': 1.0,
    'S': 0.94,
    'S-': 0.88,
    'A+': 0.82,
    'A': 0.74,
    'A-': 0.67,
    'B+': 0.59,
    'B': 0.51,
    'B-': 0.43,
    'C+': 0.35,
    'C': 0.27,
    'C-': 0.20,
    'D': 0.14
  };

  const VALID_GRADES = Object.keys(GRADE_SCORE);

  function gradeToScore(grade) {
    const key = String(grade || 'A').trim().toUpperCase();
    return GRADE_SCORE[key] ?? 0.74;
  }

  function isSGrade(grade) {
    return String(grade || '').trim().toUpperCase().startsWith('S');
  }

  function el(tag, attrs = {}, text) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function render(container, items) {
    if (!container) return;
    const list = DIMENSIONS.map((label, idx) => {
      const found = Array.isArray(items)
        ? items.find((d) => d && d.label === label) || items[idx]
        : items && items[label]
          ? { label, grade: items[label] }
          : null;
      const grade = (found && found.grade ? String(found.grade).trim().toUpperCase() : 'A');
      return { label, grade, score: gradeToScore(grade) };
    });

    const W = 680;
    const H = 640;
    const cx = W / 2;
    const cy = H / 2;
    const R = 192;
    const rings = 6;
    const n = list.length;

    const svg = el('svg', {
      viewBox: `0 0 ${W} ${H}`,
      class: 'radar-svg',
      role: 'img',
      'aria-label': '十六维听感雷达图'
    });

    // Concentric 16-sided rings
    for (let rIdx = 1; rIdx <= rings; rIdx++) {
      const rr = (R * rIdx) / rings;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
        pts.push(`${(cx + rr * Math.cos(angle)).toFixed(2)},${(cy + rr * Math.sin(angle)).toFixed(2)}`);
      }
      svg.appendChild(el('polygon', {
        points: pts.join(' '),
        class: rIdx === rings ? 'radar-ring radar-ring-outer' : 'radar-ring'
      }));
    }

    // Radial spokes
    for (let i = 0; i < n; i++) {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
      svg.appendChild(el('line', {
        x1: cx,
        y1: cy,
        x2: (cx + R * Math.cos(angle)).toFixed(2),
        y2: (cy + R * Math.sin(angle)).toFixed(2),
        class: 'radar-spoke'
      }));
    }

    // Data polygon
    const dataPts = list.map((item, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
      const rr = R * item.score;
      return `${(cx + rr * Math.cos(angle)).toFixed(2)},${(cy + rr * Math.sin(angle)).toFixed(2)}`;
    });
    svg.appendChild(el('polygon', {
      points: dataPts.join(' '),
      class: 'radar-area'
    }));

    // Perimeter labels + grades
    list.forEach((item, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);

      const labelR = R + 48;
      const lx = cx + labelR * cos;
      const ly = cy + labelR * sin;

      let anchor = 'middle';
      if (cos > 0.28) anchor = 'start';
      else if (cos < -0.28) anchor = 'end';

      // Position grade between ring and label, or stacked cleanly like the editorial reference
      const isTopOrBottom = Math.abs(cos) < 0.25;
      const isLeftRight = Math.abs(sin) < 0.25;

      const group = el('g', { class: 'radar-axis-group' });
      const title = el('title', {}, `${item.label}：${item.grade}`);
      group.appendChild(title);

      if (isTopOrBottom) {
        const gradeY = sin < 0 ? cy - R - 24 : cy + R + 34;
        const labelY = sin < 0 ? cy - R - 54 : cy + R + 60;
        group.appendChild(el('text', {
          x: lx.toFixed(1),
          y: labelY.toFixed(1),
          'text-anchor': 'middle',
          class: 'radar-label'
        }, item.label));
        group.appendChild(el('text', {
          x: lx.toFixed(1),
          y: gradeY.toFixed(1),
          'text-anchor': 'middle',
          class: isSGrade(item.grade) ? 'radar-grade is-s' : 'radar-grade'
        }, item.grade));
      } else if (isLeftRight) {
        const gradeX = cos > 0 ? cx + R + 26 : cx - R - 26;
        const labelX = cos > 0 ? cx + R + 74 : cx - R - 74;
        group.appendChild(el('text', {
          x: gradeX.toFixed(1),
          y: (ly + 6).toFixed(1),
          'text-anchor': anchor,
          class: isSGrade(item.grade) ? 'radar-grade is-s' : 'radar-grade'
        }, item.grade));
        group.appendChild(el('text', {
          x: labelX.toFixed(1),
          y: (ly + 5).toFixed(1),
          'text-anchor': anchor,
          class: 'radar-label'
        }, item.label));
      } else {
        const gR = R + 26;
        const lR = R + 60;
        const gx = cx + gR * cos;
        const gy = cy + gR * sin + (sin > 0 ? 12 : -4);
        const tx = cx + lR * cos;
        const ty = cy + lR * sin + (sin > 0 ? 16 : -6);

        group.appendChild(el('text', {
          x: gx.toFixed(1),
          y: gy.toFixed(1),
          'text-anchor': anchor,
          class: isSGrade(item.grade) ? 'radar-grade is-s' : 'radar-grade'
        }, item.grade));
        group.appendChild(el('text', {
          x: tx.toFixed(1),
          y: ty.toFixed(1),
          'text-anchor': anchor,
          class: 'radar-label'
        }, item.label));
      }

      svg.appendChild(group);
    });

    container.replaceChildren(svg);
  }

  window.MapleRadar = {
    DIMENSIONS,
    VALID_GRADES,
    render
  };
})();
