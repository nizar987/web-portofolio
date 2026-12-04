import { formatDateTime, formatRupiah, type Order, type OrderStatus } from "@/lib/cms";

const statusStyle: Record<OrderStatus, { label: string; dot: string }> = {
  paid: { label: "Paid", dot: "bg-ok" },
  pending: { label: "Awaiting payment", dot: "bg-signal" },
  expired: { label: "Expired", dot: "border border-paper-faint bg-transparent" }
};

interface OrdersTableProps {
  orders: Order[];
  filtered: boolean;
}

const th = "px-4 py-3 text-left font-mono text-meta font-normal uppercase text-paper-faint";
const td = "px-4 py-3.5 align-top";

export function OrdersTable({ orders, filtered }: OrdersTableProps) {
  if (orders.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-ink-line-strong px-6 py-10 text-center text-sm text-paper-dim">
        {filtered ? "No orders match this search." : "No orders yet. They appear here as soon as someone starts a checkout."}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-ink-line">
      <table className="w-full min-w-[46rem] text-sm">
        <thead className="border-b border-ink-line bg-ink-raised">
          <tr>
            <th className={th} scope="col">Date</th>
            <th className={th} scope="col">Customer</th>
            <th className={th} scope="col">App</th>
            <th className={`${th} text-right`} scope="col">Amount</th>
            <th className={th} scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const status = statusStyle[order.status];
            return (
              <tr className="border-b border-ink-line last:border-b-0" key={order.token}>
                <td className={`${td} whitespace-nowrap text-paper-dim`}>{formatDateTime(order.createdAt)}</td>
                <td className={td}>
                  <span className="block text-paper">{order.customerName}</span>
                  <a className="text-paper-dim hover:text-signal" href={`mailto:${order.customerEmail}`}>
                    {order.customerEmail}
                  </a>
                </td>
                <td className={`${td} text-paper`}>{order.productName}</td>
                <td className={`${td} whitespace-nowrap text-right tabular-nums text-paper`}>
                  {formatRupiah(order.totalAmount)}
                  {order.couponCode ? (
                    <span className="mt-1 block font-mono text-meta text-paper-faint">
                      {order.couponCode} −{formatRupiah(order.discount)}
                    </span>
                  ) : null}
                </td>
                <td className={td}>
                  <span className="inline-flex items-center gap-2 whitespace-nowrap text-paper-dim">
                    <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${status.dot}`} />
                    {status.label}
                  </span>
                  {order.paidAt ? (
                    <span className="mt-1 block whitespace-nowrap font-mono text-meta text-paper-faint">
                      {formatDateTime(order.paidAt)}
                      {order.issuer ? ` · ${order.issuer}` : ""}
                    </span>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
