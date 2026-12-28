import Joi from 'joi';

export const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  confirmPassword: Joi.string()
    .valid(Joi.ref('password'))
    .required()
    .messages({ 'any.only': 'Passwords do not match' }),
  name: Joi.string().optional().allow(''),
});

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

export const googleSchema = Joi.object({
  code: Joi.string().optional(),
  state: Joi.string().optional(),
  codeVerifier: Joi.string().optional(),
  accessToken: Joi.string().optional(),
}).or('code', 'accessToken');

export const googleInitSchema = Joi.object({});

export const googleInfoSchema = Joi.object({
  code: Joi.string().required(),
  state: Joi.string().required(),
  codeVerifier: Joi.string().optional(),
});

export const githubInitSchema = Joi.object({});

export const githubSchema = Joi.object({
  code: Joi.string().optional(),
  state: Joi.string().optional(),
  codeVerifier: Joi.string().optional(),
  accessToken: Joi.string().optional(),
}).or('code', 'accessToken');

export const githubInfoSchema = Joi.object({
  code: Joi.string().required(),
  state: Joi.string().required(),
  codeVerifier: Joi.string().optional(),
});
