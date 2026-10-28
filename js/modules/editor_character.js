/**
 * CHARACTER EDITOR PLUGIN
 * Tells the CoreEditor how to layout the form when entry type is "character".
 */
if (typeof CoreEditor !== 'undefined') {
    CoreEditor.registerLayout('character', [
        { title: "Core Identity", icon: "👤", keys: ['id', 'type', 'name', 'title', 'aliases'] },
        { title: "Biography & Traits", icon: "📖", keys: ['profile', 'appearance', 'psychology'] },
        { title: "Combat & Mechanics", icon: "⚔️", keys: ['combat', 'stats'] },
        { title: "Relationships", icon: "🤝", keys: ['relationships'] },
        { title: "Lore & Notes", icon: "📜", keys: ['extra_trivia', 'notes', 'developer_comments'] },
        { title: "System Themes", icon: "🎨", keys: ['global_style', 'palette'] }
    ]);
} else {
    console.warn("CoreEditor is not loaded yet. Make sure it is included before editor_character.js");
}