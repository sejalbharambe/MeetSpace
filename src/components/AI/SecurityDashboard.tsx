import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Shield, AlertTriangle, AlertCircle, CheckCircle,
  Eye, Ban, Clock, TrendingUp, Users
} from 'lucide-react';

interface SecurityAlert {
  _id: string;
  alertType: string;
  severity: 'info' | 'low' | 'medium' | 'high' | 'critical';
  riskScore: number;
  userEmail?: string;
  userName?: string;
  ipAddress: string;
  description: string;
  status: 'new' | 'investigating' | 'resolved' | 'false-positive';
  createdAt: string;
}

interface SecurityStats {
  alertsLast24h: number;
  alertsLastWeek: number;
  criticalAlerts: number;
  pendingReview: number;
  bySeverity: Record<string, number>;
  byType: Record<string, number>;
}

export default function SecurityDashboard() {
  const [stats, setStats] = useState<SecurityStats | null>(null);
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'critical' | 'new'>('all');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, alertsRes] = await Promise.all([
        fetch('/api/ai-modules/security/dashboard', {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        }),
        fetch('/api/ai-modules/security/alerts', {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        })
      ]);

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData.data);
      }

      if (alertsRes.ok) {
        const alertsData = await alertsRes.json();
        setAlerts(alertsData.data);
      }
    } catch (error) {
      console.error('Failed to fetch security data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-700 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'low': return 'bg-blue-100 text-blue-700 border-blue-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'resolved': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'investigating': return <Eye className="w-4 h-4 text-blue-500" />;
      case 'false-positive': return <Ban className="w-4 h-4 text-gray-500" />;
      default: return <Clock className="w-4 h-4 text-yellow-500" />;
    }
  };

  const handleAction = async (alertId: string, action: string) => {
    try {
      await fetch(`/api/ai-modules/security/alerts/${alertId}/action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ action, notes: 'Action taken from dashboard' })
      });
      fetchData();
    } catch (error) {
      console.error('Failed to take action:', error);
    }
  };

  const filteredAlerts = alerts.filter(alert => {
    if (filter === 'critical') return alert.severity === 'critical';
    if (filter === 'new') return alert.status === 'new';
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-red-100 rounded-lg">
          <Shield className="w-6 h-6 text-red-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-800">AI Security Monitor</h1>
          <p className="text-gray-500">Real-time threat detection and monitoring</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl border p-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Alerts (24h)</p>
              <p className="text-2xl font-bold">{stats?.alertsLast24h || 0}</p>
            </div>
            <div className="p-2 bg-blue-100 rounded-lg">
              <AlertCircle className="w-5 h-5 text-blue-600" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl border p-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Critical Alerts</p>
              <p className="text-2xl font-bold text-red-600">{stats?.criticalAlerts || 0}</p>
            </div>
            <div className="p-2 bg-red-100 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-xl border p-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Pending Review</p>
              <p className="text-2xl font-bold text-yellow-600">{stats?.pendingReview || 0}</p>
            </div>
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Clock className="w-5 h-5 text-yellow-600" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-xl border p-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Weekly Trend</p>
              <p className="text-2xl font-bold">{stats?.alertsLastWeek || 0}</p>
            </div>
            <div className="p-2 bg-green-100 rounded-lg">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Severity Distribution */}
      {stats?.bySeverity && (
        <div className="bg-white rounded-xl border p-4 mb-6">
          <h3 className="font-semibold text-gray-800 mb-3">Severity Distribution (7 days)</h3>
          <div className="flex gap-2">
            {['critical', 'high', 'medium', 'low', 'info'].map(severity => (
              <div
                key={severity}
                className={`flex-1 text-center py-2 rounded-lg ${getSeverityColor(severity)}`}
              >
                <p className="text-xl font-bold">{stats.bySeverity[severity] || 0}</p>
                <p className="text-xs capitalize">{severity}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Alerts List */}
      <div className="bg-white rounded-xl border">
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="font-semibold text-gray-800">Recent Alerts</h3>
          <div className="flex gap-2">
            {['all', 'critical', 'new'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f as typeof filter)}
                className={`px-3 py-1 text-sm rounded-lg ${
                  filter === f
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y max-h-96 overflow-y-auto">
          {filteredAlerts.length === 0 ? (
            <div className="p-8 text-center">
              <Shield className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No alerts to display</p>
            </div>
          ) : (
            filteredAlerts.map(alert => (
              <motion.div
                key={alert._id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="p-4 hover:bg-gray-50"
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${getSeverityColor(alert.severity)}`}>
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 text-xs rounded ${getSeverityColor(alert.severity)}`}>
                        {alert.severity.toUpperCase()}
                      </span>
                      <span className="text-xs text-gray-500 capitalize">
                        {alert.alertType.replace(/-/g, ' ')}
                      </span>
                      {getStatusIcon(alert.status)}
                    </div>
                    <p className="text-sm text-gray-800">{alert.description}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                      {alert.userEmail && (
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {alert.userEmail}
                        </span>
                      )}
                      <span>IP: {alert.ipAddress}</span>
                      <span>{new Date(alert.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                  {alert.status === 'new' && (
                    <div className="flex gap-1">
                      <button
                        onClick={() => handleAction(alert._id, 'user-warned')}
                        className="px-2 py-1 text-xs bg-yellow-100 text-yellow-700 rounded hover:bg-yellow-200"
                      >
                        Warn
                      </button>
                      <button
                        onClick={() => handleAction(alert._id, 'user-blocked')}
                        className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
                      >
                        Block
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
