import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword } from '../../worker/src/security/password';

describe('Password Security Utilities', () => {
  it('should hash a password and produce a versioned v1:salt:hash string', async () => {
    const password = 'Mija@123456';
    const hash = await hashPassword(password);
    
    expect(hash).toContain(':');
    const parts = hash.split(':');
    expect(parts).toHaveLength(3);
    expect(parts[0]).toBe('v1');
    expect(parts[1]).toHaveLength(32); // Hex representation of 16 bytes salt
    expect(parts[2]).toHaveLength(64); // Hex representation of 32 bytes SHA-256 hash
  });

  it('should verify correct password', async () => {
    const password = 'Mija@123456';
    const hash = await hashPassword(password);
    
    const isValid = await verifyPassword(password, hash);
    expect(isValid).toBe(true);
  });

  it('should reject incorrect password', async () => {
    const password = 'Mija@123456';
    const hash = await hashPassword(password);
    
    const isValid = await verifyPassword('WrongPassword', hash);
    expect(isValid).toBe(false);
  });

  it('should verify legacy non-versioned hashes (backward compatibility)', async () => {
    const password = 'Mija@123456';
    const realHash = await hashPassword(password);
    const legacyHash = realHash.replace('v1:', ''); // Strip version prefix to simulate legacy format
    
    const isValid = await verifyPassword(password, legacyHash);
    expect(isValid).toBe(true);
  });

  it('should reject malformed hashes', async () => {
    const password = 'Mija@123456';
    
    expect(await verifyPassword(password, '')).toBe(false);
    expect(await verifyPassword(password, 'too:short')).toBe(false);
    expect(await verifyPassword(password, 'invalid:salt:hash:format')).toBe(false);
    expect(await verifyPassword(password, 'v1:not-hex-salt-here-too-long-xxx:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef')).toBe(false);
  });
});
