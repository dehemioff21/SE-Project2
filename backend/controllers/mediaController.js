const MediaItem = require('../models/MediaItem');

// Create media item (admin only)
exports.createMediaItem = async (req, res) => {
  try {
    const { title, description, uploadDate, files } = req.body;
    if(!title || !files || !Array.isArray(files) || files.length === 0){
      return res.status(400).json({ success:false, message:'Title and at least one file are required.' });
    }
    const payloadFiles = files.map(f => ({
      filename: f.filename || 'file',
      url: f.url,
      mimeType: f.mimeType || '',
      size: f.size || 0,
      kind: f.kind || (f.mimeType && f.mimeType.startsWith('video') ? 'video':'image'),
      folderPath: f.folderPath || null
    }));

    const item = await MediaItem.create({
      title,
      description: description || '',
      uploadDate: uploadDate ? new Date(uploadDate) : new Date(),
      files: payloadFiles,
      createdBy: req.user.userId
    });

    res.status(201).json({ success:true, data:item });
  } catch (err) {
    console.error('createMediaItem error', err);
    res.status(500).json({ success:false, message:'Server error creating media item' });
  }
};

// List media items (public/admin)
exports.listMediaItems = async (req,res) => {
  try {
    const items = await MediaItem.find().sort({ createdAt:-1 }).select('title description uploadDate files createdAt');
    res.json({ success:true, data:items });
  } catch (err) {
    console.error('listMediaItems error', err);
    res.status(500).json({ success:false, message:'Server error listing media items' });
  }
};

// Get single media item details
exports.getMediaItem = async (req,res) => {
  try {
    const item = await MediaItem.findById(req.params.id);
    if(!item) return res.status(404).json({ success:false, message:'Media item not found'});
    res.json({ success:true, data:item });
  } catch (err) {
    console.error('getMediaItem error', err);
    res.status(500).json({ success:false, message:'Server error retrieving media item' });
  }
};

// Delete media item (admin)
exports.deleteMediaItem = async (req,res) => {
  try {
    const item = await MediaItem.findById(req.params.id);
    if(!item) return res.status(404).json({ success:false, message:'Media item not found'});
    await item.deleteOne();
    res.json({ success:true, message:'Deleted'});
  } catch (err) {
    console.error('deleteMediaItem error', err);
    res.status(500).json({ success:false, message:'Server error deleting media item' });
  }
};

// Update media item (admin)
exports.updateMediaItem = async (req,res) => {
  try {
    const { title, description, uploadDate } = req.body;
    const item = await MediaItem.findById(req.params.id);
    if(!item) return res.status(404).json({ success:false, message:'Media item not found'});
    
    // Update fields if provided
    if(title !== undefined) item.title = title;
    if(description !== undefined) item.description = description;
    if(uploadDate !== undefined) item.uploadDate = new Date(uploadDate);
    
    await item.save();
    res.json({ success:true, message:'Media item updated successfully', data: item });
  } catch (err) {
    console.error('updateMediaItem error', err);
    res.status(500).json({ success:false, message:'Server error updating media item' });
  }
};

// Delete individual file from media item (admin)
exports.deleteFileFromMediaItem = async (req,res) => {
  try {
    const { mediaId, fileIndex } = req.params;
    const item = await MediaItem.findById(mediaId);
    if(!item) return res.status(404).json({ success:false, message:'Media item not found'});
    
    const fileIndexNum = parseInt(fileIndex);
    if(isNaN(fileIndexNum) || fileIndexNum < 0 || fileIndexNum >= item.files.length) {
      return res.status(400).json({ success:false, message:'Invalid file index'});
    }
    
    // Remove the file from the array
    item.files.splice(fileIndexNum, 1);
    
    // If no files left, delete the entire media item
    if(item.files.length === 0) {
      await item.deleteOne();
      return res.json({ success:true, message:'File deleted. Media item removed as it has no files left.'});
    }
    
    // Save the updated item
    await item.save();
    res.json({ success:true, message:'File deleted successfully', data: item });
  } catch (err) {
    console.error('deleteFileFromMediaItem error', err);
    res.status(500).json({ success:false, message:'Server error deleting file' });
  }
};
