import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

const profile = (user) => ({ id: user._id.toString(), name: user.name, email: user.email, preferredSports: user.preferredSports, area: user.area, createdAt: user.createdAt, updatedAt: user.updatedAt });
const tokenFor = (user) => jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN ?? '7d' });

export async function register(input) {
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({ name: input.name, email: input.email, passwordHash, preferredSports: input.preferredSports, area: input.area });
  return { user: profile(user), token: tokenFor(user) };
}
export async function login(input) {
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) throw Object.assign(new Error('Invalid email or password'), { status: 401 });
  return { user: profile(user), token: tokenFor(user) };
}
export async function getProfile(id) {
  const user = await User.findById(id);
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });
  return profile(user);
}
