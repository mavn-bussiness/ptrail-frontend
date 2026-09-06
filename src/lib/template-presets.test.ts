import { describe, expect, it } from 'vitest';
import {
  getLooseMinuteTemplatePreset,
  getContractTemplatePreset,
  getPurchaseOrderPreset,
  getOfferLetterPreset,
  STARTER_TEMPLATE_PRESETS,
} from './template-presets';

describe('template presets', () => {
  it('exposes a reusable internal memo preset', () => {
    const preset = getLooseMinuteTemplatePreset();

    expect(preset.name).toBe('Loose Minute');
    expect(preset.description).toContain('memo');
    expect(preset.placeholder_fields).toContain('subject');
  });

  it('exposes contract, purchase order, and offer letter presets', () => {
    const contract = getContractTemplatePreset();
    expect(contract.name).toContain('Master Services Agreement');
    expect(contract.placeholder_fields).toContain('contract_value');
    expect(contract.required_attachments).toContain('tax_clearance_certificate');

    const po = getPurchaseOrderPreset();
    expect(po.name).toContain('Purchase Requisition');
    expect(po.html_layout).toContain('<table');

    const offer = getOfferLetterPreset();
    expect(offer.name).toContain('Employment Offer Letter');
    expect(offer.placeholder_fields).toContain('annual_salary');

    expect(STARTER_TEMPLATE_PRESETS.length).toBe(4);
  });
});
