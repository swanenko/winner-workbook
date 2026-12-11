/**
 * Winner Workbook — Template-Driven Exercise Builder
 * Fetches and parses a structured Markdown template file (default: templates/business-ideas.md),
 * renders interactive form exercises, auto-saves responses in localStorage, and exports Markdown.
 */
(function () {
  'use strict';

  const DEFAULT_TEMPLATE_PATH = './templates/business-ideas.md';
  const STORAGE_RESPONSES_KEY = 'winner_workbook_responses_v2';
  const STORAGE_CUSTOM_TEMPLATE_KEY = 'winner_workbook_custom_template_v2';

  let activeTemplateRaw = '';
  let parsedWorkbook = null;
  let responses = loadResponses();
  let saveTimer = null;
  let toastTimer = null;

  // DOM Elements
  const workbookTitleEl = document.getElementById('workbookTitle');
  const workbookSubtitleEl = document.getElementById('workbookSubtitle');
  const sourceBadgeEl = document.getElementById('sourceBadge');
  const topicNavEl = document.getElementById('topicNav');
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

    renderWorkbook();
    updateProgress();
    return true;
  }

  function renderWorkbook() {
    workbookTitleEl.textContent = parsedWorkbook.title;
    workbookSubtitleEl.textContent = parsedWorkbook.description || 'Complete each topic below.';
    document.title = `${parsedWorkbook.title} — Winner Workbook`;

    topicNavEl.innerHTML = '';
    topicsContainerEl.innerHTML = '';

    parsedWorkbook.topics.forEach((topic, topicIndex) => {
      // Topic jump link
      const pill = document.createElement('a');
      pill.href = `#${topic.id}`;
      pill.className = 'topic-pill';
      pill.dataset.topicId = topic.id;

      const pillTitle = document.createElement('span');
      pillTitle.className = 'topic-pill-title';
      pillTitle.textContent = topic.title;

      const pillCount = document.createElement('span');
      pillCount.className = 'topic-pill-count';
      pillCount.textContent = `0/${topic.fields.length}`;

      pill.append(pillTitle, pillCount);
      topicNavEl.appendChild(pill);

      // Topic card
      const section = document.createElement('section');
      section.id = topic.id;
      section.className = 'topic-card';
      section.setAttribute('aria-labelledby', `${topic.id}-heading`);

      const header = document.createElement('div');
      header.className = 'topic-header';

      const headerText = document.createElement('div');
      const eyebrow = document.createElement('span');
      eyebrow.className = 'topic-eyebrow';
      eyebrow.textContent = `Topic ${topicIndex + 1} of ${parsedWorkbook.topics.length}`;

      const heading = document.createElement('h2');
      heading.id = `${topic.id}-heading`;
      heading.className = 'topic-title';
      heading.textContent = topic.title;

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
      section.appendChild(header);

      const fieldsGrid = document.createElement('div');
      fieldsGrid.className = 'fields-grid';

      topic.fields.forEach((field) => {
        const group = document.createElement('div');
        group.className = 'field-group';

        const label = document.createElement('label');
        label.className = 'field-label';
        label.htmlFor = field.id;
        label.textContent = field.label;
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

      section.appendChild(fieldsGrid);
      topicsContainerEl.appendChild(section);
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

      const pill = topicNavEl.querySelector(`[data-topic-id="${topic.id}"]`);
      if (pill) {
        pill.classList.toggle('complete', isComplete);
        const countEl = pill.querySelector('.topic-pill-count');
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
