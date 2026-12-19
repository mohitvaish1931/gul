// Multer storage engine that streams uploads straight to Cloudinary.
// Replaces the unmaintained multer-storage-cloudinary package, which only supports
// Cloudinary SDK v1. Uploaded files get `path` (and `secure_url`) set to the hosted URL.

export class CloudinaryStorage {
  constructor({ cloudinary, params = {} } = {}) {
    if (!cloudinary) throw new Error('`cloudinary` option required');
    this.cloudinary = cloudinary;
    this.params = params;
  }

  _handleFile(req, file, callback) {
    const upload = this.cloudinary.uploader.upload_stream(this.params, (error, result) => {
      if (error) return callback(error);
      callback(null, {
        path: result.secure_url,
        secure_url: result.secure_url,
        size: result.bytes,
        filename: result.public_id,
        resourceType: result.resource_type,
      });
    });
    file.stream.on('error', callback);
    file.stream.pipe(upload);
  }

  // Multer calls this to clean up when a later step of the request fails
  _removeFile(req, file, callback) {
    if (!file.filename) return callback(null);
    this.cloudinary.uploader.destroy(
      file.filename,
      { invalidate: true, resource_type: file.resourceType || 'image' },
      (error) => callback(error || null),
    );
  }
}
