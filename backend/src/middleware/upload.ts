import multer from 'multer';
import { ApiError } from '../utils/apiError';

// Store files in memory so we can validate magic bytes before committing to disk
const storage = multer.memoryStorage();

export const uploadPdf = multer({
  storage,
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB limit
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    // Basic MIME check; full magic bytes signature is verified in storageService
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'Invalid file type: Only PDF documents (.pdf) are permitted'));
    }
  },
});

