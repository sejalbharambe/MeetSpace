import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface CacheStats {
  hits: number;
  misses: number;
  hitRate: string;
  isConnected: boolean;
  fallbackSize: number;
  isHealthy: boolean;
  config?: {
    ttl: Record<string, number>;
    prefixes: string[];
  };
}

interface CacheType {
  id: string;
  name: string;
  icon: string;
  description: string;
}

const cacheTypes: CacheType[] = [
  { id: 'user', name: 'User Cache', icon: '👤', description: 'User profiles and preferences' },
  { id: 'meeting', name: 'Meeting Cache', icon: '📹', description: 'Meeting data and metadata' },
  { id: 'analytics', name: 'Analytics Cache', icon: '📊', description: 'Analytics and reports' },
  { id: 'subscription', name: 'Subscription Cache', icon: '💳', description: 'Subscription status' },
  { id: 'recording', name: 'Recording Cache', icon: '🎬', description: 'Recording metadata' },
  { id: 'ai', name: 'AI Cache', icon: '🤖', description: 'AI responses and summaries' },
];

export default function CacheManagement() {
  const [stats, setStats] = useState<CacheStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState<string | null>(null);
  const [warming, setWarming] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      const response = await fetch('/api/cache/stats', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch cache stats:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 10000); // Refresh every 10 seconds
    return () => clearInterval(interval);
  }, [fetchStats]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const clearCache = async (type: string) => {
    setClearing(type);
    try {
      const endpoint = type === 'all' 
        ? '/api/cache/clear-all' 
        : `/api/cache/clear/${type}`;
      
      const response = await fetch(endpoint, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      const data = await response.json();
      if (data.success) {
        showToast(`${type === 'all' ? 'All cache' : type + ' cache'} cleared successfully`, 'success');
        fetchStats();
      } else {
        showToast(data.message || 'Failed to clear cache', 'error');
      }
    } catch (error) {
      showToast('Failed to clear cache', 'error');
    } finally {
      setClearing(null);
    }
  };

  const warmUpCache = async () => {
    setWarming(true);
    try {
      const response = await fetch('/api/cache/warm-up', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      const data = await response.json();
      if (data.success) {
        showToast('Cache warmed up successfully', 'success');
        fetchStats();
      } else {
        showToast(data.message || 'Failed to warm up cache', 'error');
      }
    } catch (error) {
      showToast('Failed to warm up cache', 'error');
    } finally {
      setWarming(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const hitRate = stats ? parseFloat(stats.hitRate) : 0;

  return (
    <div className="space-y-6">
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg ${
              toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'
            } text-white font-medium`}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Cache Management</h2>
          <p className="text-gray-500 mt-1">Monitor and manage Redis cache performance</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={warmUpCache}
            disabled={warming}
            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 flex items-center gap-2"
          >
            {warming ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <span>🔥</span>
            )}
            Warm Up Cache
          </button>
          <button
            onClick={() => clearCache('all')}
            disabled={clearing === 'all'}
            className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 flex items-center gap-2"
          >
            {clearing === 'all' ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <span>🗑️</span>
            )}
            Clear All
          </button>
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Connection Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
        >
          <div className="flex items-center justify-between">
            <span className="text-gray-500 text-sm">Status</span>
            <span className={`w-3 h-3 rounded-full ${
              stats?.isConnected ? 'bg-green-500' : 'bg-yellow-500'
            } animate-pulse`} />
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-2">
            {stats?.isConnected ? 'Connected' : 'Fallback'}
          </p>
          <p className="text-sm text-gray-400 mt-1">
            {stats?.isConnected ? 'Redis' : 'In-Memory'}
          </p>
        </motion.div>

        {/* Hit Rate */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
        >
          <div className="flex items-center justify-between">
            <span className="text-gray-500 text-sm">Hit Rate</span>
            <span className="text-2xl">📊</span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-2">{stats?.hitRate || '0%'}</p>
          <div className="mt-2 h-2 bg-gray-100 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${hitRate}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className={`h-full rounded-full ${
                hitRate >= 80 ? 'bg-green-500' :
                hitRate >= 50 ? 'bg-yellow-500' : 'bg-red-500'
              }`}
            />
          </div>
        </motion.div>

        {/* Cache Hits */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
        >
          <div className="flex items-center justify-between">
            <span className="text-gray-500 text-sm">Cache Hits</span>
            <span className="text-2xl">✅</span>
          </div>
          <p className="text-2xl font-bold text-green-600 mt-2">
            {stats?.hits?.toLocaleString() || 0}
          </p>
          <p className="text-sm text-gray-400 mt-1">Successful lookups</p>
        </motion.div>

        {/* Cache Misses */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-xl p-6 shadow-sm border border-gray-100"
        >
          <div className="flex items-center justify-between">
            <span className="text-gray-500 text-sm">Cache Misses</span>
            <span className="text-2xl">❌</span>
          </div>
          <p className="text-2xl font-bold text-red-600 mt-2">
            {stats?.misses?.toLocaleString() || 0}
          </p>
          <p className="text-sm text-gray-400 mt-1">Database queries</p>
        </motion.div>
      </div>

      {/* Cache Types */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-900">Cache Categories</h3>
        </div>
        <div className="divide-y divide-gray-100">
          {cacheTypes.map((cache, index) => (
            <motion.div
              key={cache.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="flex items-center justify-between p-4 hover:bg-gray-50"
            >
              <div className="flex items-center gap-4">
                <span className="text-2xl">{cache.icon}</span>
                <div>
                  <p className="font-medium text-gray-900">{cache.name}</p>
                  <p className="text-sm text-gray-500">{cache.description}</p>
                </div>
              </div>
              <button
                onClick={() => clearCache(cache.id)}
                disabled={clearing === cache.id}
                className="px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {clearing === cache.id ? (
                  <div className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                  'Clear'
                )}
              </button>
            </motion.div>
          ))}
        </div>
      </div>

      {/* TTL Configuration */}
      {stats?.config && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-900">TTL Configuration</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 p-4">
            {Object.entries(stats.config.ttl).map(([key, value]) => (
              <div key={key} className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500 uppercase">{key}</p>
                <p className="text-lg font-semibold text-gray-900">
                  {value >= 3600 
                    ? `${Math.floor(value / 3600)}h` 
                    : value >= 60 
                      ? `${Math.floor(value / 60)}m` 
                      : `${value}s`}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Performance Tips */}
      <div className="bg-blue-50 rounded-xl p-6 border border-blue-100">
        <h3 className="font-semibold text-blue-900 mb-3">💡 Performance Tips</h3>
        <ul className="space-y-2 text-sm text-blue-800">
          <li className="flex items-start gap-2">
            <span>•</span>
            <span>Aim for a cache hit rate above 80% for optimal performance</span>
          </li>
          <li className="flex items-start gap-2">
            <span>•</span>
            <span>Use "Warm Up Cache" after deployment to pre-populate common data</span>
          </li>
          <li className="flex items-start gap-2">
            <span>•</span>
            <span>Clear specific cache categories instead of all cache when possible</span>
          </li>
          <li className="flex items-start gap-2">
            <span>•</span>
            <span>Monitor cache misses to identify frequently accessed uncached data</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
