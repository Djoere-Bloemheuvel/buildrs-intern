import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required')
    .startsWith('postgres', 'DATABASE_URL must be a valid PostgreSQL connection string')
    .regex(/^postgres(ql)?:\/\/[^:]+:[^@]+@[^\/]+\/[^?]+(\?.*)?$/, 
      'DATABASE_URL must include username, password, host and database name'),
});

let _env: z.infer<typeof envSchema> | null = null;

/**
 * Get validated environment variables
 * Throws error if SUPABASE_DATABASE_URL is missing or invalid format
 * @returns Validated environment object
 */
export const env = () => {
  if (!_env) {
    // Fail-fast validation with clear error messages
    if (!process.env.DATABASE_URL) {
      throw new Error(
        'DATABASE_URL environment variable is required but not set. ' +
        'Please set it to a valid PostgreSQL connection string.'
      );
    }
    
    try {
      _env = envSchema.parse(process.env);
    } catch (error) {
      if (error instanceof z.ZodError) {
        const issues = error.errors.map(err => `${err.path.join('.')}: ${err.message}`).join(', ');
        throw new Error(`Environment validation failed: ${issues}`);
      }
      throw error;
    }
  }
  return _env;
};