# Agent Notes

## Project Summary
A static, browser-based time tracker with a grid UI. It stores data in LocalStorage and uses plain HTML/CSS/JS (no build step).

## Key Behaviors
- **Single click:** toggles used while preserving planned.
  - empty → used
  - planned → both
  - both → planned
  - used → empty
- **Range selection:** drag within a row, then choose an action from the popover.
  - planned / used / clear-planned / clear-used / clear-all
- Planned and used are stored as separate layers (state = empty/used/planned/both).

## Data Model (JS)
Row cells are strings:
- `empty`, `used`, `planned`, `both`

LocalStorage key:
- `time-tracker-grid-v1`

## Files
- `index.html` — layout
- `styles.css` — visual styling
- `app.js` — state, persistence, interactions

## Editing Guidance
- Keep it framework-free and self-contained.
- Prefer small, targeted changes.
- If you change cell states, update the migration logic in `normalizeSheet`.
