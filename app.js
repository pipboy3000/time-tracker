const STORAGE_KEY = "time-tracker-grid-v1";
const DEFAULT_COLS = 48;
const CELL_EMPTY = "empty";
const CELL_USED = "used";
const CELL_PLANNED = "planned";
const CELL_BOTH = "both";

let sheet = loadSheet();

const grid = document.getElementById("grid");
const emptyState = document.getElementById("empty-state");
const toolbar = document.querySelector(".toolbar");

function loadSheet() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return createEmptySheet();
  }
  try {
    const parsed = JSON.parse(raw);
    return normalizeSheet(parsed);
  } catch (err) {
    console.warn("Failed to parse stored sheet, resetting.");
    return createEmptySheet();
  }
}

function createEmptySheet() {
  return {
    cols: DEFAULT_COLS,
    rows: [createRow(1, DEFAULT_COLS)],
  };
}

function normalizeSheet(candidate) {
  const cols = Number.isFinite(candidate?.cols) && candidate.cols > 0 ? candidate.cols : DEFAULT_COLS;
  const rows = Array.isArray(candidate?.rows) ? candidate.rows : [];

  const normalizedRows = rows.map((row, index) => {
    const label = typeof row?.label === "string" && row.label.trim() ? row.label : `Row ${index + 1}`;
    const id = typeof row?.id === "string" ? row.id : createId();
    const rawCells = Array.isArray(row?.cells) ? row.cells : [];
    const cells = rawCells.map((cell) => {
      if (cell === true) return CELL_USED;
      if (cell === false) return CELL_EMPTY;
      if (
        cell === CELL_USED ||
        cell === CELL_PLANNED ||
        cell === CELL_EMPTY ||
        cell === CELL_BOTH
      ) {
        return cell;
      }
      return CELL_EMPTY;
    });
    if (cells.length < cols) {
      cells.push(...Array(cols - cells.length).fill(CELL_EMPTY));
    }
    if (cells.length > cols) {
      cells.length = cols;
    }
    return { id, label, cells };
  });

  if (normalizedRows.length === 0) {
    return { cols, rows: [createRow(1, cols)] };
  }

  return { cols, rows: normalizedRows };
}

function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `row-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function createRow(index, cols) {
  return {
    id: createId(),
    label: `Row ${index}`,
    cells: Array(cols).fill(CELL_EMPTY),
  };
}

function saveSheet() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sheet));
}

function renderGrid() {
  grid.innerHTML = "";

  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");

  const labelHead = document.createElement("th");
  labelHead.textContent = "Row";
  labelHead.className = "sticky-left col-label";
  headRow.appendChild(labelHead);

  const countHead = document.createElement("th");
  countHead.textContent = "Count";
  countHead.className = "sticky-left-count col-count";
  headRow.appendChild(countHead);

  for (let i = 0; i < sheet.cols; i += 1) {
    const th = document.createElement("th");
    th.textContent = String(i + 1);
    if ((i + 1) % 6 === 0) {
      th.classList.add("col-sep");
    }
    headRow.appendChild(th);
  }

  thead.appendChild(headRow);
  grid.appendChild(thead);

  const tbody = document.createElement("tbody");

  sheet.rows.forEach((row, rowIndex) => {
    const tr = document.createElement("tr");

    const labelCell = document.createElement("td");
    labelCell.className = "sticky-left col-label";

    const labelWrap = document.createElement("div");
    labelWrap.className = "row-label";

    const input = document.createElement("input");
    input.type = "text";
    input.value = row.label;
    input.className = "row-name";
    input.setAttribute("aria-label", `Row ${rowIndex + 1} label`);
    input.addEventListener("input", (event) => {
      sheet.rows[rowIndex].label = event.target.value;
      saveSheet();
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "row-delete";
    deleteButton.textContent = "×";
    deleteButton.setAttribute("aria-label", `Delete Row ${rowIndex + 1}`);
    deleteButton.dataset.action = "delete-row";
    deleteButton.dataset.row = String(rowIndex);

    labelWrap.appendChild(input);
    labelWrap.appendChild(deleteButton);
    labelCell.appendChild(labelWrap);
    tr.appendChild(labelCell);

    const countCell = document.createElement("td");
    countCell.className = "sticky-left-count col-count count-cell";
    countCell.dataset.row = String(rowIndex);
    countCell.textContent = String(countUsed(row));
    tr.appendChild(countCell);

    row.cells.forEach((state, colIndex) => {
      const td = document.createElement("td");
      td.className = "cell";
      if (state === CELL_USED || state === CELL_BOTH) {
        td.classList.add("used");
      }
      if (state === CELL_PLANNED || state === CELL_BOTH) {
        td.classList.add("planned");
      }
      if ((colIndex + 1) % 6 === 0) {
        td.classList.add("col-sep");
      }
      td.dataset.cell = "true";
      td.dataset.row = String(rowIndex);
      td.dataset.col = String(colIndex);
      tr.appendChild(td);
    });

    tbody.appendChild(tr);
  });

  grid.appendChild(tbody);
  emptyState.style.display = sheet.rows.length ? "none" : "flex";
}

function countUsed(row) {
  return row.cells.reduce(
    (sum, cell) => sum + (cell === CELL_USED || cell === CELL_BOTH ? 1 : 0),
    0
  );
}

function addRow() {
  const rowIndex = sheet.rows.length + 1;
  sheet.rows.push(createRow(rowIndex, sheet.cols));
  saveSheet();
  renderGrid();
}

function deleteRow(rowIndex) {
  if (!Number.isInteger(rowIndex)) return;
  sheet.rows.splice(rowIndex, 1);
  if (sheet.rows.length === 0) {
    sheet.rows.push(createRow(1, sheet.cols));
  }
  saveSheet();
  renderGrid();
}

function addCols(amount) {
  sheet.cols += amount;
  sheet.rows.forEach((row) => {
    row.cells.push(...Array(amount).fill(false));
  });
  saveSheet();
  renderGrid();
}

function resetSheet() {
  const confirmed = window.confirm("Reset everything? This will clear all rows and cells.");
  if (!confirmed) return;
  sheet = createEmptySheet();
  saveSheet();
  renderGrid();
}

function updateRowCount(rowIndex) {
  const row = sheet.rows[rowIndex];
  if (!row) return;
  const countCell = grid.querySelector(`.count-cell[data-row="${rowIndex}"]`);
  if (countCell) {
    countCell.textContent = String(countUsed(row));
  }
}

function setCellState(cell, rowIndex, colIndex, value) {
  const row = sheet.rows[rowIndex];
  if (!row) return false;
  if (row.cells[colIndex] === value) return false;

  row.cells[colIndex] = value;
  cell.classList.toggle("used", value === CELL_USED || value === CELL_BOTH);
  cell.classList.toggle("planned", value === CELL_PLANNED || value === CELL_BOTH);
  updateRowCount(rowIndex);
  return true;
}

function handleToolbarClick(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const action = button.dataset.action;
  if (action === "add-row") {
    addRow();
    return;
  }
  if (action === "add-col") {
    const amount = Number(button.dataset.cols) || 1;
    addCols(amount);
    return;
  }
  if (action === "reset") {
    resetSheet();
  }
}

toolbar.addEventListener("click", handleToolbarClick);

grid.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action=\"delete-row\"]");
  if (!button) return;
  const rowIndex = Number(button.dataset.row);
  if (Number.isNaN(rowIndex)) return;
  deleteRow(rowIndex);
});

const selection = {
  active: false,
  rowIndex: null,
  startCol: null,
  endCol: null,
  pointerId: null,
};

const popover = document.createElement("div");
popover.id = "range-popover";
popover.className = "range-popover hidden";
popover.innerHTML = `
  <div class="popover-main">
    <button type="button" data-action="planned">予定</button>
    <button type="button" data-action="used">塗り</button>
  </div>
  <div class="popover-sub">
    <button type="button" data-action="clear-planned">予定消し</button>
    <button type="button" data-action="clear-used">塗り消し</button>
    <button type="button" data-action="clear">全クリア</button>
  </div>
`;
document.body.appendChild(popover);
let popoverOpenedAt = 0;

function clearSelectionHighlight() {
  grid.querySelectorAll(".cell.selected").forEach((cell) => {
    cell.classList.remove("selected");
  });
}

function updateSelectionHighlight() {
  if (selection.rowIndex === null || selection.startCol === null || selection.endCol === null) return;
  const minCol = Math.min(selection.startCol, selection.endCol);
  const maxCol = Math.max(selection.startCol, selection.endCol);
  const cells = grid.querySelectorAll(`td[data-cell][data-row="${selection.rowIndex}"]`);
  cells.forEach((cell, colIndex) => {
    if (colIndex >= minCol && colIndex <= maxCol) {
      cell.classList.add("selected");
    } else {
      cell.classList.remove("selected");
    }
  });
}

function hidePopover() {
  popover.classList.add("hidden");
  popover.dataset.row = "";
  popover.dataset.start = "";
  popover.dataset.end = "";
}

function showPopover(x, y, rowIndex, startCol, endCol) {
  popover.dataset.row = String(rowIndex);
  popover.dataset.start = String(startCol);
  popover.dataset.end = String(endCol);
  popover.classList.remove("hidden");
  popoverOpenedAt = Date.now();

  const rect = popover.getBoundingClientRect();
  const padding = 8;
  const left = Math.min(window.innerWidth - rect.width - padding, Math.max(padding, x));
  const top = Math.min(window.innerHeight - rect.height - padding, Math.max(padding, y));
  popover.style.left = `${left}px`;
  popover.style.top = `${top}px`;
}

function applyPlanned(state) {
  if (state === CELL_EMPTY) return CELL_PLANNED;
  if (state === CELL_USED) return CELL_BOTH;
  return state;
}

function applyUsed(state) {
  if (state === CELL_EMPTY) return CELL_USED;
  if (state === CELL_PLANNED) return CELL_BOTH;
  return state;
}

function clearPlanned(state) {
  if (state === CELL_PLANNED) return CELL_EMPTY;
  if (state === CELL_BOTH) return CELL_USED;
  return state;
}

function clearUsed(state) {
  if (state === CELL_USED) return CELL_EMPTY;
  if (state === CELL_BOTH) return CELL_PLANNED;
  return state;
}

function applyRangeAction(rowIndex, startCol, endCol, action) {
  const row = sheet.rows[rowIndex];
  if (!row) return;
  const minCol = Math.min(startCol, endCol);
  const maxCol = Math.max(startCol, endCol);
  let changed = false;

  for (let col = minCol; col <= maxCol; col += 1) {
    const current = row.cells[col];
    let next = current;
    if (action === "planned") {
      next = applyPlanned(current);
    } else if (action === "used") {
      next = applyUsed(current);
    } else if (action === "clear-planned") {
      next = clearPlanned(current);
    } else if (action === "clear-used") {
      next = clearUsed(current);
    } else if (action === "clear") {
      next = CELL_EMPTY;
    }
    if (next === current) continue;
    row.cells[col] = next;
    const cell = grid.querySelector(`td[data-cell][data-row="${rowIndex}"][data-col="${col}"]`);
    if (cell) {
      cell.classList.toggle("used", next === CELL_USED || next === CELL_BOTH);
      cell.classList.toggle("planned", next === CELL_PLANNED || next === CELL_BOTH);
    }
    changed = true;
  }

  if (changed) {
    updateRowCount(rowIndex);
    saveSheet();
  }
}

function toggleSingleCell(cell, rowIndex, colIndex) {
  const current = sheet.rows[rowIndex]?.cells[colIndex] ?? CELL_EMPTY;
  let next = current;
  if (current === CELL_EMPTY) next = CELL_USED;
  else if (current === CELL_USED) next = CELL_EMPTY;
  else if (current === CELL_PLANNED) next = CELL_BOTH;
  else if (current === CELL_BOTH) next = CELL_PLANNED;
  const changed = setCellState(cell, rowIndex, colIndex, next);
  if (changed) {
    saveSheet();
  }
}

grid.addEventListener("pointerdown", (event) => {
  const cell = event.target.closest("td[data-cell]");
  if (!cell) return;

  event.preventDefault();
  hidePopover();
  clearSelectionHighlight();

  const rowIndex = Number(cell.dataset.row);
  const colIndex = Number(cell.dataset.col);
  const row = sheet.rows[rowIndex];
  if (!row) return;

  selection.active = true;
  selection.rowIndex = rowIndex;
  selection.startCol = colIndex;
  selection.endCol = colIndex;
  selection.pointerId = event.pointerId;

  grid.setPointerCapture(event.pointerId);
  updateSelectionHighlight();
});

grid.addEventListener("pointermove", (event) => {
  if (!selection.active) return;
  if (selection.pointerId !== event.pointerId) return;

  const target = document.elementFromPoint(event.clientX, event.clientY);
  const cell = target?.closest("td[data-cell]");
  if (!cell) return;

  const rowIndex = Number(cell.dataset.row);
  const colIndex = Number(cell.dataset.col);
  if (rowIndex !== selection.rowIndex) return;

  if (selection.endCol !== colIndex) {
    selection.endCol = colIndex;
    updateSelectionHighlight();
  }
});

grid.addEventListener("pointerup", (event) => {
  if (!selection.active) return;
  if (selection.pointerId !== event.pointerId) return;

  selection.active = false;
  selection.pointerId = null;

  if (grid.hasPointerCapture(event.pointerId)) {
    grid.releasePointerCapture(event.pointerId);
  }

  const rowIndex = selection.rowIndex;
  const startCol = selection.startCol;
  const endCol = selection.endCol;

  if (rowIndex === null || startCol === null || endCol === null) {
    clearSelectionHighlight();
    return;
  }

  if (startCol === endCol) {
    const cell = grid.querySelector(
      `td[data-cell][data-row="${rowIndex}"][data-col="${startCol}"]`
    );
    if (cell) {
      toggleSingleCell(cell, rowIndex, startCol);
    }
    clearSelectionHighlight();
    return;
  }

  showPopover(event.clientX + 8, event.clientY + 8, rowIndex, startCol, endCol);
});

grid.addEventListener("pointercancel", (event) => {
  if (!selection.active) return;
  if (selection.pointerId !== event.pointerId) return;
  selection.active = false;
  selection.pointerId = null;
  clearSelectionHighlight();
  hidePopover();
});

popover.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const rowIndex = Number(popover.dataset.row);
  const startCol = Number(popover.dataset.start);
  const endCol = Number(popover.dataset.end);
  if (Number.isNaN(rowIndex) || Number.isNaN(startCol) || Number.isNaN(endCol)) return;

  const action = button.dataset.action;
  if (
    action === "planned" ||
    action === "used" ||
    action === "clear" ||
    action === "clear-planned" ||
    action === "clear-used"
  ) {
    applyRangeAction(rowIndex, startCol, endCol, action);
  }

  hidePopover();
  clearSelectionHighlight();
});

document.addEventListener("click", (event) => {
  if (popover.classList.contains("hidden")) return;
  if (Date.now() - popoverOpenedAt < 150) return;
  if (popover.contains(event.target)) return;
  hidePopover();
  clearSelectionHighlight();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    hidePopover();
    clearSelectionHighlight();
  }
});

renderGrid();
