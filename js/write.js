/* Web Writing Studio (/write/) - Authoring & GitHub API Publisher */
(() => {
  const OWNER = 'AnonTh0r';
  const REPO = 'AnonTh0r.github.io';
  const TOKEN_KEY = 'maple-gh-pat';
  const BRANCH_KEY = 'maple-gh-branch';

  const $ = (id) => document.getElementById(id);

  let mode = 'post';
  let siteIndex = { posts: [], reviews: [] };

  function slugify(text) {
    return String(text || '')
      .toLowerCase()
      .trim()
      .replace(/[^\w\u4e00-\u9fa5-]+/g, '-')
      .replace(/^-+|-+$/g, '') || `entry-${Date.now()}`;
  }

  function todayISO() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function setStatus(msg, isError = false) {
    const el = $('studioStatus');
    if (!el) return;
    el.textContent = msg;
    el.className = isError ? 'studio-status is-error' : 'studio-status';
  }

  function buildDimensionSelectors() {
    const grid = $('dimensionsGrid');
    if (!grid || !window.MapleRadar) return;
    const frag = document.createDocumentFragment();
    window.MapleRadar.DIMENSIONS.forEach((dim) => {
      const cell = document.createElement('div');
      cell.className = 'dim-cell';
      const label = document.createElement('label');
      label.textContent = dim;
      label.setAttribute('for', `dim-${dim}`);
      const select = document.createElement('select');
      select.id = `dim-${dim}`;
      select.dataset.dim = dim;
      window.MapleRadar.VALID_GRADES.forEach((g) => {
        const opt = document.createElement('option');
        opt.value = g;
        opt.textContent = g;
        if (g === 'A') opt.selected = true;
        select.appendChild(opt);
      });
      select.addEventListener('change', updatePreview);
      cell.appendChild(label);
      cell.appendChild(select);
      frag.appendChild(cell);
    });
    grid.replaceChildren(frag);
  }

  function getReviewDimensions() {
    const dims = {};
    document.querySelectorAll('#dimensionsGrid select').forEach((sel) => {
      dims[sel.dataset.dim] = sel.value;
    });
    return dims;
  }

  function buildPostMarkdown() {
    const title = $('postTitle').value.trim() || '未命名文章';
    const slug = $('postSlug').value.trim() || slugify(title);
    const date = $('postDate').value.trim() || todayISO();
    const tag = $('postTag').value.trim() || '随笔';
    const excerpt = $('postExcerpt').value.trim() || '';
    const body = $('postBody').value.trim();

    return {
      path: `content/posts/${date}-${slug}.md`,
      content: [
        '---',
        `slug: ${slug}`,
        `title: ${title}`,
        `date: ${date}`,
        `tag: ${tag}`,
        `excerpt: ${excerpt}`,
        '---',
        '',
        body,
        ''
      ].join('\n')
    };
  }

  function buildReviewMarkdown() {
    const title = $('revTitle').value.trim() || '未命名专辑';
    const slug = $('revSlug').value.trim() || slugify(title);
    const no = $('revNo').value.trim() || 'NO. 01';
    const genre = $('revGenre').value.trim() || 'ALBUM';
    const artist = $('revArtist').value.trim() || '未知音乐人';
    const year = $('revYear').value.trim() || String(new Date().getFullYear());
    const date = $('revDate').value.trim() || todayISO();
    const cover = $('revCover').value.trim() || '/images/reviews/anheqiao-north.svg';
    const noteLabel = $('revNoteLabel').value.trim() || '评分说明 / 十六维个人听感记录';
    const kicker = $('revKicker').value.trim() || 'A LISTENING NOTE';
    const articleTitle = $('revArticleTitle').value.trim() || title;
    const excerpt = $('revExcerpt').value.trim() || '';
    const body = $('revBody').value.trim();
    const dims = getReviewDimensions();

    const dimLines = Object.entries(dims).map(([k, v]) => `  ${k}: ${v}`);

    return {
      path: `content/reviews/${slug}.md`,
      content: [
        '---',
        `slug: ${slug}`,
        `no: ${no}`,
        `genre: ${genre}`,
        `title: ${title}`,
        `artist: ${artist}`,
        `year: ${year}`,
        `date: ${date}`,
        `cover: ${cover}`,
        `note_label: ${noteLabel}`,
        `kicker: ${kicker}`,
        `article_title: ${articleTitle}`,
        `excerpt: ${excerpt}`,
        'dimensions:',
        ...dimLines,
        '---',
        '',
        body,
        ''
      ].join('\n')
    };
  }

  function updatePreview() {
    const preview = $('studioPreview');
    if (!preview) return;

    if (mode === 'post') {
      const title = $('postTitle').value.trim() || '文章标题预览';
      const date = $('postDate').value.trim() || todayISO();
      const tag = $('postTag').value.trim() || '随笔';
      const body = $('postBody').value;

      const wrap = document.createElement('div');
      const meta = document.createElement('div');
      meta.className = 'entry-meta';
      meta.textContent = `${date.replace(/-/g, '.')} · ${tag}`;

      const h2 = document.createElement('h2');
      h2.className = 'article-head';
      h2.style.fontFamily = 'var(--serif)';
      h2.style.margin = '0 0 20px';
      h2.textContent = title;

      const prose = document.createElement('div');
      prose.className = 'prose';
      window.MapleMarkdown.renderToElement(prose, body);

      wrap.appendChild(meta);
      wrap.appendChild(h2);
      wrap.appendChild(prose);
      preview.replaceChildren(wrap);
    } else {
      const topbar = document.createElement('div');
      topbar.className = 'review-topbar';
      const left = document.createElement('span');
      left.textContent = `ALBUM REVIEW / ${$('revGenre').value.trim() || 'ALBUM'}`;
      const right = document.createElement('span');
      right.textContent = $('revNo').value.trim() || 'NO. 01';
      topbar.appendChild(left);
      topbar.appendChild(right);

      const hero = document.createElement('div');
      hero.className = 'review-hero';
      hero.style.gridTemplateColumns = '110px 1fr';
      const frame = document.createElement('div');
      frame.className = 'review-cover-frame';
      frame.style.width = '110px';
      frame.style.height = '110px';
      const img = document.createElement('img');
      img.src = $('revCover').value.trim() || '/images/reviews/anheqiao-north.svg';
      img.alt = $('revTitle').value.trim() || '专辑封面';
      frame.appendChild(img);

      const info = document.createElement('div');
      info.className = 'review-hero-info';
      const h2 = document.createElement('h2');
      h2.className = 'review-title';
      h2.style.fontSize = '26px';
      h2.textContent = $('revTitle').value.trim() || '专辑名称';
      const artist = document.createElement('p');
      artist.className = 'review-artist';
      artist.textContent = `${$('revArtist').value.trim() || '音乐人'} · ${$('revYear').value.trim() || '2026'}`;
      info.appendChild(h2);
      info.appendChild(artist);
      hero.appendChild(frame);
      hero.appendChild(info);

      const radarBox = document.createElement('div');
      radarBox.className = 'radar-wrap';
      window.MapleRadar.render(radarBox, getReviewDimensions());

      const noteHead = document.createElement('h3');
      noteHead.className = 'review-note-heading';
      noteHead.style.fontSize = '22px';
      noteHead.textContent = $('revArticleTitle').value.trim() || '乐评标题';

      const prose = document.createElement('div');
      prose.className = 'prose';
      window.MapleMarkdown.renderToElement(prose, $('revBody').value);

      preview.replaceChildren(topbar, hero, radarBox, noteHead, prose);
    }
  }

  function switchMode(next) {
    mode = next;
    $('tabPost').classList.toggle('is-active', mode === 'post');
    $('tabReview').classList.toggle('is-active', mode === 'review');
    $('postForm').hidden = mode !== 'post';
    $('reviewForm').hidden = mode !== 'review';
    updatePreview();
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return btoa(binary);
  }

  async function githubPutFile(token, branch, path, contentBase64, message) {
    const api = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${path}`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json'
    };

    let sha;
    const check = await fetch(`${api}?ref=${encodeURIComponent(branch)}`, { headers });
    if (check.ok) {
      const existing = await check.json();
      sha = existing.sha;
    }

    const res = await fetch(api, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message,
        content: contentBase64,
        branch,
        ...(sha ? { sha } : {})
      })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `GitHub API 错误 (${res.status})`);
    }
    return res.json();
  }

  async function handlePublish() {
    const token = ($('ghToken').value || '').trim();
    const branch = ($('ghBranch').value || 'master').trim();
    if (!token) {
      setStatus('请先在上方填写 GitHub Fine-grained PAT（仅保存在当前浏览器 localStorage）。', true);
      $('ghSettings').open = true;
      return;
    }

    try {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(BRANCH_KEY, branch);
    } catch (_) {}

    const payload = mode === 'post' ? buildPostMarkdown() : buildReviewMarkdown();
    setStatus(`正在提交到 GitHub (${branch})...`);

    try {
      await githubPutFile(
        token,
        branch,
        payload.path,
        utf8ToBase64(payload.content),
        `content: publish ${payload.path}`
      );
      setStatus(`已提交 ${payload.path} 到 ${branch} 分支！GitHub Actions 将在约 30 秒内自动重新构建并上线。`);
    } catch (err) {
      setStatus(`发布失败：${err.message}`, true);
    }
  }

  function handleDownload() {
    const payload = mode === 'post' ? buildPostMarkdown() : buildReviewMarkdown();
    const blob = new Blob([payload.content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = payload.path.split('/').pop();
    a.click();
    URL.revokeObjectURL(url);
    setStatus(`已下载 ${a.download}`);
  }

  async function handleCoverUpload(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const token = ($('ghToken').value || '').trim();
    const branch = ($('ghBranch').value || 'master').trim();
    if (!token) {
      setStatus('上传封面图片到仓库需要先填写 GitHub PAT；也可以直接粘贴外部图片链接。', true);
      $('ghSettings').open = true;
      return;
    }
    const slug = $('revSlug').value.trim() || slugify($('revTitle').value) || `cover-${Date.now()}`;
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const repoPath = `images/reviews/${slug}.${ext}`;

    setStatus(`正在上传封面 ${repoPath}...`);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = String(reader.result).split(',')[1];
        await githubPutFile(token, branch, repoPath, base64, `media: add ${repoPath}`);
        $('revCover').value = `/${repoPath}`;
        updatePreview();
        setStatus(`封面已上传至 /${repoPath}`);
      } catch (err) {
        setStatus(`封面上传失败：${err.message}`, true);
      }
    };
    reader.readAsDataURL(file);
  }

  async function fetchMusicBrainz(encoded) {
    const url = `https://musicbrainz.org/ws/2/release-group/?query=${encoded}&fmt=json&limit=12`;
    let res = await fetch(url, { headers: { Accept: 'application/json' } }).catch(() => null);
    if (res && res.status === 503) {
      await new Promise((r) => setTimeout(r, 700));
      res = await fetch(url, { headers: { Accept: 'application/json' } }).catch(() => null);
    }
    return res && res.ok ? res.json() : { 'release-groups': [] };
  }

  async function handleCoverSearch() {
    const query = ($('coverSearchInput').value || `${$('revTitle').value} ${$('revArtist').value}`).trim();
    const box = $('coverResults');
    if (!query) {
      setStatus('请先输入专辑名、歌曲名或歌手名再搜索封面。', true);
      return;
    }

    setStatus(`正在搜索「${query}」的专辑封面...`);
    box.hidden = false;
    box.textContent = '搜索中...';

    try {
      const encoded = encodeURIComponent(query);
      const [albumRes, songRes, mbData] = await Promise.all([
        fetch(`https://itunes.apple.com/search?term=${encoded}&media=music&entity=album&limit=6`).catch(() => null),
        fetch(`https://itunes.apple.com/search?term=${encoded}&media=music&entity=song&limit=6`).catch(() => null),
        fetchMusicBrainz(encoded)
      ]);
      const [albumData, songData] = await Promise.all([
        albumRes && albumRes.ok ? albumRes.json() : { results: [] },
        songRes && songRes.ok ? songRes.json() : { results: [] }
      ]);
      const seen = new Set();
      const items = [];

      [...(albumData.results || []), ...(songData.results || [])].forEach((item) => {
        const album = item.collectionName || item.trackName;
        const art = item.artworkUrl100;
        if (!album || !art) return;
        const key = `${album.toLowerCase()}-${(item.artistName || '').toLowerCase()}`;
        if (seen.has(key)) return;
        seen.add(key);
        items.push({
          album,
          artist: item.artistName || '',
          year: item.releaseDate ? item.releaseDate.slice(0, 4) : '',
          genre: item.primaryGenreName ? item.primaryGenreName.toUpperCase() : '',
          cover: art.replace(/100x100bb\.(jpg|png)$/i, '600x600bb.$1'),
          source: 'iTunes'
        });
      });

      (mbData['release-groups'] || []).forEach((rg) => {
        const album = rg.title;
        if (!album || !rg.id) return;
        const artistCredit = (rg['artist-credit'] || []).map((a) => a.name).join(' / ');
        const key = `${album.toLowerCase()}-${artistCredit.toLowerCase()}`;
        if (seen.has(key)) return;
        seen.add(key);
        items.push({
          album,
          artist: artistCredit,
          year: rg['first-release-date'] ? rg['first-release-date'].slice(0, 4) : '',
          genre: (rg['primary-type'] || 'ALBUM').toUpperCase(),
          cover: `https://coverartarchive.org/release-group/${rg.id}/front-500`,
          source: 'MusicBrainz'
        });
      });

      if (!items.length) {
        box.textContent = '未找到匹配的专辑封面，可以换个关键词或直接粘贴图片链接。';
        setStatus('未找到匹配的专辑封面。');
        return;
      }

      const frag = document.createDocumentFragment();
      items.slice(0, 12).forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cover-result-btn';
        btn.title = `${item.album} - ${item.artist} (${item.source})`;

        const img = document.createElement('img');
        img.src = item.cover;
        img.alt = item.album;
        img.loading = 'lazy';
        img.addEventListener('error', () => {
          btn.remove();
        });

        const titleEl = document.createElement('span');
        titleEl.className = 'cover-result-title';
        titleEl.textContent = item.album;

        const subEl = document.createElement('span');
        subEl.className = 'cover-result-sub';
        subEl.textContent = `${item.artist}${item.year ? ` · ${item.year}` : ''}`;

        btn.appendChild(img);
        btn.appendChild(titleEl);
        btn.appendChild(subEl);

        btn.addEventListener('click', () => {
          $('revCover').value = item.cover;
          if (!$('revTitle').value.trim()) $('revTitle').value = item.album;
          if (!$('revArtist').value.trim() && item.artist) $('revArtist').value = item.artist;
          if (!$('revYear').value.trim() && item.year) $('revYear').value = item.year;
          if (!$('revGenre').value.trim() && item.genre) $('revGenre').value = item.genre;
          updatePreview();
          setStatus(`已选用封面：${item.album}（${item.artist} · ${item.source}）`);
        });

        frag.appendChild(btn);
      });

      box.replaceChildren(frag);
      setStatus(`已检索 iTunes + MusicBrainz，点击下方结果即可选用封面。`);
    } catch (err) {
      box.textContent = '';
      box.hidden = true;
      setStatus(`封面搜索失败：${err.message}`, true);
    }
  }

  function populateExistingSelect() {
    const select = $('loadExisting');
    if (!select) return;
    const frag = document.createDocumentFragment();
    const blank = document.createElement('option');
    blank.value = '';
    blank.textContent = '新建内容...';
    frag.appendChild(blank);

    siteIndex.posts.forEach((p, idx) => {
      if (p.legacy) return;
      const opt = document.createElement('option');
      opt.value = `post:${idx}`;
      opt.textContent = `[文章] ${p.date} · ${p.title}`;
      frag.appendChild(opt);
    });

    siteIndex.reviews.forEach((r, idx) => {
      const opt = document.createElement('option');
      opt.value = `review:${idx}`;
      opt.textContent = `[乐评] ${r.no} · ${r.title} (${r.artist})`;
      frag.appendChild(opt);
    });

    select.replaceChildren(frag);
  }

  function loadSelectedEntry(val) {
    if (!val) return;
    const [kind, idxStr] = val.split(':');
    const idx = Number(idxStr);
    if (kind === 'post' && siteIndex.posts[idx]) {
      const p = siteIndex.posts[idx];
      switchMode('post');
      $('postTitle').value = p.title || '';
      $('postSlug').value = p.slug || '';
      $('postDate').value = p.date || todayISO();
      $('postTag').value = p.tag || '';
      $('postExcerpt').value = p.excerpt || '';
      $('postBody').value = p.raw_body || '';
      updatePreview();
    } else if (kind === 'review' && siteIndex.reviews[idx]) {
      const r = siteIndex.reviews[idx];
      switchMode('review');
      $('revTitle').value = r.title || '';
      $('revSlug').value = r.slug || '';
      $('revNo').value = r.no || '';
      $('revGenre').value = r.genre || '';
      $('revArtist').value = r.artist || '';
      $('revYear').value = r.year || '';
      $('revDate').value = r.date || todayISO();
      $('revCover').value = r.cover || '';
      $('revNoteLabel').value = r.note_label || '';
      $('revKicker').value = r.kicker || 'A LISTENING NOTE';
      $('revArticleTitle').value = r.article_title || '';
      $('revExcerpt').value = r.excerpt || '';
      $('revBody').value = r.raw_body || '';
      if (r.dimensions) {
        Object.entries(r.dimensions).forEach(([k, v]) => {
          const sel = document.getElementById(`dim-${k}`);
          if (sel) sel.value = v;
        });
      }
      updatePreview();
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    buildDimensionSelectors();

    try {
      $('ghToken').value = localStorage.getItem(TOKEN_KEY) || '';
      $('ghBranch').value = localStorage.getItem(BRANCH_KEY) || 'master';
    } catch (_) {}

    $('postDate').value = todayISO();
    $('revDate').value = todayISO();

    $('tabPost').addEventListener('click', () => switchMode('post'));
    $('tabReview').addEventListener('click', () => switchMode('review'));
    $('publishBtn').addEventListener('click', handlePublish);
    $('downloadBtn').addEventListener('click', handleDownload);
    $('coverFile').addEventListener('change', handleCoverUpload);
    $('coverSearchBtn').addEventListener('click', handleCoverSearch);
    $('coverSearchInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleCoverSearch();
      }
    });
    $('loadExisting').addEventListener('change', (e) => loadSelectedEntry(e.target.value));

    document.querySelectorAll('#postForm input, #postForm textarea, #reviewForm input, #reviewForm textarea').forEach((el) => {
      el.addEventListener('input', updatePreview);
    });

    fetch('/data/site-index.json')
      .then((r) => (r.ok ? r.json() : { posts: [], reviews: [] }))
      .then((data) => {
        siteIndex = data;
        populateExistingSelect();
      })
      .catch(() => {});

    updatePreview();
  });
})();
