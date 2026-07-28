import { describe, expect, it } from 'vitest';
import { adminAccountSchema, orgIdentitySchema, setupFormSchema } from './onboarding';

describe('orgIdentitySchema', () => {
  it('accepts required identity fields', () => {
    const result = orgIdentitySchema.safeParse({
      organisation_name: 'Acme Org',
      timezone: 'UTC',
    });

    expect(result.success).toBe(true);
  });

  it('rejects missing organisation name and timezone', () => {
    const result = orgIdentitySchema.safeParse({
      organisation_name: '',
      timezone: '',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.organisation_name).toContain('Required');
      expect(result.error.flatten().fieldErrors.timezone).toContain('Required');
    }
  });
});

describe('adminAccountSchema', () => {
  it('requires matching passwords', () => {
    const result = adminAccountSchema.safeParse({
      admin_name: 'Admin',
      admin_email: 'admin@example.com',
      admin_password: 'password123',
      admin_password_confirmation: 'password321',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.admin_password_confirmation).toContain("Passwords don't match");
    }
  });
});

describe('setupFormSchema', () => {
  it('validates the full onboarding setup payload', () => {
    const result = setupFormSchema.safeParse({
      organisation_name: 'Acme Org',
      timezone: 'UTC',
      admin_name: 'Admin',
      admin_email: 'admin@example.com',
      admin_password: 'password123',
      admin_password_confirmation: 'password123',
      starter_template: 'hospital',
    });

    expect(result.success).toBe(true);
  });
});
