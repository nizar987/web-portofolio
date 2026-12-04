import { formatDateTime, formatRupiah, type Customer } from "@/lib/cms";

interface CustomersTableProps {
  customers: Customer[];
  filtered: boolean;
}

const th = "px-4 py-3 text-left font-mono text-meta font-normal uppercase text-paper-faint";
const td = "px-4 py-3.5 align-top";

export function CustomersTable({ customers, filtered }: CustomersTableProps) {
  if (customers.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-ink-line-strong px-6 py-10 text-center text-sm text-paper-dim">
        {filtered ? "No customers match this search." : "No customers yet."}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-ink-line">
      <table className="w-full min-w-[46rem] text-sm">
        <thead className="border-b border-ink-line bg-ink-raised">
          <tr>
            <th className={th} scope="col">Customer</th>
            <th className={`${th} text-right`} scope="col">Paid orders</th>
            <th className={`${th} text-right`} scope="col">Total spent</th>
            <th className={th} scope="col">First order</th>
            <th className={th} scope="col">Last order</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((customer) => (
            <tr className="border-b border-ink-line last:border-b-0" key={customer.email}>
              <td className={td}>
                <span className="block text-paper">{customer.name}</span>
                <a className="text-paper-dim hover:text-signal" href={`mailto:${customer.email}`}>
                  {customer.email}
                </a>
              </td>
              <td className={`${td} text-right tabular-nums text-paper`}>
                {customer.paidOrders === 0 ? <span className="text-paper-faint">Not paid</span> : customer.paidOrders}
              </td>
              <td className={`${td} whitespace-nowrap text-right tabular-nums text-paper`}>{formatRupiah(customer.totalSpent)}</td>
              <td className={`${td} whitespace-nowrap text-paper-dim`}>{formatDateTime(customer.firstOrderAt)}</td>
              <td className={`${td} whitespace-nowrap text-paper-dim`}>{formatDateTime(customer.lastOrderAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
