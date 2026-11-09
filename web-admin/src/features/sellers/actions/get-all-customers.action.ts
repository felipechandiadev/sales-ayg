'use server';
import { logger } from '@/shared/utils/logger';
import { authorizationHeaders } from '@/lib/auth/server-auth';


export interface CustomerResult {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  assignedSeller?: {
    id: string;
    fullName: string;
  };
}

const BACKEND_API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

export async function getAllCustomersAction(): Promise<CustomerResult[]> {
  try {
    const response = await fetch(`${BACKEND_API_URL}/customers?limit=1000`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(await authorizationHeaders()),
      },
      next: { revalidate: 0 },
    });

    if (!response.ok) {
      console.error('API Response:', response.status);
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    logger.debug('Raw customers from API:', JSON.stringify(data, null, 2));
    const customers = Array.isArray(data) ? data : data.data || [];
    
    // Mapear correctamente: Backend devuelve person.firstName, person.lastName, person.businessName
    return customers.map((customer: any) => {
      const person = customer.person || {};
      const businessName = person.businessName;
      const fullName =
        businessName || `${person.firstName || ''} ${person.lastName || ''}`.trim();
      
      // El assignedSeller es un Seller que tiene relación con User y Person
      let assignedSellerName = '';
      if (customer.assignedSeller) {
        logger.debug('assignedSeller raw:', JSON.stringify(customer.assignedSeller, null, 2));
        // Seller tiene: user { person { firstName, lastName, businessName } }
        const sellerUser = customer.assignedSeller.user;
        const sellerPerson = sellerUser?.person;
        if (sellerPerson) {
          assignedSellerName =
            sellerPerson.businessName ||
            `${sellerPerson.firstName || ''} ${sellerPerson.lastName || ''}`.trim();
        } else {
          // Fallback a fullName si existe directamente
          assignedSellerName = customer.assignedSeller.fullName || customer.assignedSeller.name || '';
        }
      }
      
      logger.debug('Mapped customer:', {
        id: customer.id,
        name: fullName,
        assignedSeller: {
          id: customer.assignedSeller?.id,
          fullName: assignedSellerName,
          hasSellerUser: !!customer.assignedSeller?.user,
        },
      });
      
      return {
        id: customer.id,
        name: fullName || 'Sin nombre',
        email: person.email,
        phone: person.phone,
        assignedSeller:
          customer.assignedSeller && assignedSellerName
            ? {
                id: customer.assignedSeller.id,
                fullName: assignedSellerName,
              }
            : undefined,
      };
    });
  } catch (error) {
    console.error('Error fetching customers:', error);
    throw error;
  }
}
