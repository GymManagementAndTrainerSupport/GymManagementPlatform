import { describe, expect, it } from 'vitest';
import { mockCodeAvailability } from '../api/mock/mock-registration';
import {
  GYM_CODE,
  branchLimitError,
  normalizePhone,
  passwordOk,
  phoneOk,
  suggestGymCode,
  validateBranch,
  validateGym,
  validateOwner,
} from '../lib/validation';

describe('gym code suggestion (FR-GYM-02)', () => {
  it('uses initials, topped up with the next letters', () => {
    expect(suggestGymCode('Power Zone Gym')).toBe('PZG');
    expect(suggestGymCode('Alpha Fitness')).toBe('AFL');
    expect(suggestGymCode('Elite')).toBe('ELI');
    expect(suggestGymCode('  iron   house  fitness club ')).toBe('IHF');
    expect(suggestGymCode('Café Énergie')).toBe('CEA');
  });

  it('suggests nothing without enough Latin letters', () => {
    expect(suggestGymCode('')).toBe('');
    expect(suggestGymCode('Go')).toBe('');
    expect(suggestGymCode('ጂም ቤት')).toBe('');
    expect(suggestGymCode('24/7')).toBe('');
  });

  it('accepts exactly three uppercase letters', () => {
    expect(GYM_CODE.test('ABC')).toBe(true);
    for (const bad of ['AB', 'ABCD', 'abc', 'A1C', '']) expect(GYM_CODE.test(bad)).toBe(false);
  });
});

describe('step validation', () => {
  it('gym: name and code required, contact details optional but checked', () => {
    const ok = {
      name: 'Sample Gym',
      code: 'SGM',
      codeEdited: false,
      contactEmail: '',
      contactPhone: '',
    };
    expect(validateGym(ok)).toEqual({});
    expect(Object.keys(validateGym({ ...ok, name: 'S', code: 'SG' }))).toEqual([
      'gym.name',
      'gym.code',
    ]);
    expect(validateGym({ ...ok, contactEmail: 'nope', contactPhone: '12' })).toEqual({
      'gym.contactEmail': 'email',
      'gym.contactPhone': 'phone',
    });
  });

  it('owner: all fields required, passwords must match and meet the rule', () => {
    const ok = {
      fullName: 'Sample Owner',
      email: 'owner@sample.example',
      phone: '+251 911 000 000',
      password: 'secret123',
      confirmPassword: 'secret123',
    };
    expect(validateOwner(ok)).toEqual({});
    expect(validateOwner({ ...ok, confirmPassword: 'secret124' })).toEqual({
      'owner.confirmPassword': 'confirmPassword',
    });
    expect(passwordOk('short1')).toBe(false);
    expect(passwordOk('lettersonly')).toBe(false);
    expect(passwordOk('12345678')).toBe(false);
    expect(passwordOk('letters123')).toBe(true);
  });

  it('phone: +251 becomes 0, then 10 to 12 digits', () => {
    expect(normalizePhone('+251 996291651')).toBe('0996291651');
    expect(normalizePhone('+251-996-291-651')).toBe('0996291651');
    expect(normalizePhone(' 0911 000 000 ')).toBe('0911000000');
    for (const ok of [
      '0911000000',
      '0911 000 000',
      '+251 996291651',
      '251911000000',
      '+1 202 555 0143',
    ])
      expect(phoneOk(ok), ok).toBe(true);
    for (const bad of [
      '091100000',
      '2519110000001',
      '+251 99629165',
      '0911abc000',
      '0911+000000',
      '',
    ])
      expect(phoneOk(bad), bad).toBe(false);
  });

  it('branch: name and city required; area and phone optional', () => {
    const ok = {
      key: 'b',
      name: 'Main',
      city: 'Addis Ababa',
      area: '',
      phone: '',
    };
    expect(validateBranch(ok)).toEqual({});
    expect(Object.keys(validateBranch({ ...ok, name: '', city: '' }))).toEqual(['name', 'city']);
    expect(validateBranch({ ...ok, phone: 'x' })).toEqual({ phone: 'phone' });
  });
});

describe('package branch limit (FR-PKG-03)', () => {
  it('flags only counts above a real limit', () => {
    expect(branchLimitError(3, 3)).toBe(false);
    expect(branchLimitError(4, 3)).toBe(true);
    expect(branchLimitError(50, null)).toBe(false); // explicitly unlimited
    expect(branchLimitError(2, undefined)).toBe(false); // no package chosen yet: checked elsewhere
  });
});

describe('mock code availability (contract)', () => {
  it('answers available, taken or invalid', async () => {
    expect(await mockCodeAvailability('PZG')).toBe('available');
    expect(await mockCodeAvailability('GYM')).toBe('taken');
    expect(await mockCodeAvailability('gy')).toBe('invalid');
  });
});
