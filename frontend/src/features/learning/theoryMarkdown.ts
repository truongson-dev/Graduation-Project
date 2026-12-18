export type TheoryBlockKind =
  | 'paragraph'
  | 'heading2'
  | 'heading3'
  | 'bullet_list'
  | 'numbered_list'
  | 'quote'
  | 'code';

export type TheoryBlock =
  | { id: string; type: 'paragraph'; text: string }
  | { id: string; type: 'heading'; level: 2 | 3; text: string }
  | { id: string; type: 'quote'; text: string }
  | { id: string; type: 'code'; text: string }
  | { id: string; type: 'bullet_list'; items: string[] }
  | { id: string; type: 'numbered_list'; items: string[] };

let blockCounter = 0;

function createBlockId(): string {
  blockCounter += 1;
  return `theory-block-${blockCounter}`;
}

export const THEORY_BLOCK_KIND_LABELS: Record<TheoryBlockKind, string> = {
  paragraph: 'Đoạn văn',
  heading2: 'Tiêu đề mục',
  heading3: 'Tiêu đề phụ',
  bullet_list: 'Danh sách gạch đầu dòng',
  numbered_list: 'Danh sách đánh số',
  quote: 'Trích dẫn',
  code: 'Khối mã',
};

export function getTheoryBlockKind(block: TheoryBlock): TheoryBlockKind {
  if (block.type === 'heading') {
    return block.level === 2 ? 'heading2' : 'heading3';
  }
  return block.type;
}

export function createTheoryBlock(kind: TheoryBlockKind = 'paragraph', id?: string): TheoryBlock {
  const blockId = id ?? createBlockId();

  switch (kind) {
    case 'heading2':
      return { id: blockId, type: 'heading', level: 2, text: '' };
    case 'heading3':
      return { id: blockId, type: 'heading', level: 3, text: '' };
    case 'bullet_list':
      return { id: blockId, type: 'bullet_list', items: [''] };
    case 'numbered_list':
      return { id: blockId, type: 'numbered_list', items: [''] };
    case 'quote':
      return { id: blockId, type: 'quote', text: '' };
    case 'code':
      return { id: blockId, type: 'code', text: '' };
    default:
      return { id: blockId, type: 'paragraph', text: '' };
  }
}

export function changeTheoryBlockKind(block: TheoryBlock, kind: TheoryBlockKind): TheoryBlock {
  const next = createTheoryBlock(kind, block.id);
  const text = 'text' in block ? block.text : '';
  const items = 'items' in block ? block.items : [];

  if (next.type === 'bullet_list' || next.type === 'numbered_list') {
    const nextItems =
      items.length > 0 ? items : text.trim() ? text.split('\n').map((line) => line.trim()) : [''];
    return { ...next, items: nextItems };
  }

  const nextText = text || items.join('\n');
  return { ...next, text: nextText };
}

function isBlockStart(line: string): boolean {
  const trimmed = line.trim();
  return (
    /^#{1,6}\s+/.test(trimmed) ||
    /^>\s?/.test(trimmed) ||
    /^[-*+]\s+/.test(trimmed) ||
    /^\d+[.)]\s+/.test(trimmed) ||
    /^```/.test(trimmed)
  );
}

/**
 * Parses the legacy Markdown stored in `content_json.markdown` into structured blocks.
 * Unknown Markdown syntax is preserved as plain paragraph text so no authored content is lost.
 */
export function parseTheoryMarkdown(markdown: string): TheoryBlock[] {
  const normalized = (markdown ?? '').replace(/\r\n?/g, '\n');
  if (!normalized.trim()) {
    return [];
  }

  const lines = normalized.split('\n');
  const blocks: TheoryBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const rawLine = lines[index];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    if (/^```/.test(trimmed)) {
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !/^```/.test(lines[index].trim())) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) {
        index += 1;
      }
      blocks.push({ id: createBlockId(), type: 'code', text: codeLines.join('\n') });
      continue;
    }

    const headingMatch = /^(#{1,6})\s+(.*)$/.exec(trimmed);
    if (headingMatch) {
      blocks.push({
        id: createBlockId(),
        type: 'heading',
        level: headingMatch[1].length <= 2 ? 2 : 3,
        text: headingMatch[2].trim(),
      });
      index += 1;
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index].trim())) {
        quoteLines.push(lines[index].trim().replace(/^>\s?/, ''));
        index += 1;
      }
      blocks.push({ id: createBlockId(), type: 'quote', text: quoteLines.join('\n') });
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (index < lines.length && /^[-*+]\s+/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^[-*+]\s+/, ''));
        index += 1;
      }
      blocks.push({ id: createBlockId(), type: 'bullet_list', items });
      continue;
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (index < lines.length && /^\d+[.)]\s+/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^\d+[.)]\s+/, ''));
        index += 1;
      }
      blocks.push({ id: createBlockId(), type: 'numbered_list', items });
      continue;
    }

    const paragraphLines = [trimmed];
    index += 1;
    while (index < lines.length) {
      const nextLine = lines[index];
      if (!nextLine.trim() || isBlockStart(nextLine)) {
        break;
      }
      paragraphLines.push(nextLine.trim());
      index += 1;
    }
    blocks.push({ id: createBlockId(), type: 'paragraph', text: paragraphLines.join('\n') });
  }

  return blocks;
}

export function serializeTheoryBlocks(blocks: TheoryBlock[]): string {
  const parts = blocks
    .map((block) => {
      switch (block.type) {
        case 'paragraph':
          return block.text.trim();
        case 'heading':
          return block.text.trim()
            ? `${block.level === 2 ? '##' : '###'} ${block.text.trim()}`
            : '';
        case 'bullet_list': {
          const items = block.items.map((item) => item.trim()).filter(Boolean);
          return items.map((item) => `- ${item}`).join('\n');
        }
        case 'numbered_list': {
          const items = block.items.map((item) => item.trim()).filter(Boolean);
          return items.map((item, itemIndex) => `${itemIndex + 1}. ${item}`).join('\n');
        }
        case 'quote': {
          const text = block.text.trim();
          return text
            ? text
                .split('\n')
                .map((line) => `> ${line.trim()}`)
                .join('\n')
            : '';
        }
        case 'code': {
          const text = block.text.replace(/\n+$/, '');
          return text ? `\`\`\`\n${text}\n\`\`\`` : '';
        }
        default:
          return '';
      }
    })
    .map((part) => part.trim())
    .filter(Boolean);

  return parts.join('\n\n');
}
