import { z } from 'zod';

const schema = z.object({
  // Frontend
  VITE_CLERK_PUBLISHABLE_KEY: z.string().optional(),
  // Backend
  PORT: z.coerce.number().optional(),
  CLERK_PUBLISHABLE_KEY: z.string().optional(),
  CLERK_SECRET_KEY: z.string().optional(),
  DATABASE_URL: z.string().url().optional(),
  POLAR_WEBHOOK_SECRET: z.string().optional(),
});

export const env = schema.parse(process.env);

