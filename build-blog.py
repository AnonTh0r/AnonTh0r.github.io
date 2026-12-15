"""Rebuild 枫叶苑 (lemu3l.top) static site using Python's standard library."""
from pathlib import Path
import html
import json
import re

ROOT = Path(__file__).resolve().parent
LEGACY_POST = '/2025/12/11/hello-world/'

LEAF_SVG = (
    '<svg viewBox="0 0 80 80" fill="none" aria-hidden="true">'
    '<path d="M40 7 47 25 60 18 56 34 73 35 57 48 61 60 43 56 40 73 37 56 19 60 23 48 7 35 24 34 20 18 33 25Z" fill="currentColor"/>'
    '<path d="M40 28V65M40 46 27 37M40 46 53 37" stroke="var(--paper)" stroke-width="1.5"/>'
    '</svg>'
)

DIMENSIONS_ORDER = [
    '旋律', '和声', '节奏', '推进',
    '层次', '编曲', '配器', '演奏',
    '音色', '录音', '混音', 'VOCAL',
    '词作', '曲序', '美学', '影响'
]


def parse_frontmatter(text: str):
    """Parse simple YAML-like frontmatter and body from a Markdown file."""
    text = text.replace('\r\n', '\n')
    if not text.startswith('---\n'):
        return {}, text
    end = text.find('\n---\n', 4)
    if end == -1:
        return {}, text
    raw_meta = text[4:end]
    body = text[end + 5:].strip()
    meta = {}
    current_map = None

    for line in raw_meta.split('\n'):
        if not line.strip():
            continue
        if line.startswith('  ') and current_map is not None and ':' in line:
            k, v = line.strip().split(':', 1)
            meta[current_map][k.strip()] = v.strip()
        elif ':' in line:
            k, v = line.split(':', 1)
            k = k.strip()
            v = v.strip()
            if v == '':
                meta[k] = {}
                current_map = k
            else:
                meta[k] = v.strip('"\'')
                current_map = None
    return meta, body


def md_inline(text: str) -> str:
    """Convert basic inline Markdown to safe escaped HTML."""
    escaped = html.escape(text)
    escaped = re.sub(r'`([^`]+)`', r'<code>\1</code>', escaped)
    escaped = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', escaped)
    escaped = re.sub(r'\*([^*]+)\*', r'<em>\1</em>', escaped)

    def link_repl(m):
        label, href = m.group(1), m.group(2)
        if re.match(r'^(https?://|/|#)', href, re.I):
            extra = ' target="_blank" rel="noopener noreferrer"' if href.startswith('http') else ''
            return f'<a href="{href}"{extra}>{label}</a>'
        return label

    escaped = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', link_repl, escaped)
    return escaped


def md_to_html(md: str) -> str:
    """Convert Markdown text to clean semantic HTML."""
    lines = md.replace('\r\n', '\n').split('\n')
    out = []
    i = 0
    while i < len(lines):
        line = lines[i]
        if not line.strip():
            i += 1
            continue
        if line.strip().startswith('```'):
            code_lines = []
            i += 1
            while i < len(lines) and not lines[i].strip().startswith('```'):
                code_lines.append(html.escape(lines[i]))
                i += 1
            i += 1
            out.append('<pre><code>' + '\n'.join(code_lines) + '</code></pre>')
            continue
        hm = re.match(r'^(#{1,3})\s+(.*)$', line)
        if hm:
            lvl = min(3, len(hm.group(1)) + 1)
            out.append(f'<h{lvl}>{md_inline(hm.group(2).strip())}</h{lvl}>')
            i += 1
            continue
        if line.startswith('>'):
            q = []
            while i < len(lines) and lines[i].startswith('>'):
                q.append(md_inline(re.sub(r'^>\s?', '', lines[i])))
                i += 1
            out.append('<blockquote><p>' + ' '.join(q) + '</p></blockquote>')
            continue
        if re.match(r'^[-*]\s+', line):
            items = []
            while i < len(lines) and re.match(r'^[-*]\s+', lines[i]):
                items.append('<li>' + md_inline(re.sub(r'^[-*]\s+', '', lines[i])) + '</li>')
                i += 1
            out.append('<ul>' + ''.join(items) + '</ul>')
            continue
        para = []
        while i < len(lines) and lines[i].strip() and not re.match(r'^(#{1,3}\s+|>\s?|[-*]\s+|```)', lines[i]):
            para.append(md_inline(lines[i].strip()))
            i += 1
        out.append('<p>' + ' '.join(para) + '</p>')
    return '\n'.join(out)


def shell(title: str, path: str, main_html: str, active: str = 'home', og_type: str = 'website', extra_scripts: str = '') -> str:
    nav_items = [
        ('home', '/', '首页'),
        ('reviews', '/reviews/', '乐评'),
        ('archives', '/archives/', '归档'),
        ('vocab', '/vocab/', '背单词'),
        ('about', '/about/', '关于'),
    ]
    nav_html = ''.join(
        f'<a href="{url}"' + (' aria-current="page"' if active == key else '') + f'>{label}</a>'
        for key, url, label in nav_items
    )
    return f'''<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)} · 枫叶苑</title>
<meta name="description" content="lemu3l 的个人网站。记录日常文字、十六维乐评与词汇练习。">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f7f5ee">
<link rel="canonical" href="https://lemu3l.top{path}">
<meta property="og:title" content="{html.escape(title)} · 枫叶苑">
<meta property="og:url" content="https://lemu3l.top{path}">
<meta property="og:type" content="{og_type}">
<link rel="icon" href="/images/maple.svg" type="image/svg+xml">
<script src="/js/theme.js"></script>
<link rel="stylesheet" href="/css/blog.css">
</head>
<body>
<a class="skip" href="#main">跳到正文</a>
<div class="site-shell">
<header class="site-header">
  <a class="brand" href="/" aria-label="枫叶苑首页">
    <span class="brand-icon">{LEAF_SVG}</span>
    <span class="brand-text">枫叶苑<small>LEMU3L’S JOURNAL</small></span>
  </a>
  <div class="header-actions">
    <nav class="site-nav" aria-label="主导航">{nav_html}</nav>
    <button class="theme-toggle" type="button" aria-label="切换深浅色模式" title="切换深浅色模式" hidden>
      <span class="sun" aria-hidden="true">☀</span>
      <span class="moon" aria-hidden="true">☾</span>
    </button>
  </div>
</header>
<main id="main">{main_html}</main>
<footer class="site-footer">
  <span>枫叶苑 © 2025–2026 lemu3l · 写字、听歌、背单词</span>
  <div class="footer-links">
    <a href="/reviews/">乐评专栏</a>
    <a href="/vocab/">词汇角</a>
    <a href="/write/">写作台</a>
  </div>
</footer>
</div>
<script src="/js/blog.js" defer></script>
{extra_scripts}
</body>
</html>'''


def load_posts():
    posts = []
    # Legacy Hello World post preserved at original URL
    hw_file = ROOT / 'content/hello-world.html'
    if hw_file.exists():
        posts.append({
            'slug': 'hello-world',
            'title': 'Hello World',
            'date': '2025-12-11',
            'tag': '起点',
            'excerpt': '博客的第一篇文章。从一句 Hello World 开始，翻开这个小小空间的第一页。',
            'url': LEGACY_POST,
            'html_body': hw_file.read_text(encoding='utf-8'),
            'raw_body': '',
            'legacy': True,
        })

    posts_dir = ROOT / 'content/posts'
    if posts_dir.exists():
        for md_path in sorted(posts_dir.glob('*.md')):
            meta, raw_body = parse_frontmatter(md_path.read_text(encoding='utf-8'))
            slug = meta.get('slug') or md_path.stem
            date = meta.get('date', '2026-01-01')
            posts.append({
                'slug': slug,
                'title': meta.get('title', slug),
                'date': date,
                'tag': meta.get('tag', '随笔'),
                'excerpt': meta.get('excerpt', raw_body[:84].replace('\n', ' ') + ('…' if len(raw_body) > 84 else '')),
                'url': f'/posts/{slug}/',
                'html_body': md_to_html(raw_body),
                'raw_body': raw_body,
                'legacy': False,
            })

    posts.sort(key=lambda p: p['date'], reverse=True)
    return posts


def load_reviews():
    reviews = []
    reviews_dir = ROOT / 'content/reviews'
    if reviews_dir.exists():
        for md_path in sorted(reviews_dir.glob('*.md')):
            meta, raw_body = parse_frontmatter(md_path.read_text(encoding='utf-8'))
            slug = meta.get('slug') or md_path.stem
            dims = meta.get('dimensions') if isinstance(meta.get('dimensions'), dict) else {}
            ordered_dims = {d: dims.get(d, 'A') for d in DIMENSIONS_ORDER}
            reviews.append({
                'slug': slug,
                'no': meta.get('no', 'NO. 01'),
                'genre': meta.get('genre', 'ALBUM'),
                'title': meta.get('title', slug),
                'artist': meta.get('artist', ''),
                'year': meta.get('year', ''),
                'date': meta.get('date', '2026-01-01'),
                'cover': meta.get('cover', '/images/reviews/anheqiao-north.svg'),
                'note_label': meta.get('note_label', '评分说明 / 十六维个人听感记录'),
                'kicker': meta.get('kicker', 'A LISTENING NOTE'),
                'article_title': meta.get('article_title', meta.get('title', slug)),
                'excerpt': meta.get('excerpt', raw_body[:84].replace('\n', ' ') + ('…' if len(raw_body) > 84 else '')),
                'dimensions': ordered_dims,
                'url': f'/reviews/{slug}/',
                'html_body': md_to_html(raw_body),
                'raw_body': raw_body,
            })

    reviews.sort(key=lambda r: r['date'], reverse=True)
    return reviews


def render_home(posts, reviews):
    post_rows = ''.join(
        f'''<a class="entry-row" href="{p['url']}">
          <div class="entry-meta"><time datetime="{p['date']}">{p['date'].replace('-', '.')}</time><span class="entry-tag">{html.escape(p['tag'])}</span></div>
          <h3 class="entry-title">{html.escape(p['title'])}</h3>
          <p class="entry-excerpt">{html.escape(p['excerpt'])}</p>
        </a>'''
        for p in posts[:5]
    )

    review_rows = ''.join(
        f'''<a class="review-mini" href="{r['url']}">
          <img class="review-mini-cover" src="{html.escape(r['cover'])}" alt="{html.escape(r['title'])}">
          <div>
            <div class="review-mini-kicker">{html.escape(r['no'])} · {html.escape(r['genre'])}</div>
            <h3 class="review-mini-title">{html.escape(r['title'])}</h3>
            <p class="review-mini-artist">{html.escape(r['artist'])} · {html.escape(r['year'])}</p>
          </div>
        </a>'''
        for r in reviews[:4]
    )

    return f'''<section class="editorial-intro">
  <div>
    <h1>把日常写下来，<br>也把听过的唱片留在这里。</h1>
    <p>你好，我是 lemu3l。这里是枫叶苑——一个用来存放随笔、十六维专辑乐评，以及日常背单词的个人小站。</p>
    <div class="intro-links">
      <a class="text-link" href="/reviews/">进入乐评专栏 →</a>
      <a class="text-link" href="/vocab/">打开词汇角 →</a>
    </div>
  </div>
  <div class="intro-meta">
    <div class="intro-meta-row"><span>博客文章</span><strong>{len(posts):02d} 篇</strong></div>
    <div class="intro-meta-row"><span>乐评专栏</span><strong>{len(reviews):02d} 期</strong></div>
    <div class="intro-meta-row"><span>建站年份</span><strong>2025 – 2026</strong></div>
  </div>
</section>
<div class="home-grid">
  <section aria-labelledby="recent-posts-title">
    <div class="section-bar"><h2 id="recent-posts-title">最近文章</h2><a href="/archives/">全部归档 ↗</a></div>
    {post_rows}
  </section>
  <section aria-labelledby="recent-reviews-title">
    <div class="section-bar"><h2 id="recent-reviews-title">乐评专栏</h2><a href="/reviews/">全部乐评 ↗</a></div>
    {review_rows}
  </section>
</div>'''


def render_archives(posts):
    by_year = {}
    for p in posts:
        yr = p['date'][:4]
        by_year.setdefault(yr, []).append(p)

    blocks = []
    for yr in sorted(by_year.keys(), reverse=True):
        items = by_year[yr]
        rows = ''.join(
            f'''<a class="archive-row" href="{p['url']}">
              <time datetime="{p['date']}">{p['date'][5:].replace('-', ' / ')}</time>
              <h3>{html.escape(p['title'])}</h3>
              <span>{html.escape(p['tag'])}</span>
            </a>'''
            for p in items
        )
        blocks.append(f'<section><div class="archive-year"><h2>{yr}</h2><span>{len(items):02d} 篇文章</span></div>{rows}</section>')

    return f'''<section class="page-head">
  <p class="page-head-kicker">ARCHIVES</p>
  <h1>文章归档</h1>
  <p>按年份整理的博客文章索引，共 {len(posts)} 篇。</p>
</section>
{''.join(blocks)}'''


def render_post_page(post):
    return f'''<div class="article-wrap">
  <a class="back-link" href="/archives/">← 返回归档</a>
  <header class="article-head">
    <div class="entry-meta"><time datetime="{post['date']}">{post['date'].replace('-', '.')}</time><span class="entry-tag">{html.escape(post['tag'])}</span><span>lemu3l</span></div>
    <h1>{html.escape(post['title'])}</h1>
    <p class="article-subtitle">{html.escape(post['excerpt'])}</p>
  </header>
  <article class="prose">{post['html_body']}</article>
  <nav class="article-footer-nav" aria-label="文章导航">
    <a href="/">← 回到首页</a>
    <a href="/archives/">浏览全部文章 →</a>
  </nav>
</div>'''


def render_reviews_index(reviews):
    cards = ''.join(
        f'''<a class="review-card" href="{r['url']}">
          <img class="review-card-cover" src="{html.escape(r['cover'])}" alt="{html.escape(r['title'])}">
          <div>
            <div class="review-card-top"><span>{html.escape(r['genre'])}</span><span>{html.escape(r['no'])}</span></div>
            <h2 class="review-card-title">{html.escape(r['title'])}</h2>
            <p class="review-card-artist">{html.escape(r['artist'])} · {html.escape(r['year'])}</p>
            <p class="review-card-excerpt">{html.escape(r['excerpt'])}</p>
          </div>
        </a>'''
        for r in reviews
    )
    return f'''<section class="page-head">
  <p class="page-head-kicker">ALBUM REVIEWS / 16 DIMENSIONS</p>
  <h1>乐评专栏</h1>
  <p>以十六个听感维度记录每张唱片的质感、结构与个人聆听笔记。</p>
</section>
<section class="reviews-catalog">{cards}</section>'''


def render_review_detail(r):
    dims_json = html.escape(json.dumps(r['dimensions'], ensure_ascii=False))
    return f'''<article class="review-sheet">
  <a class="back-link" href="/reviews/">← 返回乐评专栏</a>
  <div class="review-topbar">
    <span>ALBUM REVIEW / {html.escape(r['genre'])}</span>
    <span>{html.escape(r['no'])}</span>
  </div>
  <header class="review-hero">
    <div class="review-cover-frame">
      <img src="{html.escape(r['cover'])}" alt="{html.escape(r['title'])} 专辑封面">
    </div>
    <div class="review-hero-info">
      <h1 class="review-title">{html.escape(r['title'])}</h1>
      <div class="review-artist-block">
        <p class="review-artist">{html.escape(r['artist'])}</p>
        <p class="review-year">{html.escape(r['year'])}</p>
      </div>
    </div>
  </header>
  <section class="review-radar-section" aria-label="十六维听感雷达图">
    <p class="review-kicker">LISTENING INDEX / 16 DIMENSIONS</p>
    <div class="radar-wrap" data-dimensions="{dims_json}"></div>
    <p class="review-note-caption">{html.escape(r['note_label'])}</p>
  </section>
  <div class="review-compact-bar">
    <img class="review-compact-cover" src="{html.escape(r['cover'])}" alt="">
    <div>
      <p class="review-compact-title">{html.escape(r['title'])}</p>
      <p class="review-compact-meta">{html.escape(r['artist'])} / {html.escape(r['year'])}</p>
    </div>
  </div>
  <section class="review-note-section">
    <p class="review-kicker">{html.escape(r['kicker'])}</p>
    <h2 class="review-note-heading">{html.escape(r['article_title'])}</h2>
    <div class="prose">{r['html_body']}</div>
  </section>
</article>
<script>
document.addEventListener('DOMContentLoaded', () => {{
  document.querySelectorAll('.radar-wrap[data-dimensions]').forEach((el) => {{
    try {{
      const dims = JSON.parse(el.dataset.dimensions);
      if (window.MapleRadar) window.MapleRadar.render(el, dims);
    }} catch (_) {{}}
  }});
}});
</script>'''


def render_about():
    return '''<section class="page-head">
  <p class="page-head-kicker">ABOUT</p>
  <h1>关于枫叶苑</h1>
  <p>lemu3l 在互联网上的个人角落，用来写字、整理唱片笔记，也顺手放着一个自己用得顺手的背单词工具。</p>
</section>
<section class="about-grid">
  <div class="about-label">这里有什么</div>
  <div class="prose">
    <p>这个小站包含三个部分：记录想法与日常的博客、用十六个维度拆解专辑听感的乐评专栏，以及一个纯前端、数据保存在本地浏览器的词汇练习角。</p>
    <p>全站采用静态构建与 Git 版本控制，写作与乐评编辑也可以直接通过站内的 <a href="/write/">写作台</a> 完成并同步到 GitHub。</p>
  </div>
</section>'''


def render_write_studio():
    return '''<section class="studio-shell">
  <div class="studio-header">
    <div>
      <h1>写作台</h1>
    </div>
    <div class="studio-tabs">
      <button id="tabPost" class="studio-btn is-active" type="button">写博客</button>
      <button id="tabReview" class="studio-btn" type="button">写乐评（16维）</button>
    </div>
  </div>

  <details id="ghSettings" class="studio-panel" style="margin-bottom:24px;">
    <summary style="cursor:pointer;font-size:14px;font-weight:500;">GitHub 直连发布设置（Fine-grained PAT，仅保存在本机浏览器）</summary>
    <div class="studio-row" style="margin-top:16px;">
      <div class="studio-field">
        <label for="ghToken">GitHub Personal Access Token (需 Contents: Read &amp; Write 权限)</label>
        <input id="ghToken" type="password" placeholder="github_pat_...">
      </div>
      <div class="studio-field">
        <label for="ghBranch">目标分支</label>
        <input id="ghBranch" type="text" value="master">
      </div>
    </div>
    <div class="studio-field" style="margin-bottom:0;">
      <label for="loadExisting">载入已有文章或乐评进行修改</label>
      <select id="loadExisting"><option value="">新建内容...</option></select>
    </div>
  </details>

  <div class="studio-grid">
    <div class="studio-panel">
      <div id="postForm">
        <div class="studio-field">
          <label for="postTitle">文章标题</label>
          <input id="postTitle" type="text" placeholder="例如：冬夜听歌记录">
        </div>
        <div class="studio-row">
          <div class="studio-field">
            <label for="postSlug">URL 别名 (slug)</label>
            <input id="postSlug" type="text" placeholder="留空则自动生成">
          </div>
          <div class="studio-field">
            <label for="postDate">发布日期</label>
            <input id="postDate" type="date">
          </div>
        </div>
        <div class="studio-row">
          <div class="studio-field">
            <label for="postTag">分类 / 标签</label>
            <input id="postTag" type="text" value="随笔">
          </div>
          <div class="studio-field">
            <label for="postExcerpt">一句话摘要</label>
            <input id="postExcerpt" type="text" placeholder="显示在首页与归档列表下方">
          </div>
        </div>
        <div class="studio-field">
          <label for="postBody">正文（支持 Markdown：# 标题、&gt; 引用、**加粗**、*斜体*、`代码`、列表）</label>
          <textarea id="postBody" placeholder="从这里开始写..."></textarea>
        </div>
      </div>

      <div id="reviewForm" hidden>
        <div class="studio-row">
          <div class="studio-field">
            <label for="revTitle">专辑名称</label>
            <input id="revTitle" type="text" placeholder="例如：安和桥北">
          </div>
          <div class="studio-field">
            <label for="revArtist">音乐人</label>
            <input id="revArtist" type="text" placeholder="例如：宋冬野">
          </div>
        </div>
        <div class="studio-row">
          <div class="studio-field">
            <label for="revYear">发行年份</label>
            <input id="revYear" type="text" placeholder="2013">
          </div>
          <div class="studio-field">
            <label for="revGenre">流派标签</label>
            <input id="revGenre" type="text" placeholder="FOLK 12">
          </div>
        </div>
        <div class="studio-row">
          <div class="studio-field">
            <label for="revNo">刊号</label>
            <input id="revNo" type="text" value="NO. 11">
          </div>
          <div class="studio-field">
            <label for="revSlug">URL 别名 (slug)</label>
            <input id="revSlug" type="text" placeholder="anheqiao-north">
          </div>
        </div>
        <div class="studio-row">
          <div class="studio-field">
            <label for="revDate">写评日期</label>
            <input id="revDate" type="date">
          </div>
          <div class="studio-field">
            <label for="revCover">封面图片路径或 URL</label>
            <input id="revCover" type="text" value="/images/reviews/anheqiao-north.svg">
          </div>
        </div>
        <div class="studio-field">
          <label for="coverSearchInput">模糊搜索专辑封面（输入专辑名、歌名或歌手）</label>
          <div class="cover-search-row">
            <input id="coverSearchInput" type="text" placeholder="例如：安和桥北 / 宋冬野 / 莉莉安">
            <button id="coverSearchBtn" class="studio-btn" type="button">搜索封面</button>
          </div>
          <div id="coverResults" class="cover-results" hidden></div>
        </div>
        <div class="studio-field">
          <label for="coverFile">或直接上传专辑封面到仓库（需填写上方 PAT）</label>
          <input id="coverFile" type="file" accept="image/*">
        </div>
        <div class="studio-field">
          <label>十六维听感评分</label>
          <div id="dimensionsGrid" class="dimensions-grid"></div>
        </div>
        <div class="studio-field">
          <label for="revNoteLabel">评分说明</label>
          <input id="revNoteLabel" type="text" value="评分说明 / 十六维个人听感记录">
        </div>
        <div class="studio-row">
          <div class="studio-field">
            <label for="revKicker">栏目眉题</label>
            <input id="revKicker" type="text" value="A LISTENING NOTE">
          </div>
          <div class="studio-field">
            <label for="revArticleTitle">乐评正文标题</label>
            <input id="revArticleTitle" type="text" placeholder="例如：回家的路，从一扇车窗经过">
          </div>
        </div>
        <div class="studio-field">
          <label for="revExcerpt">专栏列表摘要</label>
          <input id="revExcerpt" type="text" placeholder="显示在乐评目录页">
        </div>
        <div class="studio-field">
          <label for="revBody">乐评正文（Markdown）</label>
          <textarea id="revBody" placeholder="写下你对这张专辑的听感..."></textarea>
        </div>
      </div>

      <div class="studio-actions">
        <button id="publishBtn" class="studio-btn accent" type="button">发布到 GitHub</button>
        <button id="downloadBtn" class="studio-btn" type="button">下载 .md 文件</button>
      </div>
      <p id="studioStatus" class="studio-status" role="status" aria-live="polite"></p>
    </div>

    <div class="studio-panel">
      <p class="page-head-kicker" style="margin-bottom:14px;">LIVE PREVIEW</p>
      <div id="studioPreview"></div>
    </div>
  </div>
</section>'''


def write_page(path: str, title: str, content: str, active: str, og_type: str = 'website', extra_scripts: str = ''):
    target = ROOT / path.strip('/') / 'index.html' if path != '/' else ROOT / 'index.html'
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(shell(title, path, content, active, og_type, extra_scripts), encoding='utf-8')


def main():
    posts = load_posts()
    reviews = load_reviews()

    write_page('/', '首页', render_home(posts, reviews), 'home')
    write_page('/archives/', '归档', render_archives(posts), 'archives')
    write_page('/about/', '关于', render_about(), 'about')
    write_page('/reviews/', '乐评专栏', render_reviews_index(reviews), 'reviews')
    write_page(
        '/write/',
        '写作台',
        render_write_studio(),
        '',
        extra_scripts='<script src="/js/radar.js" defer></script><script src="/js/markdown.js" defer></script><script src="/js/write.js" defer></script>'
    )

    for p in posts:
        write_page(p['url'], p['title'], render_post_page(p), 'archives', og_type='article')

    for r in reviews:
        write_page(
            r['url'],
            f"{r['title']} · 乐评",
            render_review_detail(r),
            'reviews',
            og_type='article',
            extra_scripts='<script src="/js/radar.js" defer></script>'
        )

    # Write data/site-index.json for /write/ studio
    data_dir = ROOT / 'data'
    data_dir.mkdir(exist_ok=True)
    (data_dir / 'site-index.json').write_text(
        json.dumps({'posts': posts, 'reviews': reviews}, ensure_ascii=False, indent=2),
        encoding='utf-8'
    )

    (ROOT / 'images/maple.svg').write_text(
        LEAF_SVG.replace('var(--paper)', '#f7f5ee').replace('currentColor', '#8c3b2b').replace('aria-hidden="true"', 'xmlns="http://www.w3.org/2000/svg"'),
        encoding='utf-8'
    )
    print(f'Built {len(posts)} posts, {len(reviews)} reviews, and studio.')


if __name__ == '__main__':
    main()
