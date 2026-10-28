/**
 * LORE EDITOR PLUGIN
 * Specialized interpreter for narrative pages, Markdown sections, and Hero blocks.
 */
if (typeof CoreEditor !== 'undefined') {
    
    // 1. Define the structural layout for Lore pages
    CoreEditor.registerLayout('lore', [
        { title: "Document Details", icon: "📄", keys: ['id', 'type', 'name', 'aliases'] },
        { title: "Story Sections", icon: "📚", keys: ['sections'] },
        { title: "Extra Information", icon: "📌", keys: ['extra_trivia', 'notes', 'developer_comments'] },
        { title: "System Themes", icon: "🎨", keys: ['global_style', 'palette'] }
    ]);

    // 2. Custom Handler to beautifully render the 'sections' array
    CoreEditor.registerHandler('sections', (key, value, path, level, coreRef) => {
        const sections = Array.isArray(value) ? value : [];
        let html = `<div style="grid-column: 1 / -1; border-left: 3px solid var(--accent); padding-left: 20px; background: rgba(0,0,0,0.15); padding: 20px; border-radius: 8px;">
                    <h3 style="color: var(--accent); margin-top: 0; margin-bottom: 20px;">📚 Story Sections</h3>`;
        
        sections.forEach((sec, index) => {
            const isHero = sec.layout === 'hero';
            
            html += `
            <div class="editor-section-card" style="background: var(--bg-dark); padding: 25px; margin-bottom: 20px; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 4px 10px rgba(0,0,0,0.2);">
                
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border); padding-bottom: 15px; margin-bottom: 20px;">
                    <h4 style="margin: 0; color: var(--text-main); opacity: 0.8; font-size: 1.1rem;">Section ${index + 1}</h4>
                    <button class="btn-remove-array-item" data-path="${path}" data-index="${index}" style="background: rgba(255,0,0,0.1); border: 1px solid #ff4444; color: #ff4444; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-weight: bold; transition: 0.2s;">🗑️ Delete</button>
                </div>
                
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px;">
                    
                    <!-- Title Input -->
                    <div class="editor-field">
                        <label style="display: block; font-weight: bold; margin-bottom: 8px; color: var(--text-main);">Section Title</label>
                        <input type="text" data-path="${path}.${index}.title" data-type="string" value="${sec.title || ''}" style="width: 100%; padding: 10px; background: var(--bg-panel); color: var(--text-main); border: 1px solid var(--border); border-radius: 6px;">
                    </div>

                    <!-- Layout Dropdown (Toggles Text Visibility) -->
                    <div class="editor-field">
                        <label style="display: block; font-weight: bold; margin-bottom: 8px; color: var(--text-main);">Layout Type</label>
                        <select data-path="${path}.${index}.layout" data-type="string" style="width: 100%; padding: 10px; background: var(--bg-panel); color: var(--accent); border: 1px solid var(--border); border-radius: 6px; font-weight: bold; cursor: pointer;" 
                                onchange="this.closest('.editor-section-card').querySelector('.lore-text-container').style.display = this.value === 'hero' ? 'none' : 'block'">
                            <option value="adaptive" ${sec.layout !== 'hero' && sec.layout !== 'split-left' ? 'selected' : ''}>Adaptive (Right Float)</option>
                            <option value="split-left" ${sec.layout === 'split-left' ? 'selected' : ''}>Adaptive (Left Float)</option>
                            <option value="hero" ${sec.layout === 'hero' ? 'selected' : ''}>Hero (Title & Background Only)</option>
                        </select>
                    </div>

                    <!-- Background Input -->
                    <div class="editor-field">
                        <label style="display: block; font-weight: bold; margin-bottom: 8px; color: var(--text-main);">Background (Color or Image)</label>
                        <div style="display: flex; gap: 10px;">
                            <input type="text" data-path="${path}.${index}.background" data-type="string" value="${sec.background || ''}" style="flex-grow: 1; padding: 10px; background: var(--bg-panel); color: var(--text-main); border: 1px solid var(--border); border-radius: 6px;">
                            <button type="button" class="btn-pick-file" data-target="${path}.${index}.background" title="Select Local File" style="padding: 0 15px; font-size: 1.2rem;">📁</button>
                        </div>
                    </div>

                    <!-- Floating Images (Array) -->
                    <div class="editor-field">
                        <label style="display: block; font-weight: bold; margin-bottom: 8px; color: var(--text-main);">Illustrations</label>
                        <div style="display: flex; gap: 10px;">
                            <textarea data-path="${path}.${index}.images" data-type="array" rows="2" style="flex-grow: 1; padding: 10px; background: var(--bg-panel); color: var(--text-main); border: 1px solid var(--border); border-radius: 6px; resize: vertical;">${(sec.images || []).join('\n')}</textarea>
                            <button type="button" class="btn-pick-file" data-target="${path}.${index}.images" title="Add Local Image" style="padding: 0 15px; font-size: 1.2rem;">📁</button>
                        </div>
                    </div>
                </div>

                <!-- Markdown Content Area -->
                <div class="lore-text-container editor-field" style="margin-top: 20px; display: ${isHero ? 'none' : 'block'};">
                    <label style="display: block; font-weight: bold; margin-bottom: 8px; color: var(--text-main);">Content <span style="opacity: 0.6; font-size:0.85em; font-weight:normal;">(Markdown Supported)</span></label>
                    <textarea data-path="${path}.${index}.text" data-type="string" style="width: 100%; padding: 15px; background: var(--bg-panel); color: var(--text-main); border: 1px solid var(--border); border-radius: 6px; min-height: 250px; resize: vertical; line-height: 1.5; font-family: monospace;">${sec.text || ''}</textarea>
                </div>
                
                <!-- Hero Warning Label -->
                <div class="lore-text-container" style="margin-top: 10px; display: ${isHero ? 'block' : 'none'}; text-align: center; color: var(--accent); opacity: 0.8; font-style: italic;">
                    Hero layouts display a large title over the background image. Standard text is hidden.
                </div>
            </div>`;
        });
        
        html += `<button class="btn-add-array-item" data-path="${path}" style="width: 100%; padding: 15px; background: transparent; color: var(--accent); border: 2px dashed var(--accent); border-radius: 8px; cursor: pointer; font-weight: bold; font-size: 1.1rem; transition: 0.2s; margin-top: 10px;">➕ Add New Story Section</button>`;
        html += `</div>`;
        return html;
    });
} else {
    console.warn("CoreEditor is not loaded yet. Make sure it is included before editor_lore.js");
}