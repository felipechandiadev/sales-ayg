import { Session } from 'next-auth';

export interface HomePerformanceData {
  ventasMes: number;
  recaudadoMes: number;
  comisionTotal: number;
}

interface UserSummaryResponse {
  id: string;
  commissionPercentage: number;
}

interface SellerPerformanceResponse {
  date: string;
  total: number;
}

interface SalespersonCashItem {
  id: string;
  userId: string;
  amount: number;
  date: string;
  createdAt?: string;
  status: string;
}

const getBackendUrl = () => {
  return process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';
};

const formatIsCurrentMonth = (rawDate: string): boolean => {
  const date = new Date(rawDate);
  if (Number.isNaN(date.getTime())) {
    return false;
  }
  const now = new Date();
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
};

export const homeService = {
  async getHomePerformance(session: Session | null): Promise<HomePerformanceData> {
    if (!session?.user?.accessToken || !session?.user?.id) {
      throw new Error('No authenticated user');
    }

    const backendUrl = getBackendUrl();
    const token = session.user.accessToken;
    const sellerId = session.user.id;

    // Default start of current month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    const salesSummaryRes = await fetch(
      `${backendUrl}/transactions/sales-summary?from=${encodeURIComponent(startOfMonth)}&userId=${encodeURIComponent(sellerId)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (!salesSummaryRes.ok) {
      throw new Error('Failed to load sales summary');
    }

    const salesSummaryData = await salesSummaryRes.json();
    const salesTotal = Array.isArray(salesSummaryData.data)
      ? salesSummaryData.data.reduce((sum: number, item: SellerPerformanceResponse) => sum + (item?.total || 0), 0)
      : 0;

    const cashRes = await fetch(`${backendUrl}/transactions/salesperson-cash`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!cashRes.ok) {
      throw new Error('Failed to load cash transactions');
    }

    const cashData = await cashRes.json();
    const recaudado = Array.isArray(cashData.data)
      ? (cashData.data as SalespersonCashItem[])
          .filter((item) => item.userId === sellerId)
          .filter((item) => {
            const timestamp = item.createdAt || item.date;
            return formatIsCurrentMonth(timestamp);
          })
          .reduce((sum, item) => sum + (item.amount || 0), 0)
      : 0;

    const sellerRes = await fetch(`${backendUrl}/sellers/${encodeURIComponent(sellerId)}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!sellerRes.ok) {
      throw new Error('Failed to load seller data');
    }

    const sellerData = await sellerRes.json();
    const commission = typeof sellerData.commissionPercentage === 'number' ? sellerData.commissionPercentage : Number(sellerData.commissionPercentage || 0);

    const commissionTotal = Math.round((salesTotal * commission) / 100);

    return {
      ventasMes: salesTotal,
      recaudadoMes: recaudado,
      comisionTotal: commissionTotal,
    };
  },
};
