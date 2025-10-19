const mongoose = require('mongoose');

const mediaItemSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  uploadDate: { type: Date, default: Date.now },
  // Each file stored as { url (local path or base64), type: 'image'|'video', filename }
  files: [
    {
      filename: String,
      url: String, // for simplicity storing as base64 or /uploads path
      mimeType: String,
      size: Number,
      kind: { type: String, enum: ['image', 'video', 'other'], default: 'image' },
      folderPath: String // stores the folder path for folder uploads
    }
  ],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

module.exports = mongoose.model('MediaItem', mediaItemSchema);
