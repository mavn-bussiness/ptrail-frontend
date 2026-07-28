import { describe, expect, it } from 'vitest';
import { getLooseMinuteTemplatePreset } from './template-presets';

describe('template presets', () => {
  it('exposes a reusable internal memo preset', () => {
    const preset = getLooseMinuteTemplatePreset();

    expect(preset.name).toBe('Loose Minute');
    expect(preset.description).toContain('memo');
    expect(preset.placeholder_fields).toContain('subject');
  });
});
