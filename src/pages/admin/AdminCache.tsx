import { motion } from 'framer-motion';
import CacheManagement from '../../components/admin/CacheManagement';

export default function AdminCache() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="p-6"
    >
      <CacheManagement />
    </motion.div>
  );
}
