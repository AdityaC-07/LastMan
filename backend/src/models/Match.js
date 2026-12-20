import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema({
  hostId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  sport: { type: String, enum: ['Football', 'Cricket', 'Badminton'], required: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  venueName: { type: String, required: true, trim: true, maxlength: 160 },
  area: { type: String, required: true, trim: true, maxlength: 120, index: true },
  startTime: { type: Date, required: true, index: true },
  totalSlots: { type: Number, required: true, min: 2, max: 100 },
  pricePerPlayer: { type: Number, required: true, min: 0 },
  skillLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], required: true },
  description: { type: String, default: '', maxlength: 2000 },
  status: { type: String, enum: ['open', 'full', 'cancelled'], default: 'open', index: true },
  participants: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], default: [] },
}, { timestamps: true });

matchSchema.path('participants').validate(function (participants) {
  return participants.length <= this.totalSlots;
}, 'Participants cannot exceed totalSlots');

export const Match = mongoose.model('Match', matchSchema);
