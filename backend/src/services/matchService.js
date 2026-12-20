import mongoose from 'mongoose';
import { Match } from '../models/Match.js';

const fail = (status, message) => Object.assign(new Error(message), { status });
const populated = (query) => query.populate('hostId', 'name area').populate('participants', 'name area');

export async function createMatch(hostId, input) {
  const match = await Match.create({ ...input, hostId });
  return populated(Match.findById(match._id));
}

export async function listMatches(filters) {
  const query = {};
  if (filters.sport) query.sport = filters.sport;
  if (filters.area) query.area = new RegExp(`^${filters.area.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  if (filters.skillLevel) query.skillLevel = filters.skillLevel;
  query.status = filters.status ?? 'open';
  if (!filters.status || filters.status === 'open') query.startTime = { $gt: new Date() };
  return populated(Match.find(query).sort({ startTime: 1 }));
}

export async function getMatch(id) {
  const match = await populated(Match.findById(id));
  if (!match) throw fail(404, 'Match not found');
  return match;
}

export async function updateMatch(id, hostId, changes) {
  const match = await Match.findById(id);
  if (!match) throw fail(404, 'Match not found');
  if (!match.hostId.equals(hostId)) throw fail(403, 'Only the host can edit this match');
  if (match.status === 'cancelled') throw fail(409, 'Cancelled matches cannot be edited');
  if (changes.totalSlots !== undefined && changes.totalSlots < match.participants.length) throw fail(409, 'totalSlots cannot be less than current participants');
  Object.assign(match, changes);
  if (match.participants.length > match.totalSlots) throw fail(409, 'Participants cannot exceed totalSlots');
  await match.save();
  return getMatch(id);
}

export async function cancelMatch(id, hostId) {
  const match = await Match.findById(id);
  if (!match) throw fail(404, 'Match not found');
  if (!match.hostId.equals(hostId)) throw fail(403, 'Only the host can cancel this match');
  match.status = 'cancelled';
  await match.save();
  return getMatch(id);
}

export async function joinMatch(id, userId) {
  if (!mongoose.isValidObjectId(id)) throw fail(400, 'Invalid match id');
  const match = await Match.findById(id).select('hostId participants totalSlots status');
  if (!match) throw fail(404, 'Match not found');
  if (match.hostId.equals(userId)) throw fail(403, 'Hosts cannot join their own match');
  if (match.participants.some((participant) => participant.equals(userId))) throw fail(409, 'You have already joined this match');
  const updated = await Match.findOneAndUpdate(
    { _id: id, status: 'open', participants: { $ne: userId }, $expr: { $lt: [{ $size: '$participants' }, '$totalSlots'] } },
    { $addToSet: { participants: userId } }, { new: true },
  );
  if (updated) {
    if (updated.participants.length >= updated.totalSlots) await Match.updateOne({ _id: id, status: 'open', participants: { $size: updated.totalSlots } }, { $set: { status: 'full' } });
    return getMatch(id);
  }
  const current = await Match.findById(id).select('participants totalSlots status');
  if (!current) throw fail(404, 'Match not found');
  if (current.participants.some((participant) => participant.equals(userId))) throw fail(409, 'You have already joined this match');
  if (current.status !== 'open') throw fail(409, current.status === 'full' ? 'This match is full' : 'This match is not open');
  throw fail(409, 'This match is full');
}

export async function leaveMatch(id, userId) {
  const updated = await Match.findOneAndUpdate(
    { _id: id, participants: userId }, { $pull: { participants: userId } }, { new: true },
  );
  if (updated) {
    await Match.updateOne({ _id: id, status: 'full', $expr: { $lt: [{ $size: '$participants' }, '$totalSlots'] } }, { $set: { status: 'open' } });
    return getMatch(id);
  }
  if (!(await Match.exists({ _id: id }))) throw fail(404, 'Match not found');
  throw fail(409, 'You have not joined this match');
}
