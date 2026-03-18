import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { meetingAPI, recordingAPI } from '../services/api';
import Navbar from '../components/Navbar';

interface Meeting {
  id: string;
  title: string;
  date: string;
  duration: number;
  participants: number;
}

interface Recording {
  id: string;
  name: string;
  date: string;
  duration: string;
}

export default function Dashboard() {
  const { user, subscription } = useAuth();
  const navigate = useNavigate();
  const [meetingCode, setMeetingCode] = useState('');
  const [recentMeetings, setRecentMeetings] = useState<Meeting[]>([]);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);
  const [creatingMeeting, setCreatingMeeting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [meetingsRes, recordingsRes] = await Promise.all([
        meetingAPI.getHistory().catch(() => ({ meetings: [] })),
        recordingAPI.getAll().catch(() => ({ recordings: [] })),
      ]);
      setRecentMeetings(meetingsRes.meetings || []);
      setRecordings(recordingsRes.recordings || []);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleNewMeeting = async () => {
    setCreatingMeeting(true);
    try {
      const { meeting } = await meetingAPI.create();
      navigate(`/meeting/${meeting.id}`);
    } catch (err) {
      console.error('Failed to create meeting:', err);
      // Generate a local meeting ID as fallback
      const meetingId = `MS-${Math.random().toString(36).substr(2, 4)}-${Math.random().toString(36).substr(2, 4)}`.toUpperCase();
      navigate(`/meeting/${meetingId}`);
    } finally {
      setCreatingMeeting(false);
    }
  };

  const handleJoinMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (meetingCode.trim()) {
      navigate(`/meeting/${meetingCode.trim()}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          {/* Welcome Section */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Welcome back, {user?.name?.split(' ')[0]}!
              </h1>
              <p className="text-gray-600">
                {subscription?.plan === 'free' ? (
                  <span>
                    You're on the Free plan.{' '}
                    <button
                      onClick={() => navigate('/pricing')}
                      className="text-blue-600 hover:underline"
                    >
                      Upgrade for more features
                    </button>
                  </span>
                ) : (
                  <span className="text-green-600">
                    ✓ {subscription?.plan?.toUpperCase()} Plan Active
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* New Meeting Card */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="bg-blue-600 rounded-2xl p-6 text-white cursor-pointer"
              onClick={handleNewMeeting}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-4">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h2 className="text-xl font-bold mb-1">New Meeting</h2>
                  <p className="text-blue-100">Start an instant meeting</p>
                </div>
                {creatingMeeting ? (
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-white border-t-transparent"></div>
                ) : (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                )}
              </div>
            </motion.div>

            {/* Join Meeting Card */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
              <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-1">Join Meeting</h2>
              <p className="text-gray-600 mb-4">Enter a meeting code to join</p>
              <form onSubmit={handleJoinMeeting} className="flex space-x-2">
                <input
                  type="text"
                  value={meetingCode}
                  onChange={(e) => setMeetingCode(e.target.value)}
                  placeholder="Enter meeting code"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <button
                  type="submit"
                  disabled={!meetingCode.trim()}
                  className="px-6 py-2 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Join
                </button>
              </form>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
              <p className="text-sm text-gray-500">Total Meetings</p>
              <p className="text-2xl font-bold text-gray-900">{recentMeetings.length}</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
              <p className="text-sm text-gray-500">Recordings</p>
              <p className="text-2xl font-bold text-gray-900">{recordings.length}</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
              <p className="text-sm text-gray-500">Current Plan</p>
              <p className="text-2xl font-bold text-blue-600">{subscription?.plan?.toUpperCase()}</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
              <p className="text-sm text-gray-500">Meeting Limit</p>
              <p className="text-2xl font-bold text-gray-900">
                {subscription?.features?.maxMeetingDuration || 40} min
              </p>
            </div>
          </div>

          {/* Recent Meetings & Recordings */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Meetings */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="p-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">Recent Meetings</h3>
              </div>
              <div className="p-4">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent"></div>
                  </div>
                ) : recentMeetings.length > 0 ? (
                  <div className="space-y-3">
                    {recentMeetings.slice(0, 5).map((meeting) => (
                      <div
                        key={meeting.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div>
                          <p className="font-medium text-gray-900">{meeting.title || 'Meeting'}</p>
                          <p className="text-sm text-gray-500">{meeting.date}</p>
                        </div>
                        <span className="text-sm text-gray-500">{meeting.duration} min</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-500">No recent meetings</p>
                    <button
                      onClick={handleNewMeeting}
                      className="mt-2 text-blue-600 hover:underline"
                    >
                      Start your first meeting
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Recordings */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Recent Recordings</h3>
                {recordings.length > 0 && (
                  <button
                    onClick={() => navigate('/recordings')}
                    className="text-sm text-blue-600 hover:underline"
                  >
                    View all
                  </button>
                )}
              </div>
              <div className="p-4">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent"></div>
                  </div>
                ) : recordings.length > 0 ? (
                  <div className="space-y-3">
                    {recordings.slice(0, 5).map((recording) => (
                      <div
                        key={recording.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                            <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{recording.name}</p>
                            <p className="text-sm text-gray-500">{recording.duration}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-500">No recordings yet</p>
                    {subscription?.features?.recording ? (
                      <p className="mt-1 text-sm text-gray-400">
                        Start a meeting and click Record
                      </p>
                    ) : (
                      <button
                        onClick={() => navigate('/pricing')}
                        className="mt-2 text-blue-600 hover:underline"
                      >
                        Upgrade to enable recording
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
