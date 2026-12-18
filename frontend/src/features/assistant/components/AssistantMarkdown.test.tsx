import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { AssistantMarkdown } from './AssistantMarkdown';

afterEach(() => {
  cleanup();
});

describe('AssistantMarkdown', () => {
  it('renders bold text, lists and GFM tables', () => {
    render(
      <AssistantMarkdown
        content={'**Điểm chính**\n\n- Ý một\n- Ý hai\n\n| Chỉ số | Giá trị |\n|---|---|\n| Điểm | 80 |'}
      />,
    );

    const bold = screen.getByText('Điểm chính');
    expect(bold.tagName).toBe('STRONG');
    expect(screen.getByText('Ý một')).toBeTruthy();
    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getByText('80')).toBeTruthy();
  });

  it('blocks raw HTML, images and dangerous links', () => {
    const { container } = render(
      <AssistantMarkdown
        content={
          '<script>window.__xss = true</script>\n\n' +
          '![tracker](https://evil.example/pixel.png)\n\n' +
          '[bad](javascript:alert(1))\n\n' +
          '[ok](https://example.com/docs)'
        }
      />,
    );

    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();

    const links = Array.from(container.querySelectorAll('a'));
    expect(links.some((link) => link.getAttribute('href')?.includes('javascript'))).toBe(false);
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe('https://example.com/docs');
    expect(links[0].getAttribute('rel')).toContain('noopener');
  });
});
