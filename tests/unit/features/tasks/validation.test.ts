import { describe, expect, it } from 'vitest';
import { validateCreate, validateUpdate, TITLE_MAX, DESCRIPTION_MAX } from '@/features/tasks/validation';

describe('validateCreate', () => {
  it('rejects empty title', () => {
    const r = validateCreate({ title: '' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('error.titleEmpty');
  });

  it('rejects whitespace-only title', () => {
    const r = validateCreate({ title: '   \n\t ' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('error.titleEmpty');
  });

  it('accepts 200-char title (boundary)', () => {
    const title = 'a'.repeat(TITLE_MAX);
    const r = validateCreate({ title });
    expect(r.ok).toBe(true);
  });

  it('rejects 201-char title', () => {
    const title = 'a'.repeat(TITLE_MAX + 1);
    const r = validateCreate({ title });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('error.titleTooLong');
  });

  it('accepts 10,000-char description (boundary)', () => {
    const description = 'a'.repeat(DESCRIPTION_MAX);
    const r = validateCreate({ title: 'valid', description });
    expect(r.ok).toBe(true);
  });

  it('rejects 10,001-char description', () => {
    const description = 'a'.repeat(DESCRIPTION_MAX + 1);
    const r = validateCreate({ title: 'valid', description });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('error.descriptionTooLong');
  });

  it('trims title and defaults description', () => {
    const r = validateCreate({ title: '  hello  ' });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.title).toBe('hello');
      expect(r.data.description).toBe('');
    }
  });
});

describe('validateUpdate', () => {
  it('accepts partial updates', () => {
    const r = validateUpdate({ completed: true });
    expect(r.ok).toBe(true);
  });

  it('rejects empty title if provided', () => {
    const r = validateUpdate({ title: '  ' });
    expect(r.ok).toBe(false);
  });
});
