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

const getBackendUrl = () => {
  return process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';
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

    // Todo lo cobrado este mes con cualquier medio de pago. El backend lo calcula sin contar dos veces
    // la venta pagada y su cobro (antes se sumaban ventas, cobros y liquidaciones en una sola lista).
    const balanceRes = await fetch(`${backendUrl}/cash-settlements/my-balance`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!balanceRes.ok) {
      throw new Error('Failed to load cash balance');
    }

    const balanceData = await balanceRes.json();
    const recaudado = Number(balanceData?.data?.collectedThisMonth ?? 0);

    const sellerRes = await fetch(`${backendUrl}/sellers/me`, {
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
