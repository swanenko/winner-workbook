/**
 * Template Markdown Parser
 * Parses a structured Markdown template file into Sections -> Tasks -> Exercise Fields.
 *
 * Supported syntax:
 *   # Workbook Title
 *   > Workbook description / intro
 *   ## Section Title
 *   Optional section description
 *   ### Task Title
 *   Optional task guidance
 *   - [textarea|text|select: opt1, opt2] Label | Placeholder | Hint
 *
 * Backward-compatible fallback: if a template uses `##` directly with `- [...]` fields
 * and no `###` tasks, each `##` is treated as a task inside a default section.
 */
(function (global) {
  'use strict';

  function slugify(text, fallback) {
    const slug = String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return slug || fallback;
  }

  function stripLeadingNumber(title) {
    return String(title || '').replace(/^\d+\.\s*/, '').trim();
  }

  function deriveNoteLabel(question) {
    return String(question || '')
      .replace(/^(what|who|which|how|where|when|why)\s+(is|are|do|does|did|will|can|would)\s+(your|the|they|this|that)\s+/i, '')
      .replace(/[?.,!]+$/, '')
      .trim()
      .slice(0, 36);
  }

  function parseFieldLine(rawLine, sectionIndex, taskIndex, fieldIndex) {
    const match = rawLine.match(/^-\s*\[([^\]]+)\]\s*(.+)$/);
    if (!match) return null;

    const rawType = match[1].trim();
    const rest = match[2].trim();
    const parts = rest.split('|').map((part) => part.trim());

    let type = 'textarea';
    let options = [];

    if (rawType.toLowerCase().startsWith('select:')) {
      type = 'select';
      options = rawType
        .slice('select:'.length)
        .split(',')
        .map((opt) => opt.trim())
        .filter(Boolean);
    } else if (rawType.toLowerCase() === 'text') {
      type = 'text';
    }

    const label = parts[0] || `Exercise ${fieldIndex + 1}`;
    const placeholder = parts[1] || '';
    const hint = parts[2] || '';
    const shortLabel = parts[3] || deriveNoteLabel(label);

    return {
      id: `s${sectionIndex + 1}-t${taskIndex + 1}-f${fieldIndex + 1}-${slugify(label, 'item').slice(0, 20)}`,
      type,
      options,
      label,
      shortLabel,
      placeholder,
      hint
    };
  }

  function parseTemplateMarkdown(markdown) {
    const lines = String(markdown || '').replace(/\r\n?/g, '\n').split('\n');

    const result = {
      title: 'Exercise Workbook',
      description: '',
      sections: []
    };

    let currentSection = null;
    let currentTask = null;
    const workbookDescLines = [];
    const sectionDescLines = [];
    const taskDescLines = [];

    function flushSectionDesc() {
      if (currentSection && sectionDescLines.length > 0) {
        currentSection.description = sectionDescLines.join(' ').trim();
        sectionDescLines.length = 0;
      }
    }

    function flushTaskDesc() {
      if (currentTask && taskDescLines.length > 0) {
        currentTask.description = taskDescLines.join(' ').trim();
        taskDescLines.length = 0;
      }
    }

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      if (line.startsWith('# ') && !currentSection && result.sections.length === 0) {
        result.title = line.slice(2).trim();
        continue;
      }

      if (line.startsWith('> ') && !currentSection) {
        workbookDescLines.push(line.slice(2).trim());
        continue;
      }

      if (line.startsWith('## ')) {
        flushTaskDesc();
        flushSectionDesc();
        const rawTitle = line.slice(3).trim();
        const sectionTitle = stripLeadingNumber(rawTitle);
        currentSection = {
          id: `s${result.sections.length + 1}-${slugify(sectionTitle, 'section').slice(0, 24)}`,
          title: sectionTitle,
          rawTitle,
          description: '',
          tasks: []
        };
        currentTask = null;
        result.sections.push(currentSection);
        continue;
      }

      if (line.startsWith('### ')) {
        flushTaskDesc();
        flushSectionDesc();
        if (!currentSection) {
          currentSection = {
            id: 's1-general',
            title: 'Exercises',
            rawTitle: 'Exercises',
            description: '',
            tasks: []
          };
          result.sections.push(currentSection);
        }
        const rawTaskTitle = line.slice(4).trim();
        const taskTitle = stripLeadingNumber(rawTaskTitle);
        currentTask = {
          id: `t${currentSection.tasks.length + 1}-${slugify(taskTitle, 'task').slice(0, 24)}`,
          title: taskTitle,
          description: '',
          fields: []
        };
        currentSection.tasks.push(currentTask);
        continue;
      }

      if (currentSection && line.startsWith('- [')) {
        flushSectionDesc();
        flushTaskDesc();

        if (!currentTask) {
          // Fallback: fields directly under `##` without `###`
          currentTask = {
            id: `t1-${slugify(currentSection.title, 'task').slice(0, 24)}`,
            title: currentSection.title,
            description: currentSection.description,
            fields: []
          };
          currentSection.description = '';
          currentSection.tasks.push(currentTask);
        }

        const sectionIdx = result.sections.length - 1;
        const taskIdx = currentSection.tasks.length - 1;
        const field = parseFieldLine(line, sectionIdx, taskIdx, currentTask.fields.length);
        if (field) {
          currentTask.fields.push(field);
        }
        continue;
      }

      if (currentTask && currentTask.fields.length === 0) {
        taskDescLines.push(line);
      } else if (currentSection && currentSection.tasks.length === 0) {
        sectionDescLines.push(line);
      }
    }

    flushTaskDesc();
    flushSectionDesc();
    result.description = workbookDescLines.join(' ').trim();

    return result;
  }

  global.TemplateParser = {
    parseTemplateMarkdown
  };
})(window);
