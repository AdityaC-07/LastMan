export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) return next(Object.assign(new Error('Request validation failed'), { status: 400, details: result.error.issues }));
  req.body = result.data;
  next();
};
