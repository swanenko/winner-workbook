/**
 * Winner Workbook — Template-Driven Exercise Builder
 * Fetches and parses a structured Markdown template file (default: templates/business-ideas.md),
 * renders each topic as a separate accessible tab, auto-saves responses in localStorage, and exports Markdown.
 */
(function () {
  'use strict';

  const DEFAULT_TEMPLATE_PATH = './templates/business-ideas.md';
  const STORAGE_RESPONSES_KEY = 'winner_workbook_responses_v2';
  const STORAGE_CUSTOM_TEMPLATE_KEY = 'winner_workbook_custom_template_v2';
  const STORAGE_ACTIVE_TAB_KEY = 'winner_workbook_active_tab_v1';

  let activeTemplateRaw = '';
  let parsedWorkbook = null;
  let activeTabIndex = loadActiveTabIndex();
  let responses = loadResponses();
  let saveTimer = null;
  let toastTimer = null;

  // DOM Elements
  const workbookTitleEl = document.getElementById('workbookTitle');
  const workbookSubtitleEl = document.getElementById('workbookSubtitle');
  const sourceBadgeEl = document.getElementById('sourceBadge');
  const topicTabsEl = document.getElementById('topicTabs');
  const topicsContainerEl = document.getElementById('topicsContainer');
  const loadErrorEl = document.getElementById('loadError');
  const loadErrorTextEl = document.getElementById('loadErrorText');
  const progressTextEl = document.getElementById('progressText');
  const progressFillEl = document.getElementById('progressFill');
  const progressTrackEl = document.querySelector('.progress-track');
  const saveStatusEl = document.getElementById('saveStatus');
  const saveStatusTextEl = document.getElementById('saveStatusText');

  const templateBtnEl = document.getElementById('templateBtn');
  const exportBtnEl = document.getElementById('exportBtn');
  const printBtnEl = document.getElementById('printBtn');
  const clearBtnEl = document.getElementById('clearBtn');

  const templateDialogEl = document.getElementById('templateDialog');
  const templateFileInputEl = document.getElementById('templateFileInput');
  const templateSourceInputEl = document.getElementById('templateSourceInput');
  const resetTemplateBtnEl = document.getElementById('resetTemplateBtn');
  const applyTemplateBtnEl = document.getElementById('applyTemplateBtn');
  const toastEl = document.getElementById('toast');

  function loadResponses() {
    try {
      const raw = localStorage.getItem(STORAGE_RESPONSES_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function loadActiveTabIndex() {
    const raw = localStorage.getItem(STORAGE_ACTIVE_TAB_KEY);
    const parsed = Number.parseInt(raw || '0', 10);
    return Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
  }

  function persistResponses() {
    try {
      localStorage.setItem(STORAGE_RESPONSES_KEY, JSON.stringify(responses));
    } catch {
      // Ignore storage quota errors
    }
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 3000);
  }

  function setSaveIndicator(saving) {
    if (saving) {
      saveStatusEl.classList.add('saving');
      saveStatusTextEl.textContent = 'Saving…';
    } else {
      saveStatusEl.classList.remove('saving');
      saveStatusTextEl.textContent = 'Saved locally';
    }
  }

  async function fetchDefaultTemplate() {
    const response = await fetch(DEFAULT_TEMPLATE_PATH, { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error(`Could not load ${DEFAULT_TEMPLATE_PATH} (HTTP ${response.status}).`);
    }
    return response.text();
  }

  function stripLeadingNumber(title) {
    return title.replace(/^\d+\.\s*/, '').trim();
  }

  function selectTab(index, focusTab = false) {
    if (!parsedWorkbook || !parsedWorkbook.topics.length) return;
    const maxIndex = parsedWorkbook.topics.length - 1;
    activeTabIndex = Math.max(0, Math.min(index, maxIndex));
    localStorage.setItem(STORAGE_ACTIVE_TAB_KEY, String(activeTabIndex));

    const tabs = topicTabsEl.querySelectorAll('[role="tab"]');
    const panels = topicsContainerEl.querySelectorAll('[role="tabpanel"]');

    tabs.forEach((tab, i) => {
      const isSelected = i === activeTabIndex;
      tab.setAttribute('aria-selected', String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
      if (isSelected && focusTab) {
        tab.focus();
      }
    });

    panels.forEach((panel, i) => {
      panel.hidden = i !== activeTabIndex;
    });
  }

  function applyTemplate(markdownText, sourceLabel) {
    const parsed = window.TemplateParser.parseTemplateMarkdown(markdownText);
    if (!parsed.topics.length) {
      loadErrorTextEl.textContent = 'No topics (## Heading) were found in the template source.';
      loadErrorEl.hidden = false;
      return false;
    }

    loadErrorEl.hidden = true;
    activeTemplateRaw = markdownText;
    parsedWorkbook = parsed;
    sourceBadgeEl.textContent = `Source: ${sourceLabel}`;

    if (activeTabIndex >= parsedWorkbook.topics.length) {
      activeTabIndex = 0;
    }

    renderWorkbook();
    selectTab(activeTabIndex, false);
    updateProgress();
    return true;
  }

  function renderWorkbook() {
    workbookTitleEl.textContent = parsedWorkbook.title;
    workbookSubtitleEl.textContent = parsedWorkbook.description || 'Complete each task tab below.';
    document.title = `${parsedWorkbook.title} — Winner Workbook`;

    topicTabsEl.innerHTML = '';
    topicsContainerEl.innerHTML = '';

    const totalTopics = parsedWorkbook.topics.length;

    parsedWorkbook.topics.forEach((topic, topicIndex) => {
      const tabId = `tab-${topic.id}`;
      const panelId = `panel-${topic.id}`;
      const cleanTitle = stripLeadingNumber(topic.title);
      const stepLabel = String(topicIndex + 1).padStart(2, '0');

      // Tab Button
      const tabBtn = document.createElement('button');
      tabBtn.type = 'button';
      tabBtn.id = tabId;
      tabBtn.className = 'topic-tab';
      tabBtn.setAttribute('role', 'tab');
      tabBtn.setAttribute('aria-controls', panelId);
      tabBtn.setAttribute('aria-selected', 'false');
      tabBtn.tabIndex = -1;
      tabBtn.dataset.topicId = topic.id;

      const tabTopRow = document.createElement('span');
      tabTopRow.className = 'tab-top-row';

      const tabStep = document.createElement('span');
      tabStep.className = 'tab-step';
      tabStep.textContent = `Task ${stepLabel}`;

      const tabCount = document.createElement('span');
      tabCount.className = 'tab-count';
      tabCount.textContent = `0/${topic.fields.length}`;

      tabTopRow.append(tabStep, tabCount);

      const tabTitle = document.createElement('span');
      tabTitle.className = 'tab-title';
      tabTitle.textContent = cleanTitle;

      tabBtn.append(tabTopRow, tabTitle);

      tabBtn.addEventListener('click', () => selectTab(topicIndex, false));
      tabBtn.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          selectTab((topicIndex + 1) % totalTopics, true);
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          selectTab((topicIndex - 1 + totalTopics) % totalTopics, true);
        } else if (event.key === 'Home') {
          event.preventDefault();
          selectTab(0, true);
        } else if (event.key === 'End') {
          event.preventDefault();
          selectTab(totalTopics - 1, true);
        }
      });

      topicTabsEl.appendChild(tabBtn);

      // Tab Panel
      const panel = document.createElement('section');
      panel.id = panelId;
      panel.className = 'topic-panel';
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tabId);
      panel.hidden = true;

      const header = document.createElement('div');
      header.className = 'topic-header';

      const headerText = document.createElement('div');
      const eyebrow = document.createElement('span');
      eyebrow.className = 'topic-eyebrow';
      eyebrow.textContent = `Task ${topicIndex + 1} of ${totalTopics}`;

      const heading = document.createElement('h2');
      heading.className = 'topic-title';
      heading.textContent = cleanTitle;

      headerText.append(eyebrow, heading);

      if (topic.description) {
        const desc = document.createElement('p');
        desc.className = 'topic-description';
        desc.textContent = topic.description;
        headerText.appendChild(desc);
      }

      const badge = document.createElement('span');
      badge.className = 'topic-badge';
      badge.dataset.topicBadge = topic.id;
      badge.textContent = `0 of ${topic.fields.length} answered`;

      header.append(headerText, badge);
      panel.appendChild(header);

      const fieldsGrid = document.createElement('div');
      fieldsGrid.className = 'fields-grid';

      topic.fields.forEach((field, fieldIndex) => {
        const group = document.createElement('div');
        group.className = 'field-group';

        const label = document.createElement('label');
        label.className = 'field-label';
        label.htmlFor = field.id;

        const fieldNum = document.createElement('span');
        fieldNum.className = 'field-number';
        fieldNum.textContent = String(fieldIndex + 1).padStart(2, '0');

        const labelText = document.createElement('span');
        labelText.textContent = field.label;

        label.append(fieldNum, labelText);
        group.appendChild(label);

        const savedValue = responses[field.id] || '';
        const hintId = field.hint ? `${field.id}-hint` : '';

        let control;
        if (field.type === 'select') {
          control = document.createElement('select');
          control.className = 'field-select';

          const emptyOption = document.createElement('option');
          emptyOption.value = '';
          emptyOption.textContent = field.placeholder || 'Select an option…';
          control.appendChild(emptyOption);

          field.options.forEach((optionText) => {
            const option = document.createElement('option');
            option.value = optionText;
            option.textContent = optionText;
            control.appendChild(option);
          });
          control.value = savedValue;
        } else if (field.type === 'text') {
          control = document.createElement('input');
          control.type = 'text';
          control.className = 'field-input';
          control.placeholder = field.placeholder;
          control.value = savedValue;
        } else {
          control = document.createElement('textarea');
          control.className = 'field-textarea';
          control.rows = 3;
          control.placeholder = field.placeholder;
          control.value = savedValue;
        }

        control.id = field.id;
        control.name = field.id;
        if (hintId) {
          control.setAttribute('aria-describedby', hintId);
        }

        const eventName = field.type === 'select' ? 'change' : 'input';
        control.addEventListener(eventName, () => {
          responses[field.id] = control.value;
          scheduleSave();
          updateProgress();
        });

        group.appendChild(control);

        if (field.hint) {
          const hint = document.createElement('p');
          hint.id = hintId;
          hint.className = 'field-hint';
          hint.textContent = field.hint;
          group.appendChild(hint);
        }

        fieldsGrid.appendChild(group);
      });

      panel.appendChild(fieldsGrid);

      // Step Navigation Footer
      const panelFooter = document.createElement('div');
      panelFooter.className = 'panel-footer';

      const stepMeta = document.createElement('span');
      stepMeta.className = 'panel-step-meta';
      stepMeta.textContent = `Task ${topicIndex + 1} of ${totalTopics}`;

      const navActions = document.createElement('div');
      navActions.className = 'panel-nav-actions';

      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'btn btn-secondary';
      prevBtn.textContent = '← Previous Task';
      prevBtn.disabled = topicIndex === 0;
      prevBtn.addEventListener('click', () => {
        selectTab(topicIndex - 1, false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      if (topicIndex < totalTopics - 1) {
        nextBtn.className = 'btn btn-primary';
        nextBtn.textContent = 'Next Task →';
        nextBtn.addEventListener('click', () => {
          selectTab(topicIndex + 1, false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      } else {
        nextBtn.className = 'btn btn-primary';
        nextBtn.textContent = 'Export Completed Workbook';
        nextBtn.addEventListener('click', handleExport);
      }

      navActions.append(prevBtn, nextBtn);
      panelFooter.append(stepMeta, navActions);
      panel.appendChild(panelFooter);

      topicsContainerEl.appendChild(panel);
    });
  }

  function scheduleSave() {
    setSaveIndicator(true);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      persistResponses();
      setSaveIndicator(false);
    }, 300);
  }

  function updateProgress() {
    if (!parsedWorkbook) return;

    let totalFields = 0;
    let filledFields = 0;

    parsedWorkbook.topics.forEach((topic) => {
      const topicTotal = topic.fields.length;
      const topicFilled = topic.fields.filter((f) => (responses[f.id] || '').trim().length > 0).length;

      totalFields += topicTotal;
      filledFields += topicFilled;

      const isComplete = topicTotal > 0 && topicFilled === topicTotal;

      const tab = topicTabsEl.querySelector(`[data-topic-id="${topic.id}"]`);
      if (tab) {
        tab.classList.toggle('complete', isComplete);
        const countEl = tab.querySelector('.tab-count');
        if (countEl) countEl.textContent = `${topicFilled}/${topicTotal}`;
      }

      const badge = topicsContainerEl.querySelector(`[data-topic-badge="${topic.id}"]`);
      if (badge) {
        badge.classList.toggle('complete', isComplete);
        badge.textContent = `${topicFilled} of ${topicTotal} answered`;
      }
    });

    const pct = totalFields > 0 ? Math.round((filledFields / totalFields) * 100) : 0;
    progressTextEl.textContent = `${filledFields} of ${totalFields} completed (${pct}%)`;
    progressFillEl.style.width = `${pct}%`;
    progressTrackEl.setAttribute('aria-valuenow', String(pct));
  }

  function buildExportMarkdown() {
    const lines = [
      `# ${parsedWorkbook.title}`,
      parsedWorkbook.description ? `> ${parsedWorkbook.description}` : '',
      ''
    ];

    parsedWorkbook.topics.forEach((topic) => {
      lines.push(`## ${topic.title}`);
      if (topic.description) {
        lines.push(topic.description);
      }
      lines.push('');

      topic.fields.forEach((field) => {
        const answer = (responses[field.id] || '').trim() || '_Not answered yet_';
        lines.push(`### ${field.label}`);
        lines.push(answer);
        lines.push('');
      });
    });

    return lines.join('\n').trim() + '\n';
  }

  async function handleExport() {
    if (!parsedWorkbook) return;
    const markdown = buildExportMarkdown();

    try {
      await navigator.clipboard.writeText(markdown);
      showToast('Copied Markdown to clipboard & started download.');
    } catch {
      showToast('Downloaded Markdown file.');
    }

    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'business-idea-workbook.md';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function handleClear() {
    if (!parsedWorkbook) return;
    if (!window.confirm('Clear all your written answers? Your template structure will stay intact.')) {
      return;
    }
    responses = {};
    persistResponses();
    renderWorkbook();
    selectTab(activeTabIndex, false);
    updateProgress();
    showToast('All responses cleared.');
  }

  function bindEvents() {
    templateBtnEl.addEventListener('click', () => {
      templateSourceInputEl.value = activeTemplateRaw;
      templateDialogEl.showModal();
    });

    templateFileInputEl.addEventListener('change', async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const text = await file.text();
      templateSourceInputEl.value = text;
      showToast(`Loaded ${file.name} into editor. Click "Apply & Rebuild Exercises".`);
      templateFileInputEl.value = '';
    });

    resetTemplateBtnEl.addEventListener('click', async () => {
      try {
        const defaultText = await fetchDefaultTemplate();
        localStorage.removeItem(STORAGE_CUSTOM_TEMPLATE_KEY);
        templateSourceInputEl.value = defaultText;
        activeTabIndex = 0;
        applyTemplate(defaultText, 'templates/business-ideas.md');
        templateDialogEl.close();
        showToast('Reset to default templates/business-ideas.md.');
      } catch (err) {
        showToast(err.message);
      }
    });

    applyTemplateBtnEl.addEventListener('click', () => {
      const customText = templateSourceInputEl.value;
      if (!customText.trim()) {
        showToast('Template source cannot be empty.');
        return;
      }
      activeTabIndex = 0;
      if (applyTemplate(customText, 'Custom template')) {
        localStorage.setItem(STORAGE_CUSTOM_TEMPLATE_KEY, customText);
        templateDialogEl.close();
        showToast('Exercises rebuilt from template.');
      }
    });

    exportBtnEl.addEventListener('click', handleExport);
    printBtnEl.addEventListener('click', () => window.print());
    clearBtnEl.addEventListener('click', handleClear);
  }

  async function init() {
    bindEvents();

    const savedCustom = localStorage.getItem(STORAGE_CUSTOM_TEMPLATE_KEY);
    if (savedCustom) {
      if (applyTemplate(savedCustom, 'Custom template')) {
        return;
      }
    }

    try {
      const defaultMarkdown = await fetchDefaultTemplate();
      applyTemplate(defaultMarkdown, 'templates/business-ideas.md');
    } catch (err) {
      loadErrorTextEl.textContent = `${err.message} Make sure you are serving the site over HTTP/HTTPS (such as GitHub Pages).`;
      loadErrorEl.hidden = false;
    }
  }

  init();
})();
