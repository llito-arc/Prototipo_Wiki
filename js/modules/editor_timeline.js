/**
 * TIMELINE EDITOR PLUGIN
 * Master-Detail editor for story.md checkpoints, matching CoreEditor's UX.
 * Features: autosave (12s), Ctrl/Cmd+S, word counter, split/merge,
 * move up/down, unsaved-changes guard, error alerts on manual save.
 */
const TimelineEditor = {
    entry: null,
    checkpoints: [],
    selected: 0,
    isDirty: false,
    autoSaveTimer: null,
    _keyHandler: null,

    esc: (s) => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    countWords: (s) => (String(s || '').trim().match(/\S+/g) || []).length,

    open(entry, checkpoints, container) {
        this.entry = entry;
        this.checkpoints = JSON.parse(JSON.stringify(checkpoints || []));
        if (this.checkpoints.length === 0) this.addCheckpoint(false);
        this.selected = 0;
        this.isDirty = false;

        this.detachListeners();
        this._keyHandler = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                this.save(false);
            }
        };
        window.addEventListener('keydown', this._keyHandler);

        this.render(container);
    },

    detachListeners() {
        clearTimeout(this.autoSaveTimer);
        if (this._keyHandler) {
            window.removeEventListener('keydown', this._keyHandler);
            this._keyHandler = null;
        }
    },

    close() {
        if (this.isDirty && !confirm('Hay cambios sin guardar. ¿Salir igualmente?')) return;
        this.detachListeners();
        handleRoute();
    },

    markDirty() {
        this.isDirty = true;
        this.setStatus('● Sin guardar', '#f0c674');
        this.updateWordCounter();

        clearTimeout(this.autoSaveTimer);
        this.autoSaveTimer = setTimeout(() => {
            if (this.isDirty) this.save(false, true); // silent: no alert popups on autosave
        }, 12000);
    },

    setStatus(text, color) {
        const el = document.getElementById('tl-ed-status');
        if (el) { el.textContent = text; el.style.color = color; }
    },

    updateWordCounter() {
        const el = document.getElementById('tl-ed-words');
        if (!el) return;
        const currentText = document.getElementById('ed-body')?.value || '';
        const chWords = this.countWords(currentText);
        const totalWords = this.checkpoints.reduce((sum, c, i) => sum + (i === this.selected ? chWords : this.countWords(c.body)), 0);
        const mins = Math.max(1, Math.round(chWords / 200));
        el.textContent = `Capítulo: ${chWords.toLocaleString()} palabras (~${mins} min) · Total obra: ${totalWords.toLocaleString()} palabras`;
    },

    render(container) {
        const cp = this.checkpoints[this.selected] || this.checkpoints[0];
        const hasNext = this.selected < this.checkpoints.length - 1;

        container.innerHTML = `
            <div class="editor-header" style="position:sticky;top:0;background:var(--bg-dark);padding:12px 20px;z-index:100;border-bottom:2px solid var(--accent);display:flex;justify-content:space-between;align-items:center;gap:12px;">
                <div style="display:flex;align-items:baseline;gap:12px;">
                    <h1 style="margin:0;font-size:1.35rem;color:var(--text-main);">Edit Story: <span style="color:var(--accent);">${this.esc(this.entry.data?.name || this.entry.id)}</span></h1>
                    <span id="tl-ed-status" style="font-size:.82rem;color:${this.isDirty ? '#f0c674' : '#8bc34a'};">${this.isDirty ? '● Sin guardar' : '✓ Guardado'}</span>
                </div>
                <div style="display:flex;gap:8px;">
                    <button id="tl-ed-cancel" style="background:transparent;border:1px solid var(--border);color:var(--text-main);padding:8px 14px;border-radius:4px;cursor:pointer;font-weight:bold;">Exit</button>
                    <button id="tl-ed-save-stay" style="background:var(--bg-panel);border:1px solid var(--accent);color:var(--accent);padding:8px 14px;border-radius:4px;cursor:pointer;font-weight:bold;">Save (Ctrl+S)</button>
                    <button id="tl-ed-save-exit" style="background:var(--accent);color:var(--bg-dark);padding:8px 14px;border:none;border-radius:4px;cursor:pointer;font-weight:bold;">Save & Exit</button>
                </div>
            </div>

            <div style="display:flex;height:calc(100vh - 115px);overflow:hidden;">
                <!-- Lista de Checkpoints -->
                <aside style="width:280px;border-right:1px solid var(--border);background:rgba(0,0,0,.2);display:flex;flex-direction:column;flex-shrink:0;">
                    <div style="padding:10px;border-bottom:1px solid var(--border);">
                        <button id="tl-ed-add" style="width:100%;padding:8px;background:transparent;color:var(--accent);border:1px dashed var(--accent);border-radius:5px;cursor:pointer;font-weight:bold;">+ New Checkpoint</button>
                    </div>
                    <div id="tl-ed-list" style="flex:1;overflow-y:auto;padding:8px;">
                        ${this.checkpoints.map((c, i) => `
                            <div class="tl-ed-item" data-i="${i}" style="padding:8px 10px;margin-bottom:4px;border-radius:5px;cursor:pointer;border-left:4px solid ${c.color};background:${i === this.selected ? 'rgba(255,255,255,.1)' : 'transparent'};display:flex;justify-content:space-between;align-items:center;gap:6px;">
                                <div style="overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:.84rem;">
                                    <span style="opacity:.5;margin-right:4px;">#${i + 1}</span>${this.esc(c.chapter)}
                                </div>
                                <div style="display:flex;gap:3px;flex-shrink:0;">
                                    <button class="tl-mv" data-i="${i}" data-dir="-1" title="Move Up" style="background:none;border:none;color:#aaa;cursor:pointer;padding:0 3px;">↑</button>
                                    <button class="tl-mv" data-i="${i}" data-dir="1" title="Move Down" style="background:none;border:none;color:#aaa;cursor:pointer;padding:0 3px;">↓</button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </aside>

                <!-- Formulario del Checkpoint activo -->
                <main style="flex:1;overflow-y:auto;padding:22px 32px;max-width:960px;">
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:16px;">
                        <div>
                            <label style="display:block;font-size:.78rem;color:#aaa;margin-bottom:4px;">PART</label>
                            <input id="ed-part" class="tl-ed-field" value="${this.esc(cp.part)}" style="width:100%;padding:9px;background:var(--bg-panel);color:var(--text-main);border:1px solid var(--border);border-radius:5px;box-sizing:border-box;">
                        </div>
                        <div>
                            <label style="display:block;font-size:.78rem;color:#aaa;margin-bottom:4px;">CHAPTER</label>
                            <input id="ed-chapter" class="tl-ed-field" value="${this.esc(cp.chapter)}" style="width:100%;padding:9px;background:var(--bg-panel);color:var(--text-main);border:1px solid var(--border);border-radius:5px;box-sizing:border-box;">
                        </div>
                        <div>
                            <label style="display:block;font-size:.78rem;color:#aaa;margin-bottom:4px;">DATE (optional)</label>
                            <input id="ed-date" class="tl-ed-field" value="${this.esc(cp.date)}" placeholder="e.g. Year: [0003] • Day: [124]" style="width:100%;padding:9px;background:var(--bg-panel);color:var(--text-main);border:1px solid var(--border);border-radius:5px;box-sizing:border-box;">
                        </div>
                        <div style="display:flex;gap:10px;">
                            <div style="flex:1;">
                                <label style="display:block;font-size:.78rem;color:#aaa;margin-bottom:4px;">TAGS (comma separated)</label>
                                <input id="ed-tags" class="tl-ed-field" value="${this.esc((cp.tags || []).join(', '))}" style="width:100%;padding:9px;background:var(--bg-panel);color:var(--text-main);border:1px solid var(--border);border-radius:5px;box-sizing:border-box;">
                            </div>
                            <div style="width:70px;">
                                <label style="display:block;font-size:.78rem;color:#aaa;margin-bottom:4px;">COLOR</label>
                                <input id="ed-color" class="tl-ed-field" type="color" value="${cp.color || '#81a2be'}" style="width:100%;height:37px;padding:2px;background:var(--bg-panel);border:1px solid var(--border);border-radius:5px;cursor:pointer;">
                            </div>
                        </div>
                    </div>

                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                        <label style="font-size:.78rem;color:#aaa;">CONTENT (Markdown · use ### for internal dates)</label>
                        <div style="display:flex;gap:8px;">
                            <button id="tl-ed-split" title="Divide el capítulo en la posición actual del cursor" style="background:var(--bg-panel);border:1px solid var(--border);color:var(--text-main);padding:4px 10px;border-radius:4px;cursor:pointer;font-size:.78rem;">✂️ Split at Cursor</button>
                            <button id="tl-ed-merge" ${hasNext ? '' : 'disabled'} title="Une este capítulo con el siguiente" style="background:var(--bg-panel);border:1px solid var(--border);color:var(--text-main);padding:4px 10px;border-radius:4px;cursor:${hasNext ? 'pointer' : 'default'};opacity:${hasNext ? 1 : 0.4};font-size:.78rem;">🔗 Merge with Next</button>
                        </div>
                    </div>

                    <textarea id="ed-body" class="tl-ed-field" style="width:100%;min-height:420px;padding:14px;background:var(--bg-panel);color:var(--text-main);border:1px solid var(--border);border-radius:6px;line-height:1.65;font-family:monospace;resize:vertical;box-sizing:border-box;">${this.esc(cp.body)}</textarea>

                    <div style="margin-top:14px;text-align:right;">
                        <button id="tl-ed-del" style="background:rgba(255,68,68,.12);border:1px solid #ff4444;color:#ff4444;padding:7px 14px;border-radius:5px;cursor:pointer;">🗑️ Delete Checkpoint</button>
                    </div>
                </main>
            </div>

            <!-- Barra inferior: Contador de palabras -->
            <div style="height:30px;padding:0 20px;background:var(--bg-panel);border-top:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;font-size:.78rem;color:#888;">
                <span id="tl-ed-words"></span>
                <span>Autoguardado activo (12s) · Backups automáticos en .backups/</span>
            </div>
        `;

        this.updateWordCounter();
        this.bind(container);
    },

    syncCurrent() {
        const cp = this.checkpoints[this.selected];
        if (!cp) return;
        cp.part = document.getElementById('ed-part')?.value.trim() || cp.part;
        cp.chapter = document.getElementById('ed-chapter')?.value.trim() || 'Untitled';
        cp.date = document.getElementById('ed-date')?.value.trim() || '';
        cp.color = document.getElementById('ed-color')?.value || '#81a2be';
        cp.tags = (document.getElementById('ed-tags')?.value || '').split(',').map(t => t.trim()).filter(Boolean);
        cp.body = document.getElementById('ed-body')?.value || '';
    },

    bind(container) {
        document.getElementById('tl-ed-cancel').onclick = () => this.close();
        document.getElementById('tl-ed-save-stay').onclick = () => this.save(false);
        document.getElementById('tl-ed-save-exit').onclick = () => this.save(true);

        container.querySelectorAll('.tl-ed-field').forEach(el => {
            el.addEventListener('input', () => this.markDirty());
        });

        document.getElementById('tl-ed-add').onclick = () => {
            this.syncCurrent();
            this.addCheckpoint(true);
            this.markDirty();
            this.render(container);
        };

        document.getElementById('tl-ed-split').onclick = () => this.splitAtCursor(container);
        document.getElementById('tl-ed-merge').onclick = () => this.mergeWithNext(container);

        document.getElementById('tl-ed-del').onclick = () => {
            if (this.checkpoints.length <= 1 || !confirm('Delete this checkpoint?')) return;
            this.checkpoints.splice(this.selected, 1);
            this.selected = Math.max(0, this.selected - 1);
            this.markDirty();
            this.render(container);
        };

        container.querySelectorAll('.tl-ed-item').forEach(el => {
            el.onclick = (e) => {
                if (e.target.closest('.tl-mv')) return;
                this.syncCurrent();
                this.selected = +el.dataset.i;
                this.render(container);
            };
        });

        container.querySelectorAll('.tl-mv').forEach(btn => {
            btn.onclick = () => {
                this.syncCurrent();
                const i = +btn.dataset.i, target = i + (+btn.dataset.dir);
                if (target < 0 || target >= this.checkpoints.length) return;
                [this.checkpoints[i], this.checkpoints[target]] = [this.checkpoints[target], this.checkpoints[i]];
                if (this.selected === i) this.selected = target;
                this.markDirty();
                this.render(container);
            };
        });
    },

    splitAtCursor(container) {
        const textarea = document.getElementById('ed-body');
        if (!textarea) return;
        this.syncCurrent();

        const pos = textarea.selectionStart;
        const cp = this.checkpoints[this.selected];
        const before = cp.body.slice(0, pos).trimEnd();
        const after = cp.body.slice(pos).trimStart();

        cp.body = before;
        const nextCp = {
            part: cp.part,
            chapter: `${cp.chapter} (Parte 2)`,
            date: '',
            color: cp.color,
            tags: [...(cp.tags || [])],
            body: after
        };

        this.checkpoints.splice(this.selected + 1, 0, nextCp);
        this.selected++;
        this.markDirty();
        this.render(container);
    },

    mergeWithNext(container) {
        if (this.selected >= this.checkpoints.length - 1) return;
        this.syncCurrent();

        const curr = this.checkpoints[this.selected];
        const next = this.checkpoints[this.selected + 1];
        if (!confirm(`¿Fusionar "${curr.chapter}" con "${next.chapter}"?`)) return;

        curr.body = [curr.body.trim(), next.body.trim()].filter(Boolean).join('\n\n');
        curr.tags = [...new Set([...(curr.tags || []), ...(next.tags || [])])];
        this.checkpoints.splice(this.selected + 1, 1);

        this.markDirty();
        this.render(container);
    },

    addCheckpoint(afterCurrent) {
        const ref = this.checkpoints[this.selected];
        const fresh = { part: ref?.part || 'PART 1', chapter: 'New Chapter', date: '', color: '#81a2be', tags: [], body: '' };
        if (afterCurrent && ref) {
            this.checkpoints.splice(this.selected + 1, 0, fresh);
            this.selected++;
        } else {
            this.checkpoints.push(fresh);
        }
    },

    serialize() {
        let lastPart = '';
        return this.checkpoints.map(c => {
            const partHeader = c.part !== lastPart ? `# ${lastPart = c.part}\n\n` : '';
            return `${partHeader}=== CHECKPOINT ===\npart: ${c.part}\nchapter: ${c.chapter}\ndate: ${c.date}\ncolor: ${c.color}\ntags: ${(c.tags || []).join(', ')}\n===\n\n${c.body.trim()}\n`;
        }).join('\n');
    },

    /**
     * @param {boolean} exitAfter - leave the editor after a successful save
     * @param {boolean} silent    - true for autosave: status label only, no alert() popups
     */
    async save(exitAfter = false, silent = false) {
        this.syncCurrent();
        clearTimeout(this.autoSaveTimer);
        this.setStatus('⏳ Guardando...', '#81a2be');

        try {
            const res = await fetch('/api/save-story', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ folderPath: this.entry.folderPath, content: this.serialize() })
            });

            if (res.ok) {
                this.isDirty = false;
                this.setStatus('✓ Guardado', '#8bc34a');
                if (exitAfter) {
                    this.detachListeners();
                    handleRoute();
                }
            } else {
                this.setStatus('⚠️ Error al guardar', '#ff4444');
                if (!silent) alert('Error saving story.md');
            }
        } catch (err) {
            console.error(err);
            this.setStatus('⚠️ Sin conexión', '#ff4444');
            if (!silent) alert('Connection error while saving.');
        }
    }
};
