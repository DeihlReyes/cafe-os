import { describe, it, expect } from 'vitest';
import { roleHomeRoute } from '@/lib/auth';

describe('roleHomeRoute', () => {
  it('returns /kitchen for Kitchen role', () => {
    expect(roleHomeRoute('Kitchen')).toBe('/kitchen');
  });

  it('returns /pos for Cashier role', () => {
    expect(roleHomeRoute('Cashier')).toBe('/pos');
  });

  it('returns /menu for Manager role', () => {
    expect(roleHomeRoute('Manager')).toBe('/menu');
  });

  it('returns /dashboard for Owner role', () => {
    expect(roleHomeRoute('Owner')).toBe('/dashboard');
  });
});
