'use client';

import { useState, useTransition, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import CustomerDataGrid from './CustomerDataGrid';
import CreateCustomerDialog from './CreateCustomerDialog';
import UpdateCustomerDialog from './UpdateCustomerDialog';
import { CustomerDetailDialog } from './CustomerDetailDialog';
import { Customer } from '../types/customer.types';
import { deleteCustomer } from '../actions/customers.action';

interface CustomersPageProps {
  initialRows: Customer[];
  total: number;
}

export default function CustomersPage({ initialRows, total }: CustomersPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [rows, setRows] = useState<Customer[]>(initialRows);
  const [totalRows, setTotalRows] = useState<number>(total);

  // keep state aligned with server-rendered props when URL/search params change
  useEffect(() => {
    setRows(initialRows);
    setTotalRows(total);
  }, [initialRows, total]);

  const [openCreate, setOpenCreate] = useState(false);
  const [openEdit, setOpenEdit] = useState(false);
  const [openDetail, setOpenDetail] = useState(false);
  const [current, setCurrent] = useState<Customer | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<Customer | null>(null);
  const [search, setSearch] = useState(searchParams.get('search') || '');

  // keep search input in sync when URL is manually edited or replaced
  useEffect(() => {
    setSearch(searchParams.get('search') || '');
  }, [searchParams]);
  const [isPending, startTransition] = useTransition();

  const handleSearchChange = (value: string) => {
    setSearch(value);
    // keep URL in sync for bookmarking, but we do filtering locally
    startTransition(() => {
      const params = new URLSearchParams(searchParams);
      if (value) params.set('search', value);
      else params.delete('search');
      // una búsqueda nueva empieza en la página 1
      params.delete('page');
      router.replace(`/admin/customers?${params.toString()}`);
    });
  };

  const handleEdit = (row: Customer) => {
    setCurrent(row);
    setOpenEdit(true);
  };

  const handleViewDetail = (row: Customer) => {
    setSelectedDetail(row);
    setOpenDetail(true);
  };

  const handleDelete = async (row: Customer) => {
    if (!row.id || !confirm('¿Eliminar cliente?')) return;
    try {
      await deleteCustomer(row.id);
      setRows((prev) => prev.filter((r) => r.id !== row.id));
    } catch (err) {
      console.error(err);
      alert('No se pudo eliminar');
    }
  };

  // on successful create/edit we should refresh or manipulate rows state

  // apply local filter on the rows so the search box behaves identically to users page
  const filteredRows = rows.filter((cust) => {
    const q = search.toLowerCase();
    return (
      cust.person?.firstName?.toLowerCase().includes(q) ||
      cust.person?.lastName?.toLowerCase().includes(q) ||
      cust.person?.businessName?.toLowerCase().includes(q) ||
      cust.person?.documentNumber?.toLowerCase().includes(q) ||
      String(cust.currentBalance).includes(q) ||
      String(cust.creditLimit).includes(q)
    );
  });

  return (
    <>
      <CustomerDataGrid
        rows={filteredRows}
        totalRows={totalRows}
        search={search}
        onSearchChange={(s) => handleSearchChange(s)}
        onCreate={() => setOpenCreate(true)}
        onViewDetail={handleViewDetail}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      <CreateCustomerDialog
        open={openCreate}
        onClose={() => setOpenCreate(false)}
        onCreated={(row) => setRows((prev) => [row, ...prev])}
      />
      {current && (
        <UpdateCustomerDialog
          open={openEdit}
          onClose={() => setOpenEdit(false)}
          customer={current}
          onUpdated={(row) => setRows((prev) => prev.map((r) => (r.id === row.id ? row : r)))}
        />
      )}
      <CustomerDetailDialog
        customer={selectedDetail}
        isOpen={openDetail}
        onClose={() => {
          setOpenDetail(false);
          setSelectedDetail(null);
        }}
      />
    </>
  );
}
