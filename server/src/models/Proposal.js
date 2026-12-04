const mongoose = require('mongoose');

const proposalSchema = new mongoose.Schema(
  {
    helpRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HelpRequest',
      required: true,
      index: true,
    },
    caregiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    hourlyRate: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
  },
  { timestamps: true },
);

// A caregiver can only send one proposal per request.
proposalSchema.index({ helpRequest: 1, caregiver: 1 }, { unique: true });

module.exports = mongoose.model('Proposal', proposalSchema);
