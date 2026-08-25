/**
 * HOME TEMPLATE MODULE
 * Renders the main landing page of the wiki with portal links.
 */
const HomeTemplate = {
    render(container) {
        // We inject a portal-like layout for the main database
        container.innerHTML = `
            <div class="home-container">
                <header class="home-header">
                    <h1>Darksuun Database</h1>
                    <p>Central archive of the wastelands, entities, and historical records.</p>
                </header>

                <div class="home-grid">
                    <!-- Card 1: Placeholder for Lore -->
                    <div class="home-card" onclick="alert('Page under construction: Locations')">
                        <h3>🌍 Locations</h3>
                        <p>Explore the central cardinal point and surrounding territories.</p>
                    </div>
                    
                    <!-- Card 2: Placeholder for Mechanics/Combat -->
                    <div class="home-card" onclick="alert('Page under construction: Combat System')">
                        <h3>⚔️ Combat System</h3>
                        <p>Rules, weapon mechanics, and Entity Power Level guidelines.</p>
                    </div>
                    
                    <!-- Card 3: Placeholder for Timeline -->
                    <div class="home-card" onclick="alert('Page under construction: Timeline')">
                        <h3>📜 Timeline</h3>
                        <p>Historical events from the perfect kingdom of the past to the present day.</p>
                    </div>
                </div>
            </div>
        `;
    }
};