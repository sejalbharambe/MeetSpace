import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LineChart, PieChart, BarChart } from '../../components/charts';

// API base URL
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface OverviewStats {
  users: { total: number; active: number; new: number; growthRate: number };
  meetings: { total: number; active: number; completed: number; avgDuration: number };
  revenue: { total: number; period: number; currency: string };
  subscriptions: { total: number; active: number; conversionRate: number };
}

interface UserGrowthData {
  date: string;
  users: number;
  cumulative: number;
}

interface MeetingAnalytics {
  dailyMeetings: Array<{ _id: string; count: number; totalDuration: number }>;
  byType: Array<{ type: string; count: number }>;
  avgParticipants: number;
  peakHours: Array<{ hour: number; count: number }>;
}

interface RevenueAnalytics {
  dailyRevenue: Array<{ _id: string; revenue: number; count: number }>;
  byPlan: Array<{ plan: string; count: number; revenue: number }>;
  topPayers: Array<{ name: string; email: string; totalPaid: number }>;
  totalRevenue: number;
}

interface DeviceAnalytics {
  devices: Array<{ _id: string; count: number }>;
  browsers: Array<{ name: string; count: number }>;
  os: Array<{ name: string; count: number }>;
}

interface AIUsageStats {
  summariesGenerated: number;
  quizzesGenerated: number;
  totalAICalls: number;
  features: Array<{ name: string; usage: number }>;
}

type Period = 'daily' | 'weekly' | 'monthly' | 'yearly';

const AdminAnalyticsDashboard = () => {
  const [period, setPeriod] = useState<Period>('monthly');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'meetings' | 'revenue' | 'devices' | 'ai'>('overview');
  
  // Data states
  const [overview, setOverview] = useState<OverviewStats | null>(null);
  const [userGrowth, setUserGrowth] = useState<UserGrowthData[]>([]);
  const [meetingAnalytics, setMeetingAnalytics] = useState<MeetingAnalytics | null>(null);
  const [revenueAnalytics, setRevenueAnalytics] = useState<RevenueAnalytics | null>(null);
  const [deviceAnalytics, setDeviceAnalytics] = useState<DeviceAnalytics | null>(null);
  const [aiUsage, setAIUsage] = useState<AIUsageStats | null>(null);
  
  const [exporting, setExporting] = useState<string | null>(null);

  // Fetch data
  const fetchData = useCallback(async () => {
    setLoading(true);
    const token = localStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}` };
    const days = period === 'daily' ? 1 : period === 'weekly' ? 7 : period === 'monthly' ? 30 : 365;

    try {
      const [overviewRes, userGrowthRes, meetingsRes, revenueRes, devicesRes, aiRes] = await Promise.all([
        fetch(`${API_URL}/admin/analytics/overview?period=${period}`, { headers }),
        fetch(`${API_URL}/admin/analytics/users/growth?days=${days}`, { headers }),
        fetch(`${API_URL}/admin/analytics/meetings?days=${days}`, { headers }),
        fetch(`${API_URL}/admin/analytics/revenue?days=${days}`, { headers }),
        fetch(`${API_URL}/admin/analytics/devices?days=${days}`, { headers }),
        fetch(`${API_URL}/admin/analytics/ai-usage?days=${days}`, { headers })
      ]);

      if (overviewRes.ok) {
        const data = await overviewRes.json();
        setOverview(data.data);
      }
      if (userGrowthRes.ok) {
        const data = await userGrowthRes.json();
        setUserGrowth(data.data);
      }
      if (meetingsRes.ok) {
        const data = await meetingsRes.json();
        setMeetingAnalytics(data.data);
      }
      if (revenueRes.ok) {
        const data = await revenueRes.json();
        setRevenueAnalytics(data.data);
      }
      if (devicesRes.ok) {
        const data = await devicesRes.json();
        setDeviceAnalytics(data.data);
      }
      if (aiRes.ok) {
        const data = await aiRes.json();
        setAIUsage(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
      // Use demo data for development
      setOverview({
        users: { total: 1250, active: 890, new: 124, growthRate: 9.9 },
        meetings: { total: 5680, active: 45, completed: 432, avgDuration: 32 },
        revenue: { total: 125000, period: 24500, currency: 'INR' },
        subscriptions: { total: 890, active: 456, conversionRate: 36.5 }
      });
      
      // Generate demo user growth data
      const demoGrowth: UserGrowthData[] = [];
      for (let i = 29; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        demoGrowth.push({
          date: date.toISOString().split('T')[0],
          users: Math.floor(Math.random() * 50) + 10,
          cumulative: 0
        });
      }
      let cum = 1000;
      demoGrowth.forEach(d => {
        cum += d.users;
        d.cumulative = cum;
      });
      setUserGrowth(demoGrowth);

      setMeetingAnalytics({
        dailyMeetings: demoGrowth.map(d => ({ _id: d.date, count: Math.floor(Math.random() * 100) + 20, totalDuration: 0 })),
        byType: [
          { type: 'instant', count: 320 },
          { type: 'scheduled', count: 180 },
          { type: 'webinar', count: 45 },
          { type: 'education', count: 28 }
        ],
        avgParticipants: 4.5,
        peakHours: [
          { hour: 10, count: 120 },
          { hour: 14, count: 98 },
          { hour: 11, count: 87 },
          { hour: 15, count: 76 },
          { hour: 9, count: 65 }
        ]
      });

      setRevenueAnalytics({
        dailyRevenue: demoGrowth.map(d => ({ _id: d.date, revenue: Math.floor(Math.random() * 5000) + 500, count: Math.floor(Math.random() * 10) + 1 })),
        byPlan: [
          { plan: 'free', count: 650, revenue: 0 },
          { plan: 'pro', count: 380, revenue: 75620 },
          { plan: 'premium', count: 220, revenue: 109780 }
        ],
        topPayers: [
          { name: 'Acme Corp', email: 'billing@acme.com', totalPaid: 24900 },
          { name: 'Tech Solutions', email: 'admin@techsol.com', totalPaid: 19900 },
          { name: 'StartupX', email: 'ceo@startupx.io', totalPaid: 14900 }
        ],
        totalRevenue: 125000
      });

      setDeviceAnalytics({
        devices: [
          { _id: 'Desktop', count: 580 },
          { _id: 'Mobile', count: 320 },
          { _id: 'Tablet', count: 100 }
        ],
        browsers: [
          { name: 'Chrome', count: 550 },
          { name: 'Safari', count: 250 },
          { name: 'Firefox', count: 120 },
          { name: 'Edge', count: 80 }
        ],
        os: [
          { name: 'Windows', count: 450 },
          { name: 'macOS', count: 300 },
          { name: 'iOS', count: 150 },
          { name: 'Android', count: 100 }
        ]
      });

      setAIUsage({
        summariesGenerated: 234,
        quizzesGenerated: 89,
        totalAICalls: 567,
        features: [
          { name: 'Meeting Summaries', usage: 234 },
          { name: 'AI Quizzes', usage: 89 },
          { name: 'Smart Suggestions', usage: 156 },
          { name: 'Transcription', usage: 88 }
        ]
      });
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Export CSV
  const handleExport = async (type: string) => {
    setExporting(type);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${API_URL}/admin/analytics/export?type=${type}&period=${period}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${type}_export_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setExporting(null);
    }
  };

  const StatCard = ({ title, value, change, changeType, icon, color }: {
    title: string;
    value: string | number;
    change?: string;
    changeType?: 'up' | 'down';
    icon: string;
    color: string;
  }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {change && (
            <p className={`text-sm mt-1 flex items-center gap-1 ${
              changeType === 'up' ? 'text-green-600' : 'text-red-600'
            }`}>
              <span>{changeType === 'up' ? '↑' : '↓'}</span>
              {change}
            </p>
          )}
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${color}`}>
          {icon}
        </div>
      </div>
    </motion.div>
  );

  const tabs = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'users', label: 'Users', icon: '👥' },
    { id: 'meetings', label: 'Meetings', icon: '📹' },
    { id: 'revenue', label: 'Revenue', icon: '💰' },
    { id: 'devices', label: 'Devices', icon: '💻' },
    { id: 'ai', label: 'AI Usage', icon: '🤖' }
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h1>
          <p className="text-gray-500">Monitor your platform performance</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Period Filter */}
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
            className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="daily">Last 24 Hours</option>
            <option value="weekly">Last 7 Days</option>
            <option value="monthly">Last 30 Days</option>
            <option value="yearly">Last Year</option>
          </select>

          {/* Refresh Button */}
          <button
            onClick={fetchData}
            disabled={loading}
            className="p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <span className={`inline-block ${loading ? 'animate-spin' : ''}`}>🔄</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}
          >
            <span>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {/* Content */}
      <AnimatePresence mode="wait">
        {!loading && (
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            {/* Overview Tab */}
            {activeTab === 'overview' && overview && (
              <div className="space-y-6">
                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard
                    title="Total Users"
                    value={overview.users.total.toLocaleString()}
                    change={`${overview.users.growthRate}% this period`}
                    changeType="up"
                    icon="👥"
                    color="bg-blue-100"
                  />
                  <StatCard
                    title="Active Users"
                    value={overview.users.active.toLocaleString()}
                    change={`${overview.users.new} new users`}
                    changeType="up"
                    icon="📈"
                    color="bg-green-100"
                  />
                  <StatCard
                    title="Total Meetings"
                    value={overview.meetings.total.toLocaleString()}
                    change={`${overview.meetings.active} active now`}
                    changeType="up"
                    icon="📹"
                    color="bg-purple-100"
                  />
                  <StatCard
                    title="Total Revenue"
                    value={`₹${overview.revenue.total.toLocaleString()}`}
                    change={`₹${overview.revenue.period.toLocaleString()} this period`}
                    changeType="up"
                    icon="💰"
                    color="bg-amber-100"
                  />
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">User Growth</h3>
                    <LineChart
                      data={userGrowth.map(d => ({ date: d.date, value: d.cumulative }))}
                      height={280}
                      color="#3B82F6"
                    />
                  </div>

                  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Subscription Distribution</h3>
                    {revenueAnalytics && (
                      <PieChart
                        data={revenueAnalytics.byPlan.map(p => ({
                          name: p.plan.charAt(0).toUpperCase() + p.plan.slice(1),
                          value: p.count
                        }))}
                        size={200}
                        donut
                      />
                    )}
                  </div>
                </div>

                {/* More Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <StatCard
                    title="Avg Meeting Duration"
                    value={`${Math.round(overview.meetings.avgDuration)} min`}
                    icon="⏱️"
                    color="bg-cyan-100"
                  />
                  <StatCard
                    title="Active Subscriptions"
                    value={overview.subscriptions.active}
                    change={`${overview.subscriptions.conversionRate}% conversion`}
                    changeType="up"
                    icon="🎫"
                    color="bg-indigo-100"
                  />
                  <StatCard
                    title="Completed Meetings"
                    value={overview.meetings.completed}
                    icon="✅"
                    color="bg-emerald-100"
                  />
                </div>
              </div>
            )}

            {/* Users Tab */}
            {activeTab === 'users' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold">User Analytics</h2>
                  <button
                    onClick={() => handleExport('users')}
                    disabled={exporting === 'users'}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {exporting === 'users' ? '⏳' : '📥'} Export CSV
                  </button>
                </div>

                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Daily New Users</h3>
                  <BarChart
                    data={userGrowth.slice(-14).map(d => ({
                      label: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                      value: d.users
                    }))}
                    height={300}
                    color="#3B82F6"
                  />
                </div>

                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Cumulative User Growth</h3>
                  <LineChart
                    data={userGrowth.map(d => ({ date: d.date, value: d.cumulative }))}
                    height={300}
                    color="#10B981"
                    fillColor="rgba(16, 185, 129, 0.1)"
                  />
                </div>
              </div>
            )}

            {/* Meetings Tab */}
            {activeTab === 'meetings' && meetingAnalytics && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold">Meeting Analytics</h2>
                  <button
                    onClick={() => handleExport('meetings')}
                    disabled={exporting === 'meetings'}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {exporting === 'meetings' ? '⏳' : '📥'} Export CSV
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Meetings by Type</h3>
                    <PieChart
                      data={meetingAnalytics.byType.map(m => ({
                        name: m.type.charAt(0).toUpperCase() + m.type.slice(1),
                        value: m.count
                      }))}
                      size={220}
                      donut
                    />
                  </div>

                  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Peak Hours</h3>
                    <BarChart
                      data={meetingAnalytics.peakHours.map(h => ({
                        label: `${h.hour}:00`,
                        value: h.count
                      }))}
                      height={250}
                      color="#8B5CF6"
                      horizontal
                    />
                  </div>
                </div>

                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Daily Meetings</h3>
                  <LineChart
                    data={meetingAnalytics.dailyMeetings.map(d => ({ date: d._id, value: d.count }))}
                    height={280}
                    color="#F59E0B"
                    fillColor="rgba(245, 158, 11, 0.1)"
                  />
                </div>

                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                  <div className="flex items-center gap-4">
                    <div className="flex-1 text-center p-4 bg-gray-50 rounded-lg">
                      <p className="text-3xl font-bold text-gray-900">{meetingAnalytics.avgParticipants.toFixed(1)}</p>
                      <p className="text-sm text-gray-500">Avg Participants</p>
                    </div>
                    <div className="flex-1 text-center p-4 bg-gray-50 rounded-lg">
                      <p className="text-3xl font-bold text-gray-900">{meetingAnalytics.dailyMeetings.length}</p>
                      <p className="text-sm text-gray-500">Days with Data</p>
                    </div>
                    <div className="flex-1 text-center p-4 bg-gray-50 rounded-lg">
                      <p className="text-3xl font-bold text-gray-900">
                        {meetingAnalytics.dailyMeetings.reduce((sum, d) => sum + d.count, 0)}
                      </p>
                      <p className="text-sm text-gray-500">Total Meetings</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Revenue Tab */}
            {activeTab === 'revenue' && revenueAnalytics && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold">Revenue Analytics</h2>
                  <button
                    onClick={() => handleExport('payments')}
                    disabled={exporting === 'payments'}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {exporting === 'payments' ? '⏳' : '📥'} Export CSV
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <StatCard
                    title="Total Revenue"
                    value={`₹${revenueAnalytics.totalRevenue.toLocaleString()}`}
                    icon="💰"
                    color="bg-green-100"
                  />
                  <StatCard
                    title="Transactions"
                    value={revenueAnalytics.dailyRevenue.reduce((sum, d) => sum + d.count, 0)}
                    icon="🧾"
                    color="bg-blue-100"
                  />
                  <StatCard
                    title="Avg Order Value"
                    value={`₹${Math.round(revenueAnalytics.totalRevenue / Math.max(1, revenueAnalytics.dailyRevenue.reduce((sum, d) => sum + d.count, 0)))}`}
                    icon="📊"
                    color="bg-purple-100"
                  />
                </div>

                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Daily Revenue</h3>
                  <LineChart
                    data={revenueAnalytics.dailyRevenue.map(d => ({ date: d._id, value: d.revenue }))}
                    height={280}
                    color="#10B981"
                    fillColor="rgba(16, 185, 129, 0.1)"
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue by Plan</h3>
                    <PieChart
                      data={revenueAnalytics.byPlan.filter(p => p.revenue > 0).map(p => ({
                        name: p.plan.charAt(0).toUpperCase() + p.plan.slice(1),
                        value: p.revenue
                      }))}
                      size={200}
                      donut
                    />
                  </div>

                  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Customers</h3>
                    <div className="space-y-3">
                      {revenueAnalytics.topPayers.map((payer, i) => (
                        <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <span className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-sm font-bold text-blue-600">
                              {i + 1}
                            </span>
                            <div>
                              <p className="font-medium text-gray-900">{payer.name || 'Anonymous'}</p>
                              <p className="text-sm text-gray-500">{payer.email || 'N/A'}</p>
                            </div>
                          </div>
                          <p className="font-bold text-green-600">₹{payer.totalPaid.toLocaleString()}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Devices Tab */}
            {activeTab === 'devices' && deviceAnalytics && (
              <div className="space-y-6">
                <h2 className="text-lg font-semibold">Device Analytics</h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">By Device</h3>
                    <PieChart
                      data={deviceAnalytics.devices.map(d => ({
                        name: d._id || 'Unknown',
                        value: d.count
                      }))}
                      size={180}
                    />
                  </div>

                  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">By Browser</h3>
                    <PieChart
                      data={deviceAnalytics.browsers.map(b => ({
                        name: b.name,
                        value: b.count
                      }))}
                      size={180}
                    />
                  </div>

                  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">By OS</h3>
                    <PieChart
                      data={deviceAnalytics.os.map(o => ({
                        name: o.name,
                        value: o.count
                      }))}
                      size={180}
                    />
                  </div>
                </div>

                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Device Distribution</h3>
                  <BarChart
                    data={deviceAnalytics.devices.map(d => ({
                      label: d._id || 'Unknown',
                      value: d.count
                    }))}
                    height={250}
                    color="#8B5CF6"
                  />
                </div>
              </div>
            )}

            {/* AI Usage Tab */}
            {activeTab === 'ai' && aiUsage && (
              <div className="space-y-6">
                <h2 className="text-lg font-semibold">AI Usage Analytics</h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <StatCard
                    title="Total AI Calls"
                    value={aiUsage.totalAICalls}
                    icon="🤖"
                    color="bg-purple-100"
                  />
                  <StatCard
                    title="Summaries Generated"
                    value={aiUsage.summariesGenerated}
                    icon="📝"
                    color="bg-blue-100"
                  />
                  <StatCard
                    title="Quizzes Generated"
                    value={aiUsage.quizzesGenerated}
                    icon="❓"
                    color="bg-green-100"
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">AI Feature Usage</h3>
                    <BarChart
                      data={aiUsage.features.map(f => ({
                        label: f.name,
                        value: f.usage
                      }))}
                      height={250}
                      horizontal
                      color="#8B5CF6"
                    />
                  </div>

                  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Feature Distribution</h3>
                    <PieChart
                      data={aiUsage.features.map(f => ({
                        name: f.name,
                        value: f.usage
                      }))}
                      size={220}
                      donut
                    />
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminAnalyticsDashboard;
