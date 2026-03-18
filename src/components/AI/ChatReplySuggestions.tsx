import { motion, AnimatePresence } from 'framer-motion';

interface ChatReplySuggestionsProps {
  replies: string[];
  onSelect: (reply: string) => void;
  onDismiss: () => void;
  isLoading?: boolean;
}

export function ChatReplySuggestions({
  replies,
  onSelect,
  onDismiss,
  isLoading = false
}: ChatReplySuggestionsProps) {
  if (replies.length === 0 && !isLoading) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      className="flex items-center gap-2 px-3 py-2 bg-gray-50 border-t border-gray-200"
    >
      {/* AI Badge */}
      <div className="flex items-center gap-1 text-xs text-blue-600">
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
        </svg>
        <span className="font-medium">AI</span>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-gray-500">Generating replies...</span>
        </div>
      ) : (
        <>
          {/* Reply Buttons */}
          <div className="flex flex-wrap gap-2">
            <AnimatePresence>
              {replies.map((reply, index) => (
                <motion.button
                  key={reply}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onSelect(reply)}
                  className="px-3 py-1.5 bg-white border border-gray-200 rounded-full text-xs text-gray-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors shadow-sm"
                >
                  {reply}
                </motion.button>
              ))}
            </AnimatePresence>
          </div>

          {/* Dismiss Button */}
          <button
            onClick={onDismiss}
            className="ml-auto p-1 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </>
      )}
    </motion.div>
  );
}

export default ChatReplySuggestions;
