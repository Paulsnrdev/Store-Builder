type OrderWithCustomer = {
  customerName: string | null;
  customerEmail: string | null;
  customer: { name: string; email: string | null; phone: string };
};

/**
 * Who placed an order. Orders keep the name and email given at checkout, since the shared
 * Customer row is overwritten by any later order with the same phone number. Orders from
 * before that (customerName null) fall back to the Customer row.
 */
export function orderContact(order: OrderWithCustomer): { name: string; email: string | null; phone: string } {
  if (order.customerName === null) return order.customer;
  return { name: order.customerName, email: order.customerEmail, phone: order.customer.phone };
}
