/**
 * Winner Workbook - Interactive Client Application
 * Handles ruled notebook phrase-continuation exercises, auto-save,
 * progress tracking, themes, and export/print functionality.
 */

(function () {
  'use strict';

  // Default winner sentence-continuation stems
  const DEFAULT_PROMPTS = [
    {
      id: "prompt-1",
      stem: "Today, my standard of excellence is",
      continuation: ""
    },
    {
      id: "prompt-2",
      stem: "When I encounter friction or resistance, I will choose to",
      continuation: ""
    },
    {
      id: "prompt-3",
      stem: "One bold action that moves the needle today is",
      continuation: ""
    },
    {
      id: "prompt-4",
      stem: "I feel most energized and unstoppable when",
      continuation: ""
    },
    {
      id: "prompt-5",
      stem: "The limiting story I refuse to entertain today is",
      continuation: ""
    },
    {
      id: "prompt-6",
      stem: "Tonight, I will look in the mirror and be proud because",
      continuation: ""
    }
  ];

  const SUGGESTION_STEMS = [
    "If I bring 5% more awareness to my priorities today",
    "The biggest opportunity in front of me right now is",
    "I choose clarity and decisive action over",
    "I am deeply grateful for the chance to",
    "My focus is 100% committed to",
    "A boundary I will honor today without apology is",
    "To be a high performer today, I need to let go of"
  ];

  // Storage Keys
  const STORAGE_PREFIX = "winner_workbook_v1_";
  const THEME_KEY = "winner_workbook_theme";

  // Application State
  let currentDate = getTodayDateString();
  let exercises = [];
  let saveTimeout = null;

  // DOM Elements
  const exerciseListEl = document.getElementById("exerciseList");
  const datePickerEl = document.getElementById("datePicker");
  const progressTextEl = document.getElementById("progressText");
  const progressBarFillEl = document.getElementById("progressBarFill");
  const saveStatusEl = document.getElementById("saveStatus");
  const themeSelectEl = document.getElementById("themeSelect");
  const printBtnEl = document.getElementById("printBtn");
  const exportBtnEl = document.getElementById("exportBtn");
  const resetBtnEl = document.getElementById("resetBtn");
  const addPromptBtnEl = document.getElementById("addPromptBtn");
  const suggestionsContainerEl = document.getElementById("promptSuggestions");
  const toastEl = document.getElementById("toast");

  // Custom Prompt Modal Elements
  const customModalEl = document.getElementById("customModal");
  const customPromptInputEl = document.getElementById("customPromptInput");
  const cancelModalBtnEl = document.getElementById("cancelModalBtn");
  const confirmModalBtnEl = document.getElementById("confirmModalBtn");

  /**
   * Initialize Application
   */
  function init() {
    initTheme();
    initDate();
    loadDayData(currentDate);
    renderSuggestions();
    bindEvents();
  }

  /**
   * Helper: Get YYYY-MM-DD for today in local time
   */
  function getTodayDateString() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  /**
   * Theme Management
   */
  function initTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY) || "linen";
    setTheme(savedTheme);
    if (themeSelectEl) {
      themeSelectEl.value = savedTheme;
    }
  }

  function setTheme(theme) {
    if (theme === "linen") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", theme);
    }
    localStorage.setItem(THEME_KEY, theme);
  }

  /**
   * Date Initialization
   */
  function initDate() {
    if (datePickerEl) {
      datePickerEl.value = currentDate;
    }
  }

  /**
   * Load data for a specific date
   */
  function loadDayData(dateStr) {
    const key = STORAGE_PREFIX + dateStr;
    const raw = localStorage.getItem(key);

    if (raw) {
      try {
        exercises = JSON.parse(raw);
      } catch (e) {
        console.error("Failed to parse saved workbook data", e);
        exercises = JSON.parse(JSON.stringify(DEFAULT_PROMPTS));
      }
    } else {
      // First time for this date: initialize with default prompts
      exercises = JSON.parse(JSON.stringify(DEFAULT_PROMPTS));
      saveDayData(false);
    }

    renderExercises();
    updateProgress();
  }

  /**
   * Save data with optional debounce
   */
  function saveDayData(triggerVisualStatus = true) {
    if (triggerVisualStatus) {
      setSaveStatus("saving", "Saving...");
    }

    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
      const key = STORAGE_PREFIX + currentDate;
      localStorage.setItem(key, JSON.stringify(exercises));
      if (triggerVisualStatus) {
        setSaveStatus("saved", "Saved to browser");
      }
      updateProgress();
    }, 250);
  }

  function setSaveStatus(type, text) {
    if (!saveStatusEl) return;
    saveStatusEl.className = `save-status ${type}`;
    const dot = saveStatusEl.querySelector(".save-dot") || document.createElement("span");
    dot.className = "save-dot";
    saveStatusEl.innerHTML = "";
    saveStatusEl.appendChild(dot);
    saveStatusEl.appendChild(document.createTextNode(" " + text));
  }

  /**
   * Render all exercise cards
   */
  function renderExercises() {
    if (!exerciseListEl) return;
    exerciseListEl.innerHTML = "";

    exercises.forEach((item, index) => {
      const card = createExerciseElement(item, index);
      exerciseListEl.appendChild(card);
    });
  }

  /**
   * Create an individual exercise card element
   */
  function createExerciseElement(item, index) {
    const card = document.createElement("div");
    card.className = "exercise-item";
    card.id = `item-${item.id}`;

    const numStr = String(index + 1).padStart(2, "0");
    const isCompleted = (item.continuation && item.continuation.trim().length > 0);

    card.innerHTML = `
      <div class="exercise-header">
        <span class="exercise-badge">${numStr}</span>
        <div class="exercise-actions">
          <button class="btn-item-action btn-item-clear" title="Clear row" aria-label="Clear row">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>
          </button>
          <button class="btn-item-action btn-item-delete" title="Delete prompt" aria-label="Delete prompt">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
      </div>
      <div class="lined-exercise-block">
        <span class="phrase-stem">${escapeHtml(item.stem)}</span>
        <div 
          class="phrase-input" 
          contenteditable="true" 
          role="textbox"
          aria-multiline="true"
          spellcheck="true"
          data-placeholder="continue writing here..."
        ></div>
      </div>
      <div class="exercise-meta">
        <span class="status-check ${isCompleted ? 'visible' : ''}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
          Done
        </span>
        <span class="char-count">${(item.continuation || "").length} chars</span>
      </div>
    `;

    const inputEl = card.querySelector(".phrase-input");
    const clearBtn = card.querySelector(".btn-item-clear");
    const deleteBtn = card.querySelector(".btn-item-delete");
    const charCountEl = card.querySelector(".char-count");
    const statusCheckEl = card.querySelector(".status-check");

    // Populate initial text safely
    if (item.continuation) {
      inputEl.innerText = item.continuation;
    }

    // Input events
    inputEl.addEventListener("input", () => {
      const text = inputEl.innerText;
      item.continuation = text;
      
      // Update counts & status
      charCountEl.innerText = `${text.length} chars`;
      if (text.trim().length > 0) {
        statusCheckEl.classList.add("visible");
      } else {
        statusCheckEl.classList.remove("visible");
      }

      saveDayData(true);
    });

    // Handle paste to keep text clean and avoid styling corruption
    inputEl.addEventListener("paste", (e) => {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData).getData("text/plain");
      document.execCommand("insertText", false, text);
    });

    // Enter key creates line breaks within the ruled lines
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        // Natural break onto the next ruled line
      }
    });

    // Clear row
    clearBtn.addEventListener("click", () => {
      inputEl.innerText = "";
      item.continuation = "";
      charCountEl.innerText = "0 chars";
      statusCheckEl.classList.remove("visible");
      saveDayData(true);
      showToast("Row cleared");
      inputEl.focus();
    });

    // Delete row
    deleteBtn.addEventListener("click", () => {
      if (exercises.length <= 1) {
        showToast("Keep at least one exercise row!");
        return;
      }
      exercises.splice(index, 1);
      saveDayData(true);
      renderExercises();
      updateProgress();
      showToast("Exercise removed");
    });

    return card;
  }

  /**
   * Update completion progress bar
   */
  function updateProgress() {
    if (!progressTextEl || !progressBarFillEl) return;
    const total = exercises.length;
    const completed = exercises.filter(item => item.continuation && item.continuation.trim().length > 0).length;
    const pct = total === 0 ? 0 : Math.round((completed / total) * 100);

    progressTextEl.innerText = `${completed} of ${total} completed (${pct}%)`;
    progressBarFillEl.style.width = `${pct}%`;
  }

  /**
   * Render suggestion chips
   */
  function renderSuggestions() {
    if (!suggestionsContainerEl) return;
    suggestionsContainerEl.innerHTML = "";

    SUGGESTION_STEMS.forEach(stem => {
      const chip = document.createElement("button");
      chip.className = "suggestion-chip";
      chip.type = "button";
      chip.innerText = `+ "${stem}..."`;
      chip.addEventListener("click", () => {
        addExerciseStem(stem);
      });
      suggestionsContainerEl.appendChild(chip);
    });
  }

  /**
   * Add new exercise stem to list
   */
  function addExerciseStem(stemText) {
    const cleaned = stemText.trim().replace(/\.+$/, "");
    const newId = "prompt-" + Date.now();
    exercises.push({
      id: newId,
      stem: cleaned,
      continuation: ""
    });

    saveDayData(true);
    renderExercises();
    updateProgress();
    showToast(`Added: "${cleaned}..."`);

    // Auto focus the newly added item's input
    setTimeout(() => {
      const newCard = document.getElementById(`item-${newId}`);
      if (newCard) {
        newCard.scrollIntoView({ behavior: "smooth", block: "center" });
        const input = newCard.querySelector(".phrase-input");
        if (input) input.focus();
      }
    }, 100);
  }

  /**
   * Export all rows to formatted Markdown / Text
   */
  function exportWorkbook() {
    let md = `# Winner Workbook — ${currentDate}\n\n`;
    exercises.forEach((item, index) => {
      const num = String(index + 1).padStart(2, "0");
      const cont = (item.continuation || "").trim();
      md += `### ${num}. ${item.stem}\n`;
      md += `${cont.length > 0 ? cont : "*(Unfinished)*"}\n\n`;
    });

    navigator.clipboard.writeText(md).then(() => {
      showToast("Copied entries to clipboard in Markdown format!");
    }).catch(() => {
      // Fallback prompt
      const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `winner-workbook-${currentDate}.md`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Downloaded entries as Markdown file!");
    });
  }

  /**
   * Reset today's workbook
   */
  function resetWorkbook() {
    const confirmed = confirm("Are you sure you want to reset all responses for this date? This cannot be undone.");
    if (!confirmed) return;

    exercises.forEach(item => {
      item.continuation = "";
    });

    saveDayData(true);
    renderExercises();
    updateProgress();
    showToast("Workbook reset for " + currentDate);
  }

  /**
   * Toast Notification Utility
   */
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.innerText = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2800);
  }

  /**
   * Escape HTML utility
   */
  function escapeHtml(str) {
    if (!str) return "";
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  /**
   * Bind event listeners
   */
  function bindEvents() {
    // Theme selection
    if (themeSelectEl) {
      themeSelectEl.addEventListener("change", (e) => {
        setTheme(e.target.value);
      });
    }

    // Date change
    if (datePickerEl) {
      datePickerEl.addEventListener("change", (e) => {
        currentDate = e.target.value;
        loadDayData(currentDate);
        showToast("Viewing date: " + currentDate);
      });
    }

    // Print button
    if (printBtnEl) {
      printBtnEl.addEventListener("click", () => {
        window.print();
      });
    }

    // Export button
    if (exportBtnEl) {
      exportBtnEl.addEventListener("click", exportWorkbook);
    }

    // Reset button
    if (resetBtnEl) {
      resetBtnEl.addEventListener("click", resetWorkbook);
    }

    // Custom prompt modal
    if (addPromptBtnEl) {
      addPromptBtnEl.addEventListener("click", () => {
        customPromptInputEl.value = "";
        customModalEl.classList.add("active");
        setTimeout(() => customPromptInputEl.focus(), 50);
      });
    }

    if (cancelModalBtnEl) {
      cancelModalBtnEl.addEventListener("click", () => {
        customModalEl.classList.remove("active");
      });
    }

    if (confirmModalBtnEl) {
      confirmModalBtnEl.addEventListener("click", () => {
        const val = customPromptInputEl.value.trim();
        if (val) {
          addExerciseStem(val);
          customModalEl.classList.remove("active");
        } else {
          customPromptInputEl.focus();
        }
      });
    }

    // Close modal on Escape or background click
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && customModalEl.classList.contains("active")) {
        customModalEl.classList.remove("active");
      }
    });

    if (customModalEl) {
      customModalEl.addEventListener("click", (e) => {
        if (e.target === customModalEl) {
          customModalEl.classList.remove("active");
        }
      });
    }
  }

  // Run init on DOM ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
