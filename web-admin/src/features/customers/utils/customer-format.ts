/** Currency in CLP, e.g. 44741 -> "$44.741" */
export const formatClp = (value: number | null | undefined): string =>
  `$${Number(value || 0).toLocaleString('es-CL')}`;

/** "2026-12-11" or an ISO timestamp -> "11-12-2026" */
export const formatShortDate = (value: string | null | undefined): string => {
  if (!value) return '-';
  const [year, month, day] = value.slice(0, 10).split('-');
  return year && month && day ? `${day}-${month}-${year}` : '-';
};

interface SellerLike {
  userName?: string;
  person?: { firstName?: string; lastName?: string };
  user?: { userName?: string; person?: { firstName?: string; lastName?: string } };
}

/** The API nests the seller as `assignedSeller.user.person`; older shapes put it directly on the seller. */
export const getSellerName = (seller: SellerLike | null | undefined): string => {
  if (!seller) return '';
  const person = seller.user?.person ?? seller.person;
  const fullName = `${person?.firstName ?? ''} ${person?.lastName ?? ''}`.trim();
  return fullName || seller.user?.userName || seller.userName || '';
};
