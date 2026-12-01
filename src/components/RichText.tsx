import React from 'react';

interface RichTextProps {
  text: string;
  className?: string;
}

function renderInline(line: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[0.9em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function RichText({ text, className = '' }: RichTextProps) {
  const lines = text.split('\n');
  const blocks: Array<{ type: 'p'; lines: string[] } | { type: 'ul'; items: string[] }> = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const itemText = trimmed.slice(2).trim();
      const last = blocks[blocks.length - 1];
      if (last && last.type === 'ul') {
        last.items.push(itemText);
      } else {
        blocks.push({ type: 'ul', items: [itemText] });
      }
    } else {
      const last = blocks[blocks.length - 1];
      if (last && last.type === 'p') {
        last.lines.push(trimmed);
      } else {
        blocks.push({ type: 'p', lines: [trimmed] });
      }
    }
  }

  return (
    <div className={`space-y-2.5 text-[15px] leading-relaxed text-slate-700 ${className}`}>
      {blocks.map((block, index) => {
        if (block.type === 'ul') {
          return (
            <ul key={index} className="space-y-1.5 pl-4 list-disc marker:text-sky-600">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        return <p key={index}>{renderInline(block.lines.join(' '))}</p>;
      })}
    </div>
  );
}
