/**
 * Plan de Cuentas para el Sistema Contable
 * Basado en estructura estándar de contabilidad
 */

export const AccountCodes = {
    // ACTIVOS
    ACCOUNTS_RECEIVABLE: '1.1.01', // Cuentas por Cobrar
    SALESPERSON_CASH: '1.1.02', // Caja Vendedores
    BANK: '1.1.03', // Banco
    CHECKS_RECEIVABLE: '1.1.04', // Cheques por Cobrar

    // PASIVOS
    VAT_PAYABLE: '2.1.01', // IVA Débito Fiscal (19%)

    // INGRESOS
    SALES: '4.1.01', // Ventas
};

export type AccountCode = string;

/**
 * Nombres descriptivos para cada cuenta
 */
export const AccountNames: Record<string, string> = {
    [AccountCodes.ACCOUNTS_RECEIVABLE]: 'Cuentas por Cobrar',
    [AccountCodes.SALESPERSON_CASH]: 'Caja Vendedores',
    [AccountCodes.BANK]: 'Banco',
    [AccountCodes.CHECKS_RECEIVABLE]: 'Cheques por Cobrar',
    [AccountCodes.VAT_PAYABLE]: 'IVA Débito Fiscal',
    [AccountCodes.SALES]: 'Ventas',
};

/**
 * Tasa de IVA vigente en Chile
 */
export const VAT_RATE = 0.19;
