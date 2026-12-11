/**
 * Template Markdown Parser
 * Parses a structured Markdown template file into workbook topics and exercise fields.
 *
 * Supported syntax:
 *   # Workbook Title
 *   > Workbook description / intro
 *   ## Topic Title
 *   Optional topic guidance paragraph(s)
 *   - [textarea|text|select: opt1, opt2] Label | Placeholder | Hint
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

  function parseFieldLine(rawLine, topicIndex, fieldIndex) {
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

    return {
      id: `topic-${topicIndex + 1}-field-${fieldIndex + 1}-${slugify(label, 'item').slice(0, 24)}`,
      type,
      options,
      label,
      placeholder,
      hint
    };
  }

  function parseTemplateMarkdown(markdown) {
    const lines = String(markdown || '').replace(/\r\n?/g, '\n').split('\n');

    const result = {
      title: 'Exercise Workbook',
      description: '',
      topics: []
    };

    let currentTopic = null;
    const descriptionLines = [];
    const topicDescriptionLines = [];

    function flushTopicDescription() {
      if (currentTopic && topicDescriptionLines.length > 0) {
        currentTopic.description = topicDescriptionLines.join(' ').trim();
        topicDescriptionLines.length = 0;
      }
    }

    for (const rawLine of lines) {
      const line = rawLine.trim();

      if (!line) {
        continue;
      }

      if (line.startsWith('# ') && !currentTopic && result.topics.length === 0) {
        result.title = line.slice(2).trim();
        continue;
      }

      if (line.startsWith('> ') && !currentTopic) {
        descriptionLines.push(line.slice(2).trim());
        continue;
      }

      if (line.startsWith('## ')) {
        flushTopicDescription();
        const topicTitle = line.slice(3).trim();
        currentTopic = {
          id: `topic-${result.topics.length + 1}-${slugify(topicTitle, 'section').slice(0, 24)}`,
          title: topicTitle,
          description: '',
          fields: []
        };
        result.topics.push(currentTopic);
        continue;
      }

      if (currentTopic && line.startsWith('- [')) {
        flushTopicDescription();
        const field = parseFieldLine(line, result.topics.length - 1, currentTopic.fields.length);
        if (field) {
          currentTopic.fields.push(field);
        }
        continue;
      }

      if (currentTopic && currentTopic.fields.length === 0) {
        topicDescriptionLines.push(line);
      }
    }

    flushTopicDescription();
    result.description = descriptionLines.join(' ').trim();

    return result;
  }

  global.TemplateParser = {
    parseTemplateMarkdown
  };
})(window);
