import { describe, expect, it } from 'vitest';
import { escapeHtml } from '../ui/escapeHtml';

describe('escapeHtml', () => {
  it('escapes markup-sensitive characters', () => {
    expect(escapeHtml(`<img src="x" onerror="alert(1)">`)).toBe(
      '&lt;img src=&quot;x&quot; onerror=&quot;alert(1)&quot;&gt;',
    );
    expect(escapeHtml(`Tom & Jerry's`)).toBe('Tom &amp; Jerry&#39;s');
  });

  it('stringifies numbers and empty values', () => {
    expect(escapeHtml(42)).toBe('42');
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
  });
});
