import type { SellerUser } from '../types/seller.types';

export function formatCommissionPercentage(value: number): string {
  return `${Number(value || 0).toFixed(2)}%`;
}

export function formatDateTime(value?: string): string {
  if (!value) {
    return '-';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '-';
  }

  return date.toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getSellerDisplayName(user?: SellerUser): string {
  const firstName = user?.person?.firstName?.trim() ?? '';
  const lastName = user?.person?.lastName?.trim() ?? '';
  const fullName = `${firstName} ${lastName}`.trim();

  if (fullName.length > 0) {
    return fullName;
  }

  return user?.userName ?? '-';
}

export function matchSellerBySearch(user: SellerUser | undefined, query: string): boolean {
  if (!query) {
    return true;
  }

  const normalized = query.trim().toLowerCase();
  const firstName = user?.person?.firstName?.toLowerCase() ?? '';
  const lastName = user?.person?.lastName?.toLowerCase() ?? '';
  const userName = user?.userName?.toLowerCase() ?? '';
  const mail = user?.mail?.toLowerCase() ?? '';
  const documentNumber = user?.person?.documentNumber?.toLowerCase() ?? '';

  return (
    firstName.includes(normalized)
    || lastName.includes(normalized)
    || userName.includes(normalized)
    || mail.includes(normalized)
    || documentNumber.includes(normalized)
  );
}
