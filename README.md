# Time Tracker (Grid)

A lightweight, spreadsheet-like time tracker that runs entirely in the browser. It supports row-based tracking for work tasks or TRPG resources, with quick range selection for planned vs. used time.

## Features
- Rows for tasks/resources, columns for time slots (default: 48 = 8 hours at 10 minutes each)
- Click to toggle **used**
- Drag to select a range, then choose **planned**, **used**, or clear variants from a popover
- Per-row used count
- LocalStorage persistence
- Add/remove rows, add columns, reset

## How to Use
1. Open `index.html` in a browser.
2. Add rows as needed.
3. Click a cell to toggle **used**.
4. Drag across cells in a single row, release to open the popover:
   - **予定** = planned
   - **塗り** = used
   - **予定消し / 塗り消し / 全クリア** = clear modes

## Files
- `index.html` — markup
- `styles.css` — styling
- `app.js` — state and interactions

## Storage
Data is stored in LocalStorage under the key:
- `time-tracker-grid-v1`

## Notes
- Single-click toggling follows: empty → used, planned → both, both → planned.
- Range actions keep planned/used as separate layers.
