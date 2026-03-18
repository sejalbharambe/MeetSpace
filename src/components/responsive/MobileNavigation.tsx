import { memo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, Video, Film, User } from 'lucide-react';
import { useResponsive } from '../../hooks/useResponsive';

interface NavItem {
  path: string;
  icon: typeof Home;
  label: string;
}

const navItems: NavItem[] = [
  { path: '/dashboard', icon: Home, label: 'Home' },
  { path: '/meeting/new', icon: Video, label: 'Meeting' },
  { path: '/recordings', icon: Film, label: 'Recordings' },
  { path: '/profile', icon: User, label: 'Profile' },
];

export function MobileNavigation() {
  const { isMobile } = useResponsive();
  const location = useLocation();

  // Don't show in meeting room
  if (location.pathname.includes('/meeting/') && !location.pathname.includes('/new')) {
    return null;
  }

  // Only show on mobile
  if (!isMobile) {
    return null;
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-40 safe-area-bottom">
      <div className="flex items-center justify-around h-16">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className="flex flex-col items-center justify-center w-full h-full relative"
            >
              {isActive && (
                <motion.div
                  layoutId="bottomNavIndicator"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-blue-500 rounded-full"
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
              <Icon
                size={22}
                className={`transition-colors ${
                  isActive ? 'text-blue-500' : 'text-gray-500'
                }`}
              />
              <span
                className={`text-[10px] mt-1 font-medium transition-colors ${
                  isActive ? 'text-blue-500' : 'text-gray-500'
                }`}
              >
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

// Floating Action Button for mobile
export function MobileFAB({
  onClick,
  icon: Icon = Video,
  label = 'New Meeting',
}: {
  onClick: () => void;
  icon?: typeof Video;
  label?: string;
}) {
  const { isMobile } = useResponsive();

  if (!isMobile) return null;

  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className="fixed bottom-20 right-4 w-14 h-14 bg-blue-500 rounded-full shadow-lg shadow-blue-500/30 flex items-center justify-center text-white z-30"
      aria-label={label}
    >
      <Icon size={24} />
    </motion.button>
  );
}

export default memo(MobileNavigation);
