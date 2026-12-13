import { formatMoney, lineTotal, type LineItem } from "@/domain/money";

/** Line items of a quote or invoice with the total. */
export function ItemsTable({
  items,
  currency,
  totalMinor,
}: {
  items: readonly LineItem[];
  currency: string;
  totalMinor: number;
}) {
  return (
    <div className="table-wrap">
      <table className="items-table">
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col" className="num">
              Qty
            </th>
            <th scope="col" className="num">
              Price
            </th>
            <th scope="col" className="num">
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={`${item.description}-${index}`}>
              <td>{item.description}</td>
              <td className="num">{item.qty}</td>
              <td className="num">{formatMoney(item.unit_price_minor, currency)}</td>
              <td className="num">{formatMoney(lineTotal(item), currency)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={3}>
              Total
            </th>
            <td className="num">
              <strong>{formatMoney(totalMinor, currency)}</strong>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
