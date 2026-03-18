import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { adminAPI } from '../../services/api';

interface AnalyticsData {
  userGrowth: Array<{ date: string; count: number }>;
  revenueGrowth: Array<{ date: string; amount: number }>;
  subscriptionGrowth: Array<{ date: string; count: number }>;
  meetingsPerDay: Array<{ date: string; count: number }>;
  planDistribution: Array<{ plan: string; count: number; percentage: number }>;
}

export default function AdminAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('30d');

  useEffect(() => {
    fetchAnalytics();
  }, [period]);

  const fetchAnalytics = async () => {
    try {
      const analytics = await adminAPI.getAnalytics(period);
      setData(analytics);
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
      </div>
    );
  }

  const maxUserCount = Math.max(...(data?.userGrowth?.map((d: { count: number }) => d.count) || [1]));
  const maxRevenue = Math.max(...(data?.revenueGrowth?.map((d: { amount: number }) => d.amount) || [1]));
  const maxSubscriptions = Math.max(...(data?.subscriptionGrowth?.map((d: { count: number }) => d.count) || [1]));
  const maxMeetings = Math.max(...(data?.meetingsPerDay?.map((d: { count: number }) => d.count) || [1]));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <div className="flex items-center space-x-2">
          {['7d', '30d', '90d', '1y'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                period === p
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {p === '7d' ? '7 Days' : p === '30d' ? '30 Days' : p === '90d' ? '90 Days' : '1 Year'}
            </button>
          ))}
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Growth */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">User Growth</h3>
          <div className="h-48 flex items-end space-x-2">
            {data?.userGrowth?.map((item: { date: string; count: number }, index: number) => (
              <div key={index} className="flex-1 flex flex-col items-center">
                <div
                  className="w-full bg-blue-500 rounded-t"
                  style={{ height: `${(item.count / maxUserCount) * 100}%`, minHeight: '4px' }}
                ></div>
                <span className="text-xs text-gray-500 mt-1">{item.date}</span>
              </div>
            )) || <p className="text-gray-500">No data</p>}
          </div>
        </div>

        {/* Revenue Growth */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Revenue Growth</h3>
          <div className="h-48 flex items-end space-x-2">
            {data?.revenueGrowth?.map((item: { date: string; amount: number }, index: number) => (
              <div key={index} className="flex-1 flex flex-col items-center">
                <div
                  className="w-full bg-green-500 rounded-t"
                  style={{ height: `${(item.amount / maxRevenue) * 100}%`, minHeight: '4px' }}
                ></div>
                <span className="text-xs text-gray-500 mt-1">{item.date}</span>
              </div>
            )) || <p className="text-gray-500">No data</p>}
          </div>
        </div>

        {/* Subscription Growth */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Subscription Growth</h3>
          <div className="h-48 flex items-end space-x-2">
            {data?.subscriptionGrowth?.map((item: { date: string; count: number }, index: number) => (
              <div key={index} className="flex-1 flex flex-col items-center">
                <div
                  className="w-full bg-purple-500 rounded-t"
                  style={{ height: `${(item.count / maxSubscriptions) * 100}%`, minHeight: '4px' }}
                ></div>
                <span className="text-xs text-gray-500 mt-1">{item.date}</span>
              </div>
            )) || <p className="text-gray-500">No data</p>}
          </div>
        </div>

        {/* Meetings Per Day */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Meetings Per Day</h3>
          <div className="h-48 flex items-end space-x-2">
            {data?.meetingsPerDay?.map((item: { date: string; count: number }, index: number) => (
              <div key={index} className="flex-1 flex flex-col items-center">
                <div
                  className="w-full bg-orange-500 rounded-t"
                  style={{ height: `${(item.count / maxMeetings) * 100}%`, minHeight: '4px' }}
                ></div>
                <span className="text-xs text-gray-500 mt-1">{item.date}</span>
              </div>
            )) || <p className="text-gray-500">No data</p>}
          </div>
        </div>
      </div>

      {/* Plan Distribution */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Plan Distribution</h3>
        <div className="grid grid-cols-3 gap-4">
          {data?.planDistribution?.map((plan: { plan: string; count: number; percentage: number }, index: number) => (
            <div key={index} className="text-center">
              <div className={`w-24 h-24 rounded-full mx-auto flex items-center justify-center ${
                plan.plan === 'free' ? 'bg-gray-100' :
                plan.plan === 'pro' ? 'bg-blue-100' :
                'bg-purple-100'
              }`}>
                <span className={`text-2xl font-bold ${
                  plan.plan === 'free' ? 'text-gray-700' :
                  plan.plan === 'pro' ? 'text-blue-700' :
                  'text-purple-700'
                }`}>
                  {plan.percentage}%
                </span>
              </div>
              <p className="mt-2 font-medium text-gray-900">{plan.plan.toUpperCase()}</p>
              <p className="text-sm text-gray-500">{plan.count} users</p>
            </div>
          )) || <p className="text-gray-500 col-span-3 text-center">No data</p>}
        </div>
      </div>
    </motion.div>
  );
}
