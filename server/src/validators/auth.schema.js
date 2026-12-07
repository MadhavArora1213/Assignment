import { z } from 'zod';

/** Registration payload. Password needs a letter + a number. */
export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    email: z.email('Enter a valid email address').toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72)
      .refine((v) => /[a-zA-Z]/.test(v) && /\d/.test(v), {
        message: 'Password must contain at least one letter and one number',
      }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export const loginSchema = z.object({
  email: z.email('Enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});
