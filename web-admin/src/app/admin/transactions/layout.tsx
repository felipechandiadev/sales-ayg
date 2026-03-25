import TransactionsTabs from './components/TransactionsTabs';

export default function TransactionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="w-full">
      <div className="border-b border-gray-200 mb-6">
        <TransactionsTabs />
      </div>
      <div className="w-full">{children}</div>
    </div>
  );
}
