const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    // unique: one review per booking, enforced by the database.
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    senior: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    caregiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true },
);

/** Recalculate and store a caregiver's average rating (called after each new review). */
reviewSchema.statics.updateCaregiverRating = async function updateCaregiverRating(caregiverId) {
  const [stats] = await this.aggregate([
    { $match: { caregiver: caregiverId } },
    { $group: { _id: '$caregiver', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await mongoose.model('User').updateOne(
    { _id: caregiverId },
    {
      'caregiver.ratingAverage': stats ? Math.round(stats.avg * 10) / 10 : 0,
      'caregiver.ratingCount': stats ? stats.count : 0,
    },
  );
};

module.exports = mongoose.model('Review', reviewSchema);
