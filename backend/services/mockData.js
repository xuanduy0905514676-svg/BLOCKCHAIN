export const seedCustomers = [
  { id: 'KH0001', name: 'Nguyen Van A', balance: 25000000, status: 'Active' },
  { id: 'KH0002', name: 'Tran Thi B', balance: 18300000, status: 'Active' },
  { id: 'KH0003', name: 'Le Van C', balance: 5200000, status: 'Pending' },
];

export const seedTransactions = [
  {
    txId: 'TX1001',
    from: 'KH0001',
    to: 'KH0002',
    amount: 1500000,
    note: 'Thanh toan hop dong',
    status: 'Committed',
    requestedAt: '2026-04-09T08:10:00Z',
    reviewedAt: '2026-04-09T08:12:00Z',
    requestedBy: 'customer',
    reviewedBy: 'admin',
  },
  {
    txId: 'TX1002',
    from: 'KH0002',
    to: 'KH0003',
    amount: 700000,
    note: 'Chuyen tien gia dinh',
    status: 'Committed',
    requestedAt: '2026-04-10T09:25:00Z',
    reviewedAt: '2026-04-10T09:27:00Z',
    requestedBy: 'customer',
    reviewedBy: 'admin',
  },
  {
    txId: 'TX1003',
    from: 'KH0001',
    to: 'KH0003',
    amount: 250000,
    note: 'Dat coc dich vu',
    status: 'Pending Approval',
    requestedAt: '2026-04-11T03:45:00Z',
    requestedBy: 'customer',
  },
];

export function cloneSeedData() {
  return {
    customers: seedCustomers.map((customer) => ({ ...customer })),
    transactions: seedTransactions.map((transaction) => ({ ...transaction })),
  };
}
