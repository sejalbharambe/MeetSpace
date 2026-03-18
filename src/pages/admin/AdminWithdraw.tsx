import { useState } from 'react';
import { motion } from 'framer-motion';

export default function AdminWithdraw() {
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawMethod, setWithdrawMethod] = useState<'bank' | 'upi'>('bank');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [bankDetails, setBankDetails] = useState({
    accountNumber: '',
    ifscCode: '',
    accountName: '',
    bankName: ''
  });
  const [upiId, setUpiId] = useState('');

  // Demo data
  const balance = {
    totalRevenue: 125000,
    totalWithdrawn: 75000,
    pendingAmount: 5000,
    availableBalance: 45000
  };

  const withdrawals = [
    { id: '1', amount: 25000, method: 'bank', status: 'completed', createdAt: '2024-01-15', processedAt: '2024-01-16' },
    { id: '2', amount: 30000, method: 'upi', status: 'completed', createdAt: '2024-01-10', processedAt: '2024-01-11' },
    { id: '3', amount: 20000, method: 'bank', status: 'completed', createdAt: '2024-01-05', processedAt: '2024-01-06' },
    { id: '4', amount: 5000, method: 'upi', status: 'pending', createdAt: '2024-01-20', processedAt: null }
  ];

  const handleWithdraw = () => {
    alert(`Withdrawal request of ₹${withdrawAmount} submitted successfully!`);
    setShowWithdrawModal(false);
    setWithdrawAmount('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Withdraw</h1>
        <button
          onClick={() => setShowWithdrawModal(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Request Withdrawal
        </button>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-6 rounded-xl border border-gray-200"
        >
          <p className="text-sm text-gray-500">Total Revenue</p>
          <p className="text-2xl font-bold text-gray-900">₹{balance.totalRevenue.toLocaleString()}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white p-6 rounded-xl border border-gray-200"
        >
          <p className="text-sm text-gray-500">Total Withdrawn</p>
          <p className="text-2xl font-bold text-green-600">₹{balance.totalWithdrawn.toLocaleString()}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white p-6 rounded-xl border border-gray-200"
        >
          <p className="text-sm text-gray-500">Pending</p>
          <p className="text-2xl font-bold text-yellow-600">₹{balance.pendingAmount.toLocaleString()}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white p-6 rounded-xl border border-gray-200"
        >
          <p className="text-sm text-gray-500">Available Balance</p>
          <p className="text-2xl font-bold text-blue-600">₹{balance.availableBalance.toLocaleString()}</p>
        </motion.div>
      </div>

      {/* Withdrawal History */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold">Withdrawal History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Method</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Requested</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Processed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {withdrawals.map((withdrawal) => (
                <tr key={withdrawal.id} className="hover:bg-gray-50">
                  <td className="px-4 py-4">
                    <span className="font-semibold text-gray-900">₹{withdrawal.amount.toLocaleString()}</span>
                  </td>
                  <td className="px-4 py-4">
                    <span className="capitalize">{withdrawal.method}</span>
                  </td>
                  <td className="px-4 py-4">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      withdrawal.status === 'completed' 
                        ? 'bg-green-100 text-green-800'
                        : withdrawal.status === 'pending'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {withdrawal.status}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-500">{withdrawal.createdAt}</td>
                  <td className="px-4 py-4 text-sm text-gray-500">{withdrawal.processedAt || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Withdraw Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl p-6 w-full max-w-md mx-4"
          >
            <h3 className="text-lg font-semibold mb-4">Request Withdrawal</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Amount (Available: ₹{balance.availableBalance.toLocaleString()})
                </label>
                <input
                  type="number"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter amount"
                  max={balance.availableBalance}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Method</label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      checked={withdrawMethod === 'bank'}
                      onChange={() => setWithdrawMethod('bank')}
                      className="mr-2"
                    />
                    Bank Transfer
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      checked={withdrawMethod === 'upi'}
                      onChange={() => setWithdrawMethod('upi')}
                      className="mr-2"
                    />
                    UPI
                  </label>
                </div>
              </div>

              {withdrawMethod === 'bank' ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={bankDetails.accountName}
                    onChange={(e) => setBankDetails({ ...bankDetails, accountName: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    placeholder="Account Holder Name"
                  />
                  <input
                    type="text"
                    value={bankDetails.accountNumber}
                    onChange={(e) => setBankDetails({ ...bankDetails, accountNumber: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    placeholder="Account Number"
                  />
                  <input
                    type="text"
                    value={bankDetails.ifscCode}
                    onChange={(e) => setBankDetails({ ...bankDetails, ifscCode: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    placeholder="IFSC Code"
                  />
                  <input
                    type="text"
                    value={bankDetails.bankName}
                    onChange={(e) => setBankDetails({ ...bankDetails, bankName: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    placeholder="Bank Name"
                  />
                </div>
              ) : (
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="UPI ID (e.g., name@paytm)"
                />
              )}
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowWithdrawModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleWithdraw}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                disabled={!withdrawAmount || Number(withdrawAmount) > balance.availableBalance}
              >
                Submit Request
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
