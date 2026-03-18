import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import {
  Video, Users, Shield, Zap, MessageSquare,
  Monitor, ArrowRight, Check, Play, Menu, X,
  Mic, Star, Globe
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// Animation variants for premium feel - used in features grid
const _fadeInUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
};

const _staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1
    }
  }
};

const _staggerItem = {
  initial: { opacity: 0, y: 20 },
  animate: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
  }
};

// Suppress unused variable warnings
void _fadeInUp;
void _staggerContainer;
void _staggerItem;

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const features = [
    {
      icon: Video,
      title: 'HD Video',
      description: 'Crystal clear video with up to 100 participants',
    },
    {
      icon: MessageSquare,
      title: 'Live Chat',
      description: 'Real-time messaging during meetings',
    },
    {
      icon: Monitor,
      title: 'Screen Share',
      description: 'Share your screen with one click',
    },
    {
      icon: Shield,
      title: 'Secure',
      description: 'End-to-end encryption for safety',
    },
    {
      icon: Zap,
      title: 'AI Summaries',
      description: 'Automatic meeting summaries',
    },
    {
      icon: Users,
      title: 'Collaborate',
      description: 'Real-time cursor and reactions',
    },
  ];

  const stats = [
    { label: 'Active Users', value: '50K+' },
    { label: 'Meetings/Day', value: '10K+' },
    { label: 'Countries', value: '120+' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-blue-50/30 to-white">
      {/* Navbar - Mobile Optimized */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-5 md:px-6 lg:px-8">
          <div className="flex items-center justify-between h-[60px] md:h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                <Video className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-xl text-gray-900">MeetSpace</span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-4">
              <Link
                to="/pricing"
                className="px-4 py-2.5 text-gray-600 hover:text-gray-900 font-medium transition-colors"
              >
                Pricing
              </Link>
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="px-5 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="px-4 py-2.5 text-gray-600 hover:text-gray-900 font-medium transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/signup"
                    className="px-5 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden w-11 h-11 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5 text-gray-700" />
              ) : (
                <Menu className="w-5 h-5 text-gray-700" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden bg-white border-t border-gray-100 overflow-hidden"
            >
              <div className="px-5 py-4 space-y-2">
                <Link
                  to="/pricing"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3.5 text-gray-700 hover:bg-gray-50 rounded-xl font-medium transition-colors"
                >
                  <Star className="w-5 h-5 text-gray-400" />
                  Pricing
                </Link>
                {isAuthenticated ? (
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 px-4 py-3.5 bg-blue-600 text-white rounded-xl font-semibold transition-colors"
                  >
                    Go to Dashboard
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3.5 text-gray-700 hover:bg-gray-50 rounded-xl font-medium transition-colors"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/signup"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-center gap-2 px-4 py-3.5 bg-blue-600 text-white rounded-xl font-semibold transition-colors mt-2"
                    >
                      Get Started Free
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section - Mobile First */}
      <section className="pt-8 pb-12 md:pt-16 md:pb-20 lg:pt-24 lg:pb-32 overflow-hidden">
        <div className="max-w-7xl mx-auto px-5 md:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            {/* Hero Content */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center lg:text-left"
            >
              {/* Badge */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 border border-blue-100 rounded-full mb-6"
              >
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-sm font-medium text-blue-700">Now with AI Meeting Summaries</span>
              </motion.div>

              {/* Heading - Mobile Optimized */}
              <h1 className="text-[34px] md:text-5xl lg:text-6xl font-bold text-gray-900 leading-[1.15] md:leading-tight mb-5 md:mb-6">
                Video meetings{' '}
                <span className="text-blue-600">made simple</span>
              </h1>

              {/* Subtext */}
              <p className="text-base md:text-lg lg:text-xl text-gray-600 mb-8 md:mb-10 leading-relaxed max-w-lg mx-auto lg:mx-0">
                Connect, collaborate, and create with MeetSpace. Professional video conferencing for teams of all sizes.
              </p>

              {/* CTA Buttons - Mobile Full Width */}
              <div className="flex flex-col sm:flex-row gap-3.5 md:gap-4 max-w-md mx-auto lg:mx-0">
                <Link
                  to={isAuthenticated ? '/dashboard' : '/signup'}
                  className="flex items-center justify-center gap-2 h-[52px] md:h-14 px-6 md:px-8 bg-blue-600 text-white rounded-[14px] font-semibold text-base md:text-lg hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 active:scale-[0.98]"
                >
                  Start Meeting
                  <ArrowRight className="w-5 h-5" />
                </Link>
                <Link
                  to={isAuthenticated ? '/dashboard' : '/login'}
                  className="flex items-center justify-center gap-2 h-[52px] md:h-14 px-6 md:px-8 bg-white text-gray-900 rounded-[14px] font-semibold text-base md:text-lg border-2 border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-all active:scale-[0.98]"
                >
                  Join Meeting
                </Link>
              </div>

              {/* Trust Indicators - Mobile */}
              <div className="mt-8 md:mt-12 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 md:gap-8">
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-green-500" />
                  <span className="text-gray-600 text-sm md:text-base">Free to start</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-green-500" />
                  <span className="text-gray-600 text-sm md:text-base">No credit card required</span>
                </div>
              </div>

              {/* Feature Highlights - Mobile */}
              <div className="mt-8 grid grid-cols-3 gap-3 md:hidden">
                <div className="flex flex-col items-center p-3 bg-white rounded-2xl border border-gray-100 shadow-sm">
                  <Video className="w-5 h-5 text-blue-600 mb-1.5" />
                  <span className="text-xs font-medium text-gray-700">HD Video</span>
                </div>
                <div className="flex flex-col items-center p-3 bg-white rounded-2xl border border-gray-100 shadow-sm">
                  <Mic className="w-5 h-5 text-blue-600 mb-1.5" />
                  <span className="text-xs font-medium text-gray-700">Clear Audio</span>
                </div>
                <div className="flex flex-col items-center p-3 bg-white rounded-2xl border border-gray-100 shadow-sm">
                  <Zap className="w-5 h-5 text-blue-600 mb-1.5" />
                  <span className="text-xs font-medium text-gray-700">AI Powered</span>
                </div>
              </div>
            </motion.div>

            {/* Hero Image - Desktop Only */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="relative hidden lg:block"
            >
              <div className="relative bg-gray-900 rounded-2xl overflow-hidden shadow-2xl">
                <div className="aspect-video bg-gradient-to-br from-gray-800 to-gray-900 p-4">
                  <div className="grid grid-cols-2 gap-3 h-full">
                    {[
                      { name: 'Alex', color: '#3B82F6' },
                      { name: 'Sarah', color: '#8B5CF6' },
                      { name: 'Mike', color: '#10B981' },
                      { name: 'Emma', color: '#F59E0B' },
                    ].map((user, i) => (
                      <motion.div
                        key={i}
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.5 + i * 0.1 }}
                        className="bg-gray-800 rounded-lg relative overflow-hidden"
                      >
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div
                            className="w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-semibold"
                            style={{ backgroundColor: user.color }}
                          >
                            {user.name[0]}
                          </div>
                        </div>
                        <div className="absolute bottom-2 left-2">
                          <span className="bg-black/50 backdrop-blur-sm text-white text-xs px-2 py-1 rounded">
                            {user.name}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#242424] px-4 py-3 flex items-center justify-center gap-3">
                  <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
                    <Video className="w-5 h-5 text-white" />
                  </div>
                  <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
                    <Mic className="w-5 h-5 text-white" />
                  </div>
                  <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
                    <Monitor className="w-5 h-5 text-white" />
                  </div>
                  <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
                    <Users className="w-5 h-5 text-white" />
                  </div>
                  <div className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center">
                    <Play className="w-5 h-5 text-white" />
                  </div>
                </div>
              </div>

              {/* Floating Elements */}
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="absolute -top-4 -right-4 bg-white rounded-xl shadow-lg p-3 border border-gray-100"
              >
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-sm font-medium text-gray-700">Live</span>
                </div>
              </motion.div>

              <motion.div
                animate={{ y: [0, 10, 0] }}
                transition={{ duration: 3, repeat: Infinity, delay: 1 }}
                className="absolute -bottom-4 -left-4 bg-white rounded-xl shadow-lg p-4 border border-gray-100"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <Zap className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">AI Summary</p>
                    <p className="text-xs text-gray-500">Ready in seconds</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>

            {/* Mobile Hero Preview */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="lg:hidden mt-4"
            >
              <div className="relative bg-gray-900 rounded-2xl overflow-hidden shadow-xl mx-auto max-w-[320px]">
                <div className="aspect-[4/3] bg-gradient-to-br from-gray-800 to-gray-900 p-3">
                  <div className="grid grid-cols-2 gap-2 h-full">
                    {[
                      { name: 'Alex', color: '#3B82F6' },
                      { name: 'Sarah', color: '#8B5CF6' },
                      { name: 'Mike', color: '#10B981' },
                      { name: 'Emma', color: '#F59E0B' },
                    ].map((user, i) => (
                      <div
                        key={i}
                        className="bg-gray-800 rounded-lg relative overflow-hidden"
                      >
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div
                            className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-semibold"
                            style={{ backgroundColor: user.color }}
                          >
                            {user.name[0]}
                          </div>
                        </div>
                        <div className="absolute bottom-1.5 left-1.5">
                          <span className="bg-black/50 backdrop-blur-sm text-white text-[10px] px-1.5 py-0.5 rounded">
                            {user.name}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#242424] px-3 py-2.5 flex items-center justify-center gap-2">
                  {[Video, Mic, Monitor, Users].map((Icon, i) => (
                    <div key={i} className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center">
                      <Icon className="w-4 h-4 text-white" />
                    </div>
                  ))}
                  <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center">
                    <Play className="w-4 h-4 text-white" />
                  </div>
                </div>

                {/* Mobile Live Badge */}
                <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm rounded-full px-2.5 py-1 flex items-center gap-1.5 shadow-lg">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-[10px] font-semibold text-gray-700">LIVE</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats Section - Mobile Friendly */}
      <section className="py-10 md:py-16 border-y border-gray-100 bg-white">
        <div className="max-w-7xl mx-auto px-5 md:px-6 lg:px-8">
          <div className="grid grid-cols-3 gap-4 md:gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="text-center"
              >
                <div className="text-2xl md:text-4xl font-bold text-gray-900 mb-1">{stat.value}</div>
                <div className="text-xs md:text-sm text-gray-500">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section - Mobile Grid */}
      <section className="py-12 md:py-20 bg-[#f8f9fb]">
        <div className="max-w-7xl mx-auto px-5 md:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-10 md:mb-16"
          >
            <h2 className="text-2xl md:text-4xl font-bold text-gray-900 mb-3 md:mb-4">
              Everything you need
            </h2>
            <p className="text-base md:text-xl text-gray-600 max-w-2xl mx-auto">
              Powerful features for productive meetings
            </p>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-6 lg:gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05 }}
                className="bg-white p-5 md:p-8 rounded-2xl border border-gray-100 hover:border-blue-200 hover:shadow-lg transition-all group"
              >
                <div className="w-11 h-11 md:w-14 md:h-14 bg-blue-50 group-hover:bg-blue-100 rounded-xl flex items-center justify-center mb-4 md:mb-6 transition-colors">
                  <feature.icon className="w-5 h-5 md:w-7 md:h-7 text-blue-600" />
                </div>
                <h3 className="text-base md:text-xl font-semibold text-gray-900 mb-1.5 md:mb-3">
                  {feature.title}
                </h3>
                <p className="text-sm md:text-base text-gray-600 leading-relaxed line-clamp-2 md:line-clamp-none">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works - Mobile */}
      <section className="py-12 md:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-5 md:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-10 md:mb-16"
          >
            <h2 className="text-2xl md:text-4xl font-bold text-gray-900 mb-3 md:mb-4">
              Start in seconds
            </h2>
            <p className="text-base md:text-xl text-gray-600">
              Three simple steps to your first meeting
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 md:gap-8 max-w-4xl mx-auto">
            {[
              { step: '1', title: 'Sign Up', desc: 'Create your free account', icon: Users },
              { step: '2', title: 'Start Meeting', desc: 'Click to create a room', icon: Video },
              { step: '3', title: 'Invite', desc: 'Share link with others', icon: Globe },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="relative flex items-start gap-4 md:flex-col md:items-center md:text-center"
              >
                <div className="flex-shrink-0 w-12 h-12 md:w-16 md:h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white text-xl md:text-2xl font-bold shadow-lg shadow-blue-500/25">
                  {item.step}
                </div>
                <div className="flex-1 md:mt-4">
                  <h3 className="text-lg md:text-xl font-semibold text-gray-900 mb-1">{item.title}</h3>
                  <p className="text-sm md:text-base text-gray-600">{item.desc}</p>
                </div>
                {index < 2 && (
                  <div className="hidden md:block absolute top-8 left-[60%] w-[80%] border-t-2 border-dashed border-gray-200" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section - Mobile */}
      <section className="py-12 md:py-20 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700">
        <div className="max-w-4xl mx-auto px-5 md:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-2xl md:text-4xl font-bold text-white mb-4 md:mb-6">
              Ready to transform your meetings?
            </h2>
            <p className="text-base md:text-xl text-blue-100 mb-8">
              Join thousands of teams using MeetSpace
            </p>
            <Link
              to={isAuthenticated ? '/dashboard' : '/signup'}
              className="inline-flex items-center gap-2 h-[52px] md:h-14 px-8 bg-white text-blue-600 rounded-[14px] font-semibold text-base md:text-lg hover:bg-gray-50 transition-all shadow-xl active:scale-[0.98]"
            >
              Get Started Free
              <ArrowRight className="w-5 h-5" />
            </Link>
            <p className="mt-4 text-blue-200 text-sm">
              No credit card required • Free forever plan
            </p>
          </motion.div>
        </div>
      </section>

      {/* Footer - Mobile */}
      <footer className="bg-gray-900 text-gray-400 py-10 md:py-12">
        <div className="max-w-7xl mx-auto px-5 md:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Video className="w-4 h-4 text-white" />
              </div>
              <span className="font-semibold text-white">MeetSpace</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-6 md:gap-8 text-sm">
              <Link to="/pricing" className="hover:text-white transition-colors">
                Pricing
              </Link>
              <Link to="/login" className="hover:text-white transition-colors">
                Sign In
              </Link>
              <span className="hidden md:inline">|</span>
              <p className="w-full md:w-auto text-center">
                © {new Date().getFullYear()} MeetSpace
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky CTA */}
      <div className="fixed bottom-0 left-0 right-0 md:hidden bg-white border-t border-gray-200 px-5 py-3 z-40 safe-bottom">
        <Link
          to={isAuthenticated ? '/dashboard' : '/signup'}
          className="flex items-center justify-center gap-2 w-full h-12 bg-blue-600 text-white rounded-xl font-semibold shadow-lg active:scale-[0.98] transition-transform"
        >
          Start Free Meeting
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Spacer for sticky CTA */}
      <div className="h-[72px] md:hidden" />
    </div>
  );
}
