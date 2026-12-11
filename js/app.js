/**
 * Winner Workbook — Template-Driven Multi-Page Exercise Builder
 * Fetches and parses a structured Markdown template file (default: templates/business-ideas.md)
 * into Sections and separate Task Pages with URL routing (?section=...&task=...),
 * auto-saves responses in localStorage, and exports Markdown.
 */
(function () {
  'use strict';

  const DEFAULT_TEMPLATE_PATH = './templates/business-ideas.md';
  const STORAGE_RESPONSES_KEY = 'winner_workbook_responses_v3';
  const STORAGE_CUSTOM_TEMPLATE_KEY = 'winner_workbook_custom_template_v3';
  const STORAGE_THEME_KEY = 'winner_workbook_theme_v1';

  const THEME_COLORS = {
    light: '#2563eb',
    dark: '#0b1120',
    editorial: '#c2410c',
    sage: '#15803d'
  };

  let activeTemplateRaw = '';
  let parsedWorkbook = null;
  let flatTasks = [];
  let responses = loadResponses();
  let saveTimer = null;
  let toastTimer = null;

  // DOM Elements
  const workbookTitleEl = document.getElementById('workbookTitle');
  const workbookSubtitleEl = document.getElementById('workbookSubtitle');
  const sourceBadgeEl = document.getElementById('sourceBadge');
  const brandHomeLinkEl = document.getElementById('brandHomeLink');
  const overviewLinkEl = document.getElementById('overviewLink');
  const settingsBtnEl = document.getElementById('settingsBtn');
  const settingsMenuEl = document.getElementById('settingsMenu');
  const themeOptionEls = document.querySelectorAll('.theme-option[data-theme-choice]');
  const breadcrumbNavEl = document.getElementById('breadcrumbNav');
  const pageViewEl = document.getElementById('pageView');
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

  function buildFlatTasks() {
    flatTasks = [];
    if (!parsedWorkbook) return;

    parsedWorkbook.sections.forEach((section, sectionIndex) => {
      section.tasks.forEach((task, taskIndex) => {
        flatTasks.push({
          sectionIndex,
          taskIndex,
          section,
          task,
          globalIndex: flatTasks.length
        });
      });
    });
  }

  function buildTaskUrl(sectionId, taskId) {
    const url = new URL(window.location.href);
    url.search = `?section=${encodeURIComponent(sectionId)}&task=${encodeURIComponent(taskId)}`;
    return url.toString();
  }

  function buildOverviewUrl() {
    const url = new URL(window.location.href);
    url.search = '';
    return url.toString();
  }

  function navigateToOverview(push = true) {
    if (push) {
      history.pushState({ view: 'overview' }, '', buildOverviewUrl());
    }
    renderCurrentRoute();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function navigateToTask(sectionId, taskId, push = true) {
    if (push) {
      history.pushState({ view: 'task', sectionId, taskId }, '', buildTaskUrl(sectionId, taskId));
    }
    renderCurrentRoute();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function findRouteEntry() {
    const params = new URLSearchParams(window.location.search);
    const sectionId = params.get('section');
    const taskId = params.get('task');

    if (!sectionId || !taskId) {
      return null;
    }

    return flatTasks.find(
      (entry) => entry.section.id === sectionId && entry.task.id === taskId
    ) || null;
  }

  function getTaskStats(task) {
    const total = task.fields.length;
    const filled = task.fields.filter((f) => (responses[f.id] || '').trim().length > 0).length;
    return { total, filled, complete: total > 0 && filled === total };
  }

  function getSectionStats(section) {
    let total = 0;
    let filled = 0;
    section.tasks.forEach((task) => {
      const stats = getTaskStats(task);
      total += stats.total;
      filled += stats.filled;
    });
    return { total, filled, complete: total > 0 && filled === total };
  }

  function updateGlobalProgress() {
    if (!parsedWorkbook) return;

    let totalFields = 0;
    let filledFields = 0;

    flatTasks.forEach(({ task }) => {
      const stats = getTaskStats(task);
      totalFields += stats.total;
      filledFields += stats.filled;
    });

    const pct = totalFields > 0 ? Math.round((filledFields / totalFields) * 100) : 0;
    progressTextEl.textContent = `${filledFields} of ${totalFields} completed (${pct}%)`;
    progressFillEl.style.width = `${pct}%`;
    progressTrackEl.setAttribute('aria-valuenow', String(pct));
  }

  function renderOverviewPage() {
    overviewLinkEl.hidden = true;
    breadcrumbNavEl.hidden = true;
    document.title = `${parsedWorkbook.title} — All Sections`;

    pageViewEl.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'sections-overview';

    parsedWorkbook.sections.forEach((section, sectionIndex) => {
      const sectionStats = getSectionStats(section);

      const sectionEl = document.createElement('section');
      sectionEl.className = 'section-block';
      sectionEl.setAttribute('aria-labelledby', `overview-${section.id}`);

      const header = document.createElement('div');
      header.className = 'section-header';

      const headerCopy = document.createElement('div');
      const eyebrow = document.createElement('span');
      eyebrow.className = 'section-eyebrow';
      eyebrow.textContent = `Section ${String(sectionIndex + 1).padStart(2, '0')}`;

      const title = document.createElement('h2');
      title.id = `overview-${section.id}`;
      title.className = 'section-title';
      title.textContent = section.title;

      headerCopy.append(eyebrow, title);

      if (section.description) {
        const desc = document.createElement('p');
        desc.className = 'section-description';
        desc.textContent = section.description;
        headerCopy.appendChild(desc);
      }

      const headerRight = document.createElement('div');
      headerRight.className = 'section-header-actions';

      const badge = document.createElement('span');
      badge.className = `section-badge${sectionStats.complete ? ' complete' : ''}`;
      badge.textContent = sectionStats.complete
        ? `Completed (${sectionStats.filled}/${sectionStats.total})`
        : `${sectionStats.filled} of ${sectionStats.total} answered`;

      headerRight.appendChild(badge);

      const grid = buildTaskCardsGrid(section, sectionIndex);

      if (sectionStats.filled > 0) {
        const infographic = buildSectionInfographic(section, sectionIndex);
        grid.hidden = true;

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'btn btn-ghost btn-sm';
        toggleBtn.textContent = 'Edit Tasks';
        toggleBtn.addEventListener('click', () => {
          const showingSummary = !infographic.hidden;
          infographic.hidden = showingSummary;
          grid.hidden = !showingSummary;
          toggleBtn.textContent = showingSummary ? 'View Notes' : 'Edit Tasks';
        });

        headerRight.appendChild(toggleBtn);
        header.append(headerCopy, headerRight);
        sectionEl.append(header, infographic, grid);
      } else {
        header.append(headerCopy, headerRight);
        sectionEl.append(header, grid);
      }

      container.appendChild(sectionEl);
    });

    pageViewEl.appendChild(container);
  }

  function buildTaskCardsGrid(section, sectionIndex) {
    const grid = document.createElement('div');
    grid.className = 'task-list-grid';

    section.tasks.forEach((task, taskIndex) => {
      const stats = getTaskStats(task);

      const card = document.createElement('a');
      card.className = `task-link-card${stats.complete ? ' complete' : ''}`;
      card.href = buildTaskUrl(section.id, task.id);
      card.addEventListener('click', (event) => {
        event.preventDefault();
        navigateToTask(section.id, task.id, true);
      });

      const top = document.createElement('div');

      const cardTop = document.createElement('div');
      cardTop.className = 'task-card-top';

      const step = document.createElement('span');
      step.className = 'task-card-step';
      step.textContent = `Task ${sectionIndex + 1}.${taskIndex + 1}`;

      const count = document.createElement('span');
      count.className = 'task-card-count';
      count.textContent = `${stats.filled}/${stats.total}`;

      cardTop.append(step, count);

      const cardTitle = document.createElement('h3');
      cardTitle.className = 'task-card-title';
      cardTitle.textContent = task.title;

      top.append(cardTop, cardTitle);

      if (task.description) {
        const cardDesc = document.createElement('p');
        cardDesc.className = 'task-card-desc';
        cardDesc.textContent = task.description;
        top.appendChild(cardDesc);
      }

      const cta = document.createElement('span');
      cta.className = 'task-card-cta';
      cta.textContent = stats.filled > 0 ? 'Continue Task →' : 'Open Task →';

      card.append(top, cta);
      grid.appendChild(card);
    });

    return grid;
  }

  function buildSectionInfographic(section, sectionIndex) {
    const board = document.createElement('div');
    board.className = 'infographic-board';

    section.tasks.forEach((task, taskIndex) => {
      const group = document.createElement('article');
      group.className = 'infographic-group';

      const groupHeader = document.createElement('div');
      groupHeader.className = 'infographic-group-header';

      const groupTitleWrap = document.createElement('div');
      const groupNum = document.createElement('span');
      groupNum.className = 'infographic-step';
      groupNum.textContent = `0${taskIndex + 1}`;

      const groupTitle = document.createElement('h3');
      groupTitle.className = 'infographic-group-title';
      groupTitle.textContent = task.title;

      groupTitleWrap.className = 'infographic-title-wrap';
      groupTitleWrap.append(groupNum, groupTitle);

      const stats = getTaskStats(task);
      const editLink = document.createElement('a');
      editLink.href = buildTaskUrl(section.id, task.id);
      editLink.className = 'infographic-edit-link';
      editLink.textContent = stats.filled > 0 ? 'Edit' : 'Open →';
      editLink.addEventListener('click', (event) => {
        event.preventDefault();
        navigateToTask(section.id, task.id, true);
      });

      groupHeader.append(groupTitleWrap, editLink);
      group.appendChild(groupHeader);

      if (stats.filled === 0) {
        const emptyState = document.createElement('p');
        emptyState.className = 'infographic-empty';
        emptyState.textContent = task.description || 'Not filled out yet.';
        group.appendChild(emptyState);
      } else {
        const items = document.createElement('dl');
        items.className = 'infographic-items';

        task.fields.forEach((field) => {
          const answer = (responses[field.id] || '').trim();
          if (!answer) return;

          const item = document.createElement('div');
          item.className = 'infographic-item';

          const dt = document.createElement('dt');
          dt.className = 'infographic-label';
          dt.textContent = field.shortLabel || field.label;

          const dd = document.createElement('dd');
          if (field.type === 'select') {
            dd.className = 'infographic-pill';
            dd.textContent = answer;
          } else if (field.type === 'text') {
            dd.className = 'infographic-callout';
            dd.textContent = answer;
          } else {
            dd.className = 'infographic-note';
            dd.textContent = answer;
          }

          item.append(dt, dd);
          items.appendChild(item);
        });

        group.appendChild(items);
      }
      board.appendChild(group);
    });

    return board;
  }

  function renderTaskPage(entry) {
    const { section, task, sectionIndex, taskIndex, globalIndex } = entry;
    const stats = getTaskStats(task);

    overviewLinkEl.hidden = false;
    breadcrumbNavEl.hidden = false;
    document.title = `${task.title} — ${parsedWorkbook.title}`;

    // Breadcrumb
    breadcrumbNavEl.innerHTML = '';
    const homeLink = document.createElement('a');
    homeLink.href = buildOverviewUrl();
    homeLink.className = 'breadcrumb-link';
    homeLink.textContent = 'All Sections';
    homeLink.addEventListener('click', (event) => {
      event.preventDefault();
      navigateToOverview(true);
    });

    const sep1 = document.createElement('span');
    sep1.className = 'breadcrumb-sep';
    sep1.textContent = '/';

    const sectionLabel = document.createElement('span');
    sectionLabel.textContent = `Section ${sectionIndex + 1}: ${section.title}`;

    const sep2 = document.createElement('span');
    sep2.className = 'breadcrumb-sep';
    sep2.textContent = '/';

    const currentLabel = document.createElement('span');
    currentLabel.className = 'breadcrumb-current';
    currentLabel.textContent = task.title;

    breadcrumbNavEl.append(homeLink, sep1, sectionLabel, sep2, currentLabel);

    // Task Page Card
    pageViewEl.innerHTML = '';

    const form = document.createElement('form');
    form.className = 'task-page-card';
    form.setAttribute('aria-labelledby', 'activeTaskHeading');
    form.noValidate = true;

    const header = document.createElement('div');
    header.className = 'topic-header';

    const headerCopy = document.createElement('div');
    const eyebrow = document.createElement('span');
    eyebrow.className = 'topic-eyebrow';
    eyebrow.textContent = `Section ${sectionIndex + 1} · Task ${taskIndex + 1} of ${section.tasks.length}`;

    const heading = document.createElement('h2');
    heading.id = 'activeTaskHeading';
    heading.className = 'topic-title';
    heading.textContent = task.title;

    headerCopy.append(eyebrow, heading);

    if (task.description) {
      const desc = document.createElement('p');
      desc.className = 'topic-description';
      desc.textContent = task.description;
      headerCopy.appendChild(desc);
    }

    const badge = document.createElement('span');
    badge.className = `topic-badge${stats.complete ? ' complete' : ''}`;
    badge.textContent = `${stats.filled} of ${stats.total} answered`;

    header.append(headerCopy, badge);
    form.appendChild(header);

    const fieldsGrid = document.createElement('div');
    fieldsGrid.className = 'fields-grid';

    task.fields.forEach((field, fieldIndex) => {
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
        const updated = getTaskStats(task);
        badge.className = `topic-badge${updated.complete ? ' complete' : ''}`;
        badge.textContent = `${updated.filled} of ${updated.total} answered`;
        updateGlobalProgress();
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

    form.appendChild(fieldsGrid);

    // Page Navigation Footer
    const footer = document.createElement('div');
    footer.className = 'panel-footer';

    const stepMeta = document.createElement('span');
    stepMeta.className = 'panel-step-meta';
    stepMeta.textContent = `Page ${globalIndex + 1} of ${flatTasks.length}`;

    const navActions = document.createElement('div');
    navActions.className = 'panel-nav-actions';

    const prevEntry = globalIndex > 0 ? flatTasks[globalIndex - 1] : null;
    const nextEntry = globalIndex < flatTasks.length - 1 ? flatTasks[globalIndex + 1] : null;

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'btn btn-secondary';
    prevBtn.textContent = prevEntry ? `← ${prevEntry.task.title}` : '← All Sections';
    prevBtn.addEventListener('click', () => {
      if (prevEntry) {
        navigateToTask(prevEntry.section.id, prevEntry.task.id, true);
      } else {
        navigateToOverview(true);
      }
    });

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'btn btn-primary';
    if (nextEntry) {
      nextBtn.textContent = `Next: ${nextEntry.task.title} →`;
      nextBtn.addEventListener('click', () => {
        navigateToTask(nextEntry.section.id, nextEntry.task.id, true);
      });
    } else {
      nextBtn.textContent = 'Export Completed Workbook';
      nextBtn.addEventListener('click', handleExport);
    }

    navActions.append(prevBtn, nextBtn);
    footer.append(stepMeta, navActions);
    form.appendChild(footer);

    pageViewEl.appendChild(form);
  }

  function renderCurrentRoute() {
    if (!parsedWorkbook) return;

    const entry = findRouteEntry();
    if (entry) {
      renderTaskPage(entry);
    } else {
      renderOverviewPage();
    }
    updateGlobalProgress();
  }

  function applyTemplate(markdownText, sourceLabel) {
    const parsed = window.TemplateParser.parseTemplateMarkdown(markdownText);
    if (!parsed.sections.length) {
      loadErrorTextEl.textContent = 'No sections (## Heading) were found in the template source.';
      loadErrorEl.hidden = false;
      return false;
    }

    loadErrorEl.hidden = true;
    activeTemplateRaw = markdownText;
    parsedWorkbook = parsed;
    buildFlatTasks();

    workbookTitleEl.textContent = parsedWorkbook.title;
    workbookSubtitleEl.textContent = parsedWorkbook.description || 'Explore each section and complete the task pages.';
    sourceBadgeEl.textContent = `Source: ${sourceLabel}`;

    renderCurrentRoute();
    return true;
  }

  function scheduleSave() {
    setSaveIndicator(true);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      persistResponses();
      setSaveIndicator(false);
    }, 300);
  }

  function buildExportMarkdown() {
    const lines = [
      `# ${parsedWorkbook.title}`,
      parsedWorkbook.description ? `> ${parsedWorkbook.description}` : '',
      ''
    ];

    parsedWorkbook.sections.forEach((section) => {
      lines.push(`## ${section.title}`);
      if (section.description) {
        lines.push(section.description);
      }
      lines.push('');

      section.tasks.forEach((task) => {
        lines.push(`### ${task.title}`);
        if (task.description) {
          lines.push(task.description);
        }
        lines.push('');

        task.fields.forEach((field) => {
          const answer = (responses[field.id] || '').trim() || '_Not answered yet_';
          lines.push(`**${field.label}**`);
          lines.push(answer);
          lines.push('');
        });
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
    if (!window.confirm('Clear all your written answers across all sections?')) {
      return;
    }
    responses = {};
    persistResponses();
    renderCurrentRoute();
    showToast('All responses cleared.');
  }

  function applyTheme(themeName) {
    const validTheme = THEME_COLORS[themeName] ? themeName : 'light';
    document.documentElement.dataset.theme = validTheme;
    themeOptionEls.forEach((btn) => {
      btn.setAttribute('aria-checked', String(btn.dataset.themeChoice === validTheme));
    });
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', THEME_COLORS[validTheme]);
    }
    localStorage.setItem(STORAGE_THEME_KEY, validTheme);
  }

  function setSettingsOpen(isOpen) {
    settingsMenuEl.hidden = !isOpen;
    settingsBtnEl.setAttribute('aria-expanded', String(isOpen));
  }

  function bindEvents() {
    settingsBtnEl.addEventListener('click', (event) => {
      event.stopPropagation();
      setSettingsOpen(settingsMenuEl.hidden);
    });

    document.addEventListener('click', (event) => {
      if (!settingsMenuEl.hidden && !settingsMenuEl.contains(event.target) && event.target !== settingsBtnEl) {
        setSettingsOpen(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !settingsMenuEl.hidden) {
        setSettingsOpen(false);
        settingsBtnEl.focus();
      }
    });

    themeOptionEls.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyTheme(btn.dataset.themeChoice);
      });
    });

    brandHomeLinkEl.addEventListener('click', (event) => {
      event.preventDefault();
      navigateToOverview(true);
    });

    overviewLinkEl.addEventListener('click', (event) => {
      event.preventDefault();
      navigateToOverview(true);
    });

    window.addEventListener('popstate', () => {
      renderCurrentRoute();
    });

    templateBtnEl.addEventListener('click', () => {
      setSettingsOpen(false);
      templateSourceInputEl.value = activeTemplateRaw;
      templateDialogEl.showModal();
    });

    templateFileInputEl.addEventListener('change', async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const text = await file.text();
      templateSourceInputEl.value = text;
      showToast(`Loaded ${file.name} into editor. Click "Apply & Rebuild Workbook".`);
      templateFileInputEl.value = '';
    });

    resetTemplateBtnEl.addEventListener('click', async () => {
      try {
        const defaultText = await fetchDefaultTemplate();
        localStorage.removeItem(STORAGE_CUSTOM_TEMPLATE_KEY);
        templateSourceInputEl.value = defaultText;
        applyTemplate(defaultText, 'templates/business-ideas.md');
        navigateToOverview(true);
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
        navigateToOverview(true);
        templateDialogEl.close();
        showToast('Workbook rebuilt from template.');
      }
    });

    exportBtnEl.addEventListener('click', () => {
      setSettingsOpen(false);
      handleExport();
    });
    printBtnEl.addEventListener('click', () => {
      setSettingsOpen(false);
      window.print();
    });
    clearBtnEl.addEventListener('click', () => {
      setSettingsOpen(false);
      handleClear();
    });
  }

  async function init() {
    applyTheme(localStorage.getItem(STORAGE_THEME_KEY) || 'light');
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
