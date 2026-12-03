import { describe, it, expect } from 'vitest';
import { profileInitials } from './UserProfileDropdown';

describe('profileInitials', () => {
  it('usa la inicial del nombre y del apellido', () => {
    expect(profileInitials({ firstName: 'ana', lastName: 'soto', userName: 'asoto' })).toBe('AS');
  });
  it('con solo el nombre usa una inicial', () => {
    expect(profileInitials({ firstName: 'Marta' })).toBe('M');
  });
  it('sin nombre usa las dos primeras letras del usuario', () => {
    expect(profileInitials({ userName: 'vendedor1' })).toBe('VE');
  });
  it('sin ningún dato muestra un signo de interrogación', () => {
    expect(profileInitials({})).toBe('?');
  });
});
