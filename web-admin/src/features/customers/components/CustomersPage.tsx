'use client';

import { useState, useTransition, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import CustomerDataGrid from './CustomerDataGrid';
import CreateCustomerDialog from './CreateCustomerDialog';
import UpdateCustomerDialog from './UpdateCustomerDialog';
import { Customer } from '../types/customer.types';
import { deleteCustomer, updateCustomer } from '../actions/customers.action';

interface CustomersPageProps {
  initialRows: Customer[];
  total: number;
}

export default function CustomersPage({ initialRows, total }: CustomersPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [rows, setRows] = useState<Customer[]>(initialRows);
  const [openCreate, setOpenCreate] = useState(false);
  const [openEdit, setOpenEdit] = useState(false);
  const [current, setCurrent] = useState<Customer | null>(null);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [isPending, startTransition] = useTransition();

  const handleSearchChange = (value: string) => {
    setSearch(value);
    startTransition(() => {
      const params = new URLSearchParams(searchParams);
      if (value) params.set('search', value);
      else params.delete('search');
      router.replace(`/admin/customers?${params.toString()}`);
    });
  };

  const handleEdit = (row: Customer) => {
    setCurrent(row);
    setOpenEdit(true);
  };

  const handleDelete = async (row: Customer) => {
    if (!confirm('¿Eliminar cliente?')) return;
    try {
      await deleteCustomer(row.id);
      setRows((prev) => prev.filter((r) => r.id !== row.id));
    } catch (err) {
      console.error(err);
      alert('No se pudo eliminar');
    }
  };

  // on successful create/edit we should refresh or manipulate rows state

  return (
    <>
      <CustomerDataGrid
        rows={rows}
        totalRows={total}
        search={search}
        onSearchChange={(s) => handleSearchChange(s)}
        onCreate={() => setOpenCreate(true)}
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
    </>
  );
}
