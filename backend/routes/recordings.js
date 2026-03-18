const express = require('express');
const router = express.Router();
const multer = require('multer');
const recordingController = require('../controllers/recordingController');
const { auth } = require('../middleware/auth');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/recordings/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('video/') || file.mimetype.startsWith('audio/')) {
      cb(null, true);
    } else {
      cb(new Error('Only video/audio files are allowed'), false);
    }
  }
});

// All routes require authentication
router.use(auth);

// Recording CRUD
router.post('/upload', upload.single('recording'), recordingController.uploadRecording);
router.get('/', recordingController.getUserRecordings);
router.get('/:id', recordingController.getRecording);
router.delete('/:id', recordingController.deleteRecording);

// Sharing
router.post('/:id/share', recordingController.shareRecording);
router.get('/shared/:shareToken', recordingController.getSharedRecording);

module.exports = router;
