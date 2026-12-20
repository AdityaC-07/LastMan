import * as matchService from '../services/matchService.js';
import { emitMatchEvent } from '../sockets/matchSockets.js';

export const create = async (req, res) => res.status(201).json({ match: await matchService.createMatch(req.auth.sub, req.body) });
export const list = async (req, res) => res.json({ matches: await matchService.listMatches(req.validatedQuery) });
export const get = async (req, res) => res.json({ match: await matchService.getMatch(req.params.id) });
export const update = async (req, res) => {
  const match = await matchService.updateMatch(req.params.id, req.auth.sub, req.body);
  emitMatchEvent(req.app.get('io'), 'match:updated', match);
  res.json({ match });
};
export const cancel = async (req, res) => {
  const match = await matchService.cancelMatch(req.params.id, req.auth.sub);
  emitMatchEvent(req.app.get('io'), 'match:cancelled', match);
  res.json({ match });
};
export const join = async (req, res) => {
  const match = await matchService.joinMatch(req.params.id, req.auth.sub);
  emitMatchEvent(req.app.get('io'), 'participant:joined', match);
  res.json({ match });
};
export const leave = async (req, res) => {
  const match = await matchService.leaveMatch(req.params.id, req.auth.sub);
  emitMatchEvent(req.app.get('io'), 'participant:left', match);
  res.json({ match });
};
