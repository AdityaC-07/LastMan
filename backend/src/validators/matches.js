import { z } from 'zod';

const sports = ['Football', 'Cricket', 'Badminton'];
const skills = ['Beginner', 'Intermediate', 'Advanced'];
const statuses = ['open', 'full', 'cancelled'];
const futureDate = z.string().datetime({ offset: true }).refine((value) => new Date(value) > new Date(), 'startTime must be in the future').transform((value) => new Date(value));

export const createMatchSchema = z.object({
  sport: z.enum(sports), title: z.string().trim().min(1).max(120), venueName: z.string().trim().min(1).max(160),
  area: z.string().trim().min(1).max(120), startTime: futureDate, totalSlots: z.number().int().min(2).max(100),
  pricePerPlayer: z.number().finite().min(0), skillLevel: z.enum(skills), description: z.string().trim().max(2000).optional().default(''),
}).strict();

export const updateMatchSchema = z.object({
  sport: z.enum(sports).optional(), title: z.string().trim().min(1).max(120).optional(), venueName: z.string().trim().min(1).max(160).optional(),
  area: z.string().trim().min(1).max(120).optional(), startTime: futureDate.optional(), totalSlots: z.number().int().min(2).max(100).optional(),
  pricePerPlayer: z.number().finite().min(0).optional(), skillLevel: z.enum(skills).optional(), description: z.string().trim().max(2000).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required');

export const matchIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid match id');
export const listMatchesSchema = z.object({ sport: z.enum(sports).optional(), area: z.string().trim().min(1).optional(), skillLevel: z.enum(skills).optional(), status: z.enum(statuses).optional(), sortBy: z.literal('soonest').optional() }).strict();
