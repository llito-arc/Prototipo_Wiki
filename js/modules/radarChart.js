/**
 * ============================================================================
 * STATS DISPLAY MODULE (Formerly RadarChart)
 * ============================================================================
 * Renders character statistics using readable, segmented bar graphs.
 * Supports exact visual counting and handles "Overload" (>10) values gracefully.
 */
const RadarChart = {
    // Default colors mapping for Darksuun stats
    colors: {
        strength: '#ef4444', agility: '#3b82f6', constitution: '#22c55e',
        dexterity: '#f97316', intellect: '#eab308', perception: '#06b6d4',
        sanity: '#8b5cf6', charisma: '#ec4899', magic: '#a855f7'
    },

    /**
     * Renders the segmented stats chart into the provided container.
     * @param {Object} statsData - Key-value pairs of character stats (e.g., { strength: 4, agility: 8 })
     * @param {HTMLElement} containerElement - The DOM element to append the chart to.
     */
    render(statsData, containerElement) {
        if (!statsData || Object.keys(statsData).length === 0) return;

        let hasOverload = false;
        
        // Build the HTML for the stat rows
        const rowsHTML = Object.entries(statsData).map(([key, rawValue]) => {
            const label = key.charAt(0).toUpperCase() + key.slice(1);
            const color = this.colors[key.toLowerCase()] || '#a3a3a3'; // Fallback to gray
            const value = parseInt(rawValue) || 0;
            
            if (value > 10) hasOverload = true;

            // Generate exactly 10 base blocks, plus extra blocks if value > 10
            const totalBlocks = Math.max(10, value);
            let blocksHTML = '';

            for (let i = 1; i <= totalBlocks; i++) {
                if (i <= value) {
                    // Filled Block
                    const isOverloadedBlock = i > 10;
                    const blockColor = isOverloadedBlock ? '#facc15' : color; // Gold if > 10
                    const glow = isOverloadedBlock ? `box-shadow: 0 0 10px ${blockColor};` : `box-shadow: 0 0 5px ${blockColor}88;`;
                    
                    blocksHTML += `<div class="stat-block filled" style="background-color: ${blockColor}; ${glow}"></div>`;
                } else {
                    // Empty Base Block (only renders if value < 10)
                    blocksHTML += `<div class="stat-block empty"></div>`;
                }
            }

            // Determine text styles for the numeric value
            const valueColor = value > 10 ? '#facc15' : '#ffffff';
            const valueGlow = value > 10 ? 'text-shadow: 0 0 8px #facc15;' : '';

            return `
                <div class="stat-row">
                    <div class="stat-label" style="color: ${color};">${label}</div>
                    <div class="stat-track">
                        ${blocksHTML}
                    </div>
                    <div class="stat-value" style="color: ${valueColor}; ${valueGlow}">${value}</div>
                </div>
            `;
        }).join('');

        // Construct HTML wrapper for the component
        const overloadWarningHTML = hasOverload ? `
            <div class="overload-warning radar-pulse-fast">
                <span class="warning-dot"></span> Superhuman Overload Detected
            </div>` : '';

        const html = `
            <style>
                .stats-container { display: flex; flex-direction: column; align-items: center; margin: 3rem 0; width: 100%; font-family: system-ui, -apple-system, sans-serif; }
                .stats-title { font-size: 2rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: var(--text-main, #ffffff); margin-bottom: 2rem; border-bottom: 2px solid var(--border, #333); padding-bottom: 0.5rem; width: 100%; max-width: 700px; text-align: center; }
                
                .stats-grid { width: 100%; max-width: 700px; display: flex; flex-direction: column; gap: 12px; background: var(--bg-panel, #1e1e1e); padding: 25px; border-radius: 8px; border: 1px solid var(--border, #333);}
                
                .stat-row { display: flex; align-items: center; justify-content: space-between; gap: 15px; }
                
                .stat-label { width: 120px; font-size: 0.95rem; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; text-align: right; text-shadow: 0 2px 4px rgba(0,0,0,0.8); }
                
                .stat-track { flex-grow: 1; display: flex; gap: 4px; align-items: center; height: 18px; }
                
                /* Slanted block design for a sci-fi/fantasy aesthetic */
                .stat-block { flex: 1; height: 100%; transform: skew(-15deg); border-radius: 2px; transition: all 0.3s ease; }
                .stat-block.empty { background-color: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); }
                
                .stat-value { width: 35px; font-size: 1.2rem; font-weight: 900; font-family: monospace; text-align: left; }

                .overload-warning { margin-top: 1.5rem; display: flex; align-items: center; gap: 0.75rem; background: rgba(234, 179, 8, 0.1); color: #facc15; font-size: 0.875rem; padding: 0.5rem 1.25rem; border-radius: 9999px; border: 1px solid rgba(234, 179, 8, 0.4); text-transform: uppercase; letter-spacing: 0.1em; font-weight: bold; backdrop-filter: blur(8px); }
                .warning-dot { width: 10px; height: 10px; border-radius: 50%; background-color: #facc15; box-shadow: 0 0 8px #facc15; }
                
                @keyframes radar-pulse-fast { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
                .radar-pulse-fast { animation: radar-pulse-fast 1s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
            </style>
            
            <div class="stats-container theme-target">
                <h2 class="stats-title">Entity Statistics</h2>
                <div class="stats-grid">
                    ${rowsHTML}
                </div>
                ${overloadWarningHTML}
            </div>`;

        containerElement.innerHTML += html;
    }
};