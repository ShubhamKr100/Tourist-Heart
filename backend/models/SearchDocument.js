const mongoose = require('mongoose');

const searchDocumentSchema = new mongoose.Schema({
  text: { type: String, required: true },
  embedding: { type: [Number], default: undefined },
  hostId: { type: mongoose.Schema.Types.ObjectId, ref: 'HostProfile', required: true, index: true },
  sourceType: { type: String, enum: ['listing', 'menu', 'house_rules', 'review'], required: true, index: true },
  sourceRecordId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  filterMetadata: {
    city: String,
    mealAvailable: Boolean,
    stayAvailable: Boolean,
    mealPrice: Number,
    stayPrice: Number,
    maxGuests: Number,
    isPublic: { type: Boolean, default: true },
  },
}, { timestamps: true });

searchDocumentSchema.index({ text: 'text' });
searchDocumentSchema.index({ hostId: 1, sourceType: 1, sourceRecordId: 1 }, { unique: true });

module.exports = mongoose.model('SearchDocument', searchDocumentSchema);
