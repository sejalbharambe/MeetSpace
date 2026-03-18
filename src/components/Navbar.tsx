import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  return (
    <motion.nav
      initial={{ y: -10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="h-16 bg-white border-b border-[#e4e4e7] px-6 flex items-center justify-between sticky top-0 z-50"
    >
      <Link to="/" className="flex items-center gap-2">
        <div className="w-8 h-8 bg-[#0B5CFF] rounded-lg flex items-center justify-center">
          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        </div>
        <span className="text-lg font-semibold text-[#1f1f1f]">MeetSpace</span>
      </Link>

      <div className="flex items-center gap-3">
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg hover:bg-[#f4f5f7] transition-colors"
        >
          {theme === 'light' ? (
            <svg className="w-5 h-5 text-[#6b7280]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          ) : (
            <svg className="w-5 h-5 text-[#6b7280]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          )}
        </button>

        {user ? (
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="px-4 py-2 text-sm font-medium text-[#1f1f1f] hover:bg-[#f4f5f7] rounded-lg transition-colors"
            >
              Dashboard
            </Link>
            <Link
              to="/recordings"
              className="px-4 py-2 text-sm font-medium text-[#1f1f1f] hover:bg-[#f4f5f7] rounded-lg transition-colors"
            >
              Recordings
            </Link>
            <Link
              to="/pricing"
              className="px-4 py-2 text-sm font-medium text-[#1f1f1f] hover:bg-[#f4f5f7] rounded-lg transition-colors"
            >
              Pricing
            </Link>
            <div className="flex items-center gap-2 pl-3 border-l border-[#e4e4e7]">
              <div className="w-8 h-8 rounded-full bg-[#0B5CFF] flex items-center justify-center text-white text-sm font-medium">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="text-sm text-[#6b7280] hover:text-[#1f1f1f] transition-colors"
              >
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Link
              to="/pricing"
              className="px-4 py-2 text-sm font-medium text-[#1f1f1f] hover:bg-[#f4f5f7] rounded-lg transition-colors"
            >
              Pricing
            </Link>
            <button
              onClick={() => navigate('/login')}
              className="btn-secondary"
            >
              Join Meeting
            </button>
            <button
              onClick={() => navigate('/signup')}
              className="btn-primary"
            >
              Host Meeting
            </button>
          </div>
        )}
      </div>
    </motion.nav>
  );
}
