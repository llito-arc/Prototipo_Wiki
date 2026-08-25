/**
 * RADAR CHART MODULE
 * Renders the Entity Power Level SVG graphic based on character stats.
 */
const RadarChart = {
    // Default colors mapping for Darksuun stats
    colors: {
        strength: '#ef4444', agility: '#3b82f6', constitution: '#22c55e',
        dexterity: '#f97316', intellect: '#eab308', perception: '#06b6d4',
        sanity: '#8b5cf6', charisma: '#ec4899', magic: '#a855f7'
    },

    render(statsData, containerElement) {
        if (!statsData || Object.keys(statsData).length === 0) return;

        // Convert JSON stats object into an array compatible with the chart
        const statsConfig = Object.entries(statsData).map(([key, value]) => ({
            id: key,
            label: key.charAt(0).toUpperCase() + key.slice(1),
            color: this.colors[key.toLowerCase()] || '#a3a3a3', // Fallback to gray
            value: parseInt(value) || 0
        }));

        const size = 600;
        const center = size / 2;
        const maxBaseRadius = 140; 
        const maxOverloadRadius = 220; 
        const gridLevels = [2, 4, 6, 8, 10]; 

        let hasOverload = false;
        const totalStats = statsConfig.length;

        const pointsData = statsConfig.map((stat, i) => {
            const angle = (Math.PI * 2 * i) / totalStats - Math.PI / 2;
            if (stat.value > 10) hasOverload = true;

            const distance = stat.value <= 10 
                ? (stat.value / 10) * maxBaseRadius 
                : maxBaseRadius + ((stat.value - 10) / 5) * (maxOverloadRadius - maxBaseRadius);
                
            return {
                ...stat,
                x: center + distance * Math.cos(angle),
                y: center + distance * Math.sin(angle),
                isOverloaded: stat.value > 10,
                angle
            };
        });

        // SVG Generation (Your custom code adapted)
        let svgContent = `<svg viewBox="0 0 ${size} ${size}" class="radar-svg">
            <defs>
                <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="5" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
                <filter id="overloadGlow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="15" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
            </defs>
            <circle cx="${center}" cy="${center}" r="${maxOverloadRadius}" fill="none" stroke="rgba(234, 179, 8, 0.15)" stroke-width="1" stroke-dasharray="4 8" />
            <circle cx="${center}" cy="${center}" r="${maxOverloadRadius + 4}" fill="none" stroke="rgba(234, 179, 8, 0.05)" stroke-width="1" />
        `;

        gridLevels.forEach(level => {
            const radius = (level / 10) * maxBaseRadius;
            const pts = statsConfig.map((_, i) => {
                const angle = (Math.PI * 2 * i) / totalStats - Math.PI / 2;
                return `${center + radius * Math.cos(angle)},${center + radius * Math.sin(angle)}`;
            }).join(' ');

            const isLimit = level === 10;
            svgContent += `
                <polygon points="${pts}"
                    fill="${isLimit ? 'rgba(255,255,255,0.02)' : 'none'}"
                    stroke="${isLimit ? 'rgba(255, 255, 255, 0.3)' : 'rgba(255, 255, 255, 0.06)'}"
                    stroke-width="${isLimit ? '2' : '1'}"
                    stroke-dasharray="${isLimit ? 'none' : '3 5'}"
                />`;
        });

        statsConfig.forEach((_, i) => {
            const angle = (Math.PI * 2 * i) / totalStats - Math.PI / 2;
            svgContent += `
                <line x1="${center}" y1="${center}"
                    x2="${center + maxOverloadRadius * Math.cos(angle)}" 
                    y2="${center + maxOverloadRadius * Math.sin(angle)}"
                    stroke="rgba(255, 255, 255, 0.05)" stroke-width="1"
                />`;
        });

        const polygonPoints = pointsData.map(p => `${p.x},${p.y}`).join(' ');
        svgContent += `
            <polygon points="${polygonPoints}"
                fill="rgba(255, 255, 255, 0.12)"
                stroke="${hasOverload ? '#facc15' : '#ffffff'}"
                stroke-width="${hasOverload ? '3' : '2'}"
                filter="${hasOverload ? 'url(#overloadGlow)' : 'url(#glow)'}"
            />`;

        pointsData.forEach(p => {
            const labelRadius = maxOverloadRadius + 45;
            const labelX = center + labelRadius * Math.cos(p.angle);
            const labelY = center + labelRadius * Math.sin(p.angle);

            svgContent += `
                <circle cx="${p.x}" cy="${p.y}" r="${p.isOverloaded ? 7 : 4}" 
                    fill="${p.isOverloaded ? '#facc15' : p.color}"
                    filter="${p.isOverloaded ? 'url(#overloadGlow)' : 'none'}"
                />`;

            if (p.isOverloaded) {
                svgContent += `
                    <line x1="${center + maxBaseRadius * Math.cos(p.angle)}"
                        y1="${center + maxBaseRadius * Math.sin(p.angle)}"
                        x2="${p.x}" y2="${p.y}"
                        stroke="#facc15" stroke-width="2" stroke-dasharray="4 4"
                        class="radar-pulse-fast" style="opacity: 0.9;"
                    />`;
            }

            svgContent += `
                <text x="${labelX}" y="${labelY - 6}" fill="${p.isOverloaded ? '#facc15' : '#a3a3a3'}"
                    font-size="13" font-weight="bold" text-anchor="middle" alignment-baseline="middle"
                    style="text-transform: uppercase; letter-spacing: 0.1em; text-shadow: 0 4px 8px rgba(0,0,0,0.9);"
                >${p.label}</text>
                <text x="${labelX}" y="${labelY + 16}" fill="${p.isOverloaded ? '#facc15' : '#ffffff'}"
                    font-size="18" font-weight="${p.isOverloaded ? '900' : 'bold'}" text-anchor="middle"
                    style="font-family: monospace; text-shadow: 0 2px 5px rgba(0,0,0,0.8);"
                >${p.value}</text>`;
        });

        svgContent += `
            <circle cx="${center}" cy="${center}" r="4" fill="#ffffff" filter="url(#glow)"/>
            <circle cx="${center}" cy="${center}" r="12" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="1.5" stroke-dasharray="6 4">
                <animateTransform attributeName="transform" type="rotate" from="0 ${center} ${center}" to="360 ${center} ${center}" dur="8s" repeatCount="indefinite" />
            </circle>
            <circle cx="${center}" cy="${center}" r="18" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1" stroke-dasharray="2 6">
                <animateTransform attributeName="transform" type="rotate" from="360 ${center} ${center}" to="0 ${center} ${center}" dur="12s" repeatCount="indefinite" />
            </circle>
        </svg>`;

        // Construct HTML wrapper for the component
        const overloadWarningHTML = hasOverload ? `
            <div class="overload-warning radar-pulse-fast">
                <span class="warning-dot"></span> Superhuman Overload Detected
            </div>` : '';

        const html = `
            <style>
                .radar-container { display: flex; flex-direction: column; align-items: center; margin: 3rem 0; width: 100%; }
                .radar-title { font-size: 2rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; background: linear-gradient(to right, #d4d4d4, #ffffff, #737373); background-clip: text; -webkit-background-clip: text; color: transparent; margin-bottom: 2rem; text-shadow: 0 2px 4px rgba(0,0,0,0.1); }
                .radar-wrapper { position: relative; width: 100%; max-width: 600px; aspect-ratio: 1/1; display: flex; justify-content: center; filter: drop-shadow(0 25px 25px rgba(0,0,0,0.5)); }
                .radar-svg { width: 100%; height: 100%; overflow: visible; }
                .overload-warning { position: absolute; bottom: -1rem; display: flex; align-items: center; gap: 0.75rem; background: rgba(234, 179, 8, 0.1); color: #facc15; font-size: 0.875rem; padding: 0.5rem 1.25rem; border-radius: 9999px; border: 1px solid rgba(234, 179, 8, 0.4); text-transform: uppercase; letter-spacing: 0.1em; font-weight: bold; backdrop-filter: blur(8px); box-shadow: 0 0 20px rgba(234, 179, 8, 0.25); z-index: 20; }
                .warning-dot { width: 10px; height: 10px; border-radius: 50%; background-color: #facc15; box-shadow: 0 0 8px #facc15; }
                @keyframes radar-pulse-fast { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
                .radar-pulse-fast { animation: radar-pulse-fast 1s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
            </style>
            
            <div class="radar-container">
                <h2 class="radar-title">Stats</h2>
                <div class="radar-wrapper">
                    ${svgContent}
                    ${overloadWarningHTML}
                </div>
            </div>`;

        containerElement.innerHTML += html;
    }
};