const TimelineTemplate = {
    entry: null,
    checkpoints: [],
    view: 'document',
    activeIndex: null,
    filter: { search: '', part: 'ALL' },

    esc: (s) => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    md: (s) => {
        const linked = (typeof Supervisor !== 'undefined') ? Supervisor.parseText(s) : s;
        return (typeof marked !== 'undefined') ? marked.parse(linked) : `<p>${TimelineTemplate.esc(s)}</p>`;
    },
    storyUrl: (entry) => `/${(entry.folderPath || '').replace(/^\/+|\/+$/g, '')}/story.md`,

    injectStyles() {
        if (document.getElementById('tl-css')) return;
        const s = document.createElement('style');
        s.id = 'tl-css';
        s.textContent = `
            #tl-wrap { display:flex; flex-direction:column; height:calc(100vh - 30px); overflow:hidden; background:var(--bg-dark,#121212); color:var(--text-main,#e5e5e5); }
            .tl-bar { padding:12px 20px; border-bottom:1px solid var(--border,#2c2c2c); background:var(--bg-panel,#181818); display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:space-between; flex-shrink:0; }
            .tl-bar h1 { margin:0; font-size:1.3rem; color:var(--accent,#f0c674); text-transform:capitalize; }
            .tl-ctrls { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
            .tl-in { padding:6px 10px; border-radius:6px; border:1px solid var(--border,#383838); background:var(--bg-dark,#111); color:inherit; font-size:.85rem; }
            .tl-sw { display:flex; border:1px solid var(--accent,#f0c674); border-radius:6px; overflow:hidden; }
            .tl-sw button { padding:6px 13px; border:none; background:none; color:var(--accent,#f0c674); cursor:pointer; font-weight:600; font-size:.83rem; }
            .tl-sw button.on { background:var(--accent,#f0c674); color:#111; }
            #tl-body { flex:1; overflow:hidden; display:flex; }

            /* Documento */
            .tl-toc { width:250px; border-right:1px solid var(--border,#2a2a2a); overflow-y:auto; padding:14px; background:rgba(0,0,0,.18); flex-shrink:0; }
            .tl-toc-p { margin:14px 0 5px; font:700 .75rem/1.3 sans-serif; color:var(--accent,#f0c674); text-transform:uppercase; }
            .tl-toc-i { padding:4px 8px; font-size:.82rem; cursor:pointer; border-left:3px solid; margin:3px 0; color:#bbb; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
            .tl-toc-i:hover { background:rgba(255,255,255,.06); color:#fff; }
            .tl-doc { flex:1; overflow-y:auto; padding:26px 40px; }
            .tl-doc > div { max-width:860px; margin:0 auto; }
            .tl-part-h { margin:36px 0 16px; padding-bottom:6px; border-bottom:1px solid var(--border,#333); color:var(--accent,#f0c674); font-size:1.25rem; }
            .tl-ch { margin-bottom:24px; padding:18px 22px; background:rgba(255,255,255,.025); border-left:4px solid; border-radius:0 8px 8px 0; }
            .tl-ch-head { display:flex; justify-content:space-between; align-items:baseline; flex-wrap:wrap; gap:8px; margin-bottom:10px; }
            .tl-ch-head h3 { margin:0; font-size:1.18rem; color:#fff; }
            .tl-tag { background:rgba(255,255,255,.08); padding:2px 8px; border-radius:10px; font-size:.74rem; margin-right:5px; }
            .tl-md { line-height:1.72; font-size:.95rem; }
            .tl-md h3 { margin:20px 0 8px; font:.9rem monospace; color:#aaa; border-bottom:1px dashed rgba(255,255,255,.12); padding-bottom:3px; }

            /* Timeline */
            .tl-shell { display:flex; flex-direction:column; width:100%; height:100%; overflow:hidden; }
            .tl-track { flex:1; overflow:auto; display:flex; align-items:flex-start; padding:44px 56px 28px; cursor:grab; user-select:none; }
            .tl-track.drag { cursor:grabbing; }
            .tl-node { width:246px; min-width:246px; flex-shrink:0; display:flex; flex-direction:column; align-items:center; cursor:pointer; }
            .tl-top { height:54px; width:100%; padding:0 10px 8px; box-sizing:border-box; display:flex; flex-direction:column; justify-content:flex-end; align-items:center; gap:4px; }
            .tl-pill { font:700 .67rem sans-serif; text-transform:uppercase; color:#111; background:var(--accent,#f0c674); padding:2px 8px; border-radius:10px; max-width:215px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
            .tl-date { font:.73rem monospace; color:#aaa; max-width:220px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
            .tl-axis { width:100%; height:20px; display:flex; align-items:center; justify-content:center; position:relative; }
            .tl-axis::before { content:''; position:absolute; left:0; right:0; height:5px; background:currentColor; }
            .tl-dot { width:13px; height:13px; border-radius:50%; background:var(--bg-dark,#121212); border:3px solid currentColor; z-index:1; transition:transform .15s; }
            .tl-node:hover .tl-dot, .tl-node.sel .tl-dot { transform:scale(1.25); }
            .tl-stem { width:2px; height:12px; opacity:.6; }
            .tl-card { width:222px; padding:11px 13px; box-sizing:border-box; background:var(--bg-panel,#1b1b1b); border:1px solid rgba(255,255,255,.1); border-top:3px solid; border-radius:6px; transition:transform .15s, background .15s; }
            .tl-node:hover .tl-card, .tl-node.sel .tl-card { transform:translateY(-2px); background:#242424; }
            .tl-ntitle { font:600 .89rem/1.36 sans-serif; color:#f3f3f3; overflow-wrap:break-word; }
            .tl-nmeta { margin-top:7px; font-size:.72rem; color:#888; display:flex; justify-content:space-between; }

            /* Lector */
            .tl-reader { display:none; height:45%; min-height:210px; border-top:2px solid; background:var(--bg-panel,#171717); overflow-y:auto; padding:18px 32px; box-sizing:border-box; flex-shrink:0; }
            .tl-rhead { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:12px; padding-bottom:10px; border-bottom:1px solid rgba(255,255,255,.08); }
            .tl-btn { background:none; border:1px solid #444; color:#ccc; padding:4px 10px; border-radius:5px; cursor:pointer; font-size:.8rem; }
            .tl-btn:disabled { opacity:.35; cursor:default; }
        `;
        document.head.appendChild(s);
    },

    async render(entry, container) {
        this.injectStyles();
        this.entry = entry;
        this.activeIndex = null;
        this.filter = { search: '', part: 'ALL' };
        container.innerHTML = `<div style="padding:40px;text-align:center;color:#888">Cargando historia...</div>`;

        try {
            const res = await fetch(`${this.storyUrl(entry)}?t=${Date.now()}`);
            if (res.status === 404) {
                container.innerHTML = `<div style="padding:50px;text-align:center;color:#888"><h2 style="color:var(--accent)">${this.esc(entry.data?.name || 'Entrada')}</h2><p>No hay archivo <code>story.md</code> en esta carpeta.</p></div>`;
                return;
            }
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            this.checkpoints = this.parseStory(await res.text());
            this.renderShell(container);
        } catch (err) {
            container.innerHTML = `<div style="padding:40px;text-align:center;color:#ef4444">Error al cargar historia: ${this.esc(err.message)}</div>`;
        }
    },

    /**
     * STORY.MD PARSER RULES:
     * - Blocks are delimited by "=== CHECKPOINT ===" and closed with "===".
     * - Chronological order follows the exact top-to-bottom order in story.md (no date sorting).
     * - Dates ("date:") are language-agnostic literal strings (e.g., "Year: [0003] • Day: [124]").
     *   Empty values or placeholders (unknown, none, n/a, -, etc.) are left blank.
     * - Any Markdown H3 ("### ...") inside a checkpoint body is counted as an internal subdate.
     */
    parseStory(raw) {
        const chunks = raw.replace(/\r\n/g, '\n').split(/^=== CHECKPOINT ===$/m).slice(1);
        let lastPart = 'UNTITLED PART';

        return chunks.map((chunk, index) => {
            const [metaRaw = '', ...rest] = chunk.split(/^===$/m);
            const meta = {};
            metaRaw.split('\n').forEach(l => {
                const i = l.indexOf(':');
                if (i > 0) meta[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim();
            });

            if (meta.part) lastPart = meta.part;

            // Treat placeholders as empty dates (supports EN & ES)
            const rawDate = (meta.date || '').trim();
            const date = /^(unknown|no date|none|n\/a|tbd|desconocida|sin fecha|-)$/i.test(rawDate) ? '' : rawDate;
            const body = rest.join('\n===\n').replace(/^\s*# [^\n]+$/gm, '').trim();

            return {
                index,
                part: meta.part || lastPart,
                chapter: meta.chapter || `Chapter ${index + 1}`,
                date,
                color: meta.color || '#81a2be',
                tags: (meta.tags || '').split(',').map(t => t.trim()).filter(Boolean),
                subdates: [...body.matchAll(/^### (.+)$/gm)].map(m => m[1].trim()),
                body
            };
        });
    },

    renderShell(container) {
        const parts = [...new Set(this.checkpoints.map(c => c.part))];
        container.innerHTML = `
            <div id="tl-wrap">
                <div class="tl-bar">
                    <div>
                        <h1>${this.esc(this.entry.data?.name || 'Historia')}</h1>
                        <span style="font-size:.78rem;color:#888">${this.checkpoints.length} capítulos · ${parts.length} partes</span>
                    </div>
                    <div class="tl-ctrls">
                        <input id="tl-q" class="tl-in" style="width:200px" placeholder="Buscar capítulo, texto o tag...">
                        <select id="tl-p" class="tl-in" style="max-width:220px">
                            <option value="ALL">Todas las partes</option>
                            ${parts.map(p => `<option value="${this.esc(p)}">${this.esc(p)}</option>`).join('')}
                        </select>
                        <div class="tl-sw">
                            <button id="tl-bdoc">Documento</button>
                            <button id="tl-btl">Timeline</button>
                        </div>
                        <button class="tl-in" style="cursor:pointer;border-color:var(--accent);color:var(--accent);" onclick="TimelineEditor.open(TimelineTemplate.entry, TimelineTemplate.checkpoints, document.getElementById('entryView'))">✏️ Edit</button>
                    </div>
                </div>
                <div id="tl-body"></div>
            </div>
        `;

        document.getElementById('tl-q').oninput = e => { this.filter.search = e.target.value.toLowerCase(); this.draw(); };
        document.getElementById('tl-p').onchange = e => { this.filter.part = e.target.value; this.draw(); };
        document.getElementById('tl-bdoc').onclick = () => { this.view = 'document'; this.draw(); };
        document.getElementById('tl-btl').onclick = () => { this.view = 'timeline'; this.draw(); };
        this.draw();
    },

    filtered() {
        const { search: q, part } = this.filter;
        return this.checkpoints.filter(c =>
            (part === 'ALL' || c.part === part) &&
            (!q || `${c.part} ${c.chapter} ${c.date} ${c.tags.join(' ')} ${c.body}`.toLowerCase().includes(q))
        );
    },

    draw() {
        document.getElementById('tl-bdoc')?.classList.toggle('on', this.view === 'document');
        document.getElementById('tl-btl')?.classList.toggle('on', this.view === 'timeline');
        const body = document.getElementById('tl-body');
        const list = this.filtered();
        this.view === 'document' ? this.drawDoc(body, list) : this.drawTimeline(body, list);
    },

    drawDoc(el, list) {
        let lastPart = '', toc = '', docs = '';
        list.forEach(c => {
            if (c.part !== lastPart) {
                lastPart = c.part;
                toc += `<div class="tl-toc-p">${this.esc(c.part)}</div>`;
                docs += `<h2 class="tl-part-h">${this.esc(c.part)}</h2>`;
            }
            toc += `<div class="tl-toc-i" style="border-left-color:${c.color}" title="${this.esc(c.chapter)}" onclick="document.getElementById('cp-${c.index}')?.scrollIntoView({behavior:'smooth'})">${this.esc(c.chapter)}</div>`;
            docs += `
                <article id="cp-${c.index}" class="tl-ch" style="border-left-color:${c.color}">
                    <div class="tl-ch-head">
                        <h3>${this.esc(c.chapter)}</h3>
                        ${c.date ? `<span style="font:.82rem monospace;color:${c.color}">${this.esc(c.date)}</span>` : ''}
                    </div>
                    ${c.tags.length ? `<div style="margin-bottom:10px">${c.tags.map(t => `<span class="tl-tag">#${this.esc(t)}</span>`).join('')}</div>` : ''}
                    <div class="tl-md">${this.md(c.body)}</div>
                </article>`;
        });
        el.innerHTML = `<aside class="tl-toc">${toc || '<span style="color:#666">Sin resultados</span>'}</aside><main class="tl-doc"><div>${docs || '<p style="color:#666">Sin resultados</p>'}</div></main>`;
    },

    drawTimeline(el, list) {
        let lastPart = '';
        const nodes = list.map((c, i) => {
            const newPart = c.part !== lastPart && (lastPart = c.part);
            return `
                <div class="tl-node ${this.activeIndex === c.index ? 'sel' : ''}" data-i="${c.index}" onclick="TimelineTemplate.openReader(${c.index})">
                    <div class="tl-top">
                        ${newPart ? `<div class="tl-pill" title="${this.esc(c.part)}">${this.esc(c.part)}</div>` : ''}
                        <div class="tl-date" title="${this.esc(c.date)}">${this.esc(c.date)}</div>
                    </div>
                    <div class="tl-axis" style="color:${c.color}"><div class="tl-dot"></div></div>
                    <div class="tl-stem" style="background:${c.color}"></div>
                    <div class="tl-card" style="border-top-color:${c.color}">
                        <div class="tl-ntitle">${this.esc(c.chapter)}</div>
                        <div class="tl-nmeta"><span style="color:${c.color}">${c.subdates.length ? `+${c.subdates.length} fechas` : ''}</span><span>#${i + 1}</span></div>
                    </div>
                </div>`;
        }).join('');

        el.innerHTML = `<div class="tl-shell"><div id="tl-track" class="tl-track">${nodes || '<span style="color:#666;margin:auto">Sin resultados</span>'}</div><div id="tl-reader" class="tl-reader"></div></div>`;

        const track = document.getElementById('tl-track');
        let drag = false, startX = 0, startScroll = 0;
        track.onwheel = e => { if (e.deltaY && !e.shiftKey) { e.preventDefault(); track.scrollLeft += e.deltaY; } };
        track.onmousedown = e => { if (!e.target.closest('.tl-card')) { drag = true; track.classList.add('drag'); startX = e.pageX; startScroll = track.scrollLeft; } };
        track.onmouseup = track.onmouseleave = () => { drag = false; track.classList.remove('drag'); };
        track.onmousemove = e => { if (drag) { e.preventDefault(); track.scrollLeft = startScroll - (e.pageX - startX) * 1.3; } };

        if (this.activeIndex !== null) this.openReader(this.activeIndex);
    },

    openReader(index) {
        const c = this.checkpoints[index], panel = document.getElementById('tl-reader');
        if (!c || !panel) return;
        this.activeIndex = index;
        document.querySelectorAll('.tl-node').forEach(n => n.classList.toggle('sel', +n.dataset.i === index));

        const list = this.filtered(), pos = list.findIndex(x => x.index === index);
        const prev = list[pos - 1], next = list[pos + 1];

        panel.style.display = 'block';
        panel.style.borderTopColor = c.color;
        panel.scrollTop = 0;
        panel.innerHTML = `
            <div class="tl-rhead">
                <div>
                    <div style="font-size:.78rem;color:#888">${[c.part, c.date].filter(Boolean).map(this.esc).join(' · ')}</div>
                    <h2 style="margin:3px 0 0;font-size:1.2rem;color:${c.color}">${this.esc(c.chapter)}</h2>
                </div>
                <div style="display:flex;gap:6px;flex-shrink:0">
                    <button class="tl-btn" ${prev ? `onclick="TimelineTemplate.openReader(${prev.index})"` : 'disabled'}>← Ant</button>
                    <button class="tl-btn" ${next ? `onclick="TimelineTemplate.openReader(${next.index})"` : 'disabled'}>Sig →</button>
                    <button class="tl-btn" onclick="TimelineTemplate.closeReader()">Cerrar</button>
                </div>
            </div>
            <div class="tl-md" style="max-width:860px">${this.md(c.body)}</div>
        `;
    },

    closeReader() {
        this.activeIndex = null;
        const p = document.getElementById('tl-reader');
        if (p) p.style.display = 'none';
        document.querySelectorAll('.tl-node.sel').forEach(n => n.classList.remove('sel'));
    }
};