import { motion } from 'framer-motion';
import { X, Sun, Moon, Volume2, Video, Mic } from 'lucide-react';
import { useState, useEffect } from 'react';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  onNameChange: (name: string) => void;
}

export default function SettingsPanel({ isOpen, onClose, userName, onNameChange }: SettingsPanelProps) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [name, setName] = useState(userName);
  const [audioInput, setAudioInput] = useState('default');
  const [audioOutput, setAudioOutput] = useState('default');
  const [videoInput, setVideoInput] = useState('default');

  useEffect(() => {
    const savedTheme = localStorage.getItem('meetspace-theme') as 'light' | 'dark' | null;
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    }
  }, []);

  const handleThemeChange = (newTheme: 'light' | 'dark') => {
    setTheme(newTheme);
    localStorage.setItem('meetspace-theme', newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };

  const handleSaveName = () => {
    onNameChange(name);
    const user = sessionStorage.getItem('meetspace-demo-user');
    if (user) {
      const parsed = JSON.parse(user);
      parsed.name = name;
      sessionStorage.setItem('meetspace-demo-user', JSON.stringify(parsed));
    }
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Settings</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Theme */}
        <div className="mb-6">
          <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
            {theme === 'light' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            Appearance
          </h3>
          <div className="flex gap-3">
            <button
              onClick={() => handleThemeChange('light')}
              className={`flex-1 p-4 rounded-lg border-2 transition-all ${
                theme === 'light'
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Sun className="w-6 h-6 mx-auto mb-2 text-yellow-500" />
              <span className="text-sm font-medium">Light</span>
            </button>
            <button
              onClick={() => handleThemeChange('dark')}
              className={`flex-1 p-4 rounded-lg border-2 transition-all ${
                theme === 'dark'
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Moon className="w-6 h-6 mx-auto mb-2 text-gray-700" />
              <span className="text-sm font-medium">Dark</span>
            </button>
          </div>
        </div>

        {/* Display Name */}
        <div className="mb-6">
          <h3 className="text-sm font-medium text-gray-700 mb-3">Display Name</h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
            <button
              onClick={handleSaveName}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Save
            </button>
          </div>
        </div>

        {/* Audio Settings */}
        <div className="mb-6">
          <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
            <Mic className="w-4 h-4" />
            Microphone
          </h3>
          <select
            value={audioInput}
            onChange={(e) => setAudioInput(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          >
            <option value="default">Default - Built-in Microphone</option>
            <option value="external">External Microphone</option>
            <option value="headset">Headset Microphone</option>
          </select>
        </div>

        {/* Speaker Settings */}
        <div className="mb-6">
          <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
            <Volume2 className="w-4 h-4" />
            Speaker
          </h3>
          <select
            value={audioOutput}
            onChange={(e) => setAudioOutput(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          >
            <option value="default">Default - Built-in Speakers</option>
            <option value="external">External Speakers</option>
            <option value="headphones">Headphones</option>
          </select>
        </div>

        {/* Video Settings */}
        <div className="mb-6">
          <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
            <Video className="w-4 h-4" />
            Camera
          </h3>
          <select
            value={videoInput}
            onChange={(e) => setVideoInput(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          >
            <option value="default">Default - FaceTime HD Camera</option>
            <option value="external">External Webcam</option>
            <option value="virtual">Virtual Camera</option>
          </select>
        </div>

        {/* Keyboard Shortcuts */}
        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-700 mb-3">Keyboard Shortcuts</h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Toggle Mute</span>
              <kbd className="px-2 py-1 bg-gray-200 rounded text-xs">M</kbd>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Toggle Video</span>
              <kbd className="px-2 py-1 bg-gray-200 rounded text-xs">V</kbd>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Reactions</span>
              <kbd className="px-2 py-1 bg-gray-200 rounded text-xs">R</kbd>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Chat</span>
              <kbd className="px-2 py-1 bg-gray-200 rounded text-xs">C</kbd>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
