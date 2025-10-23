import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-plugin-prettier';
import boundaries from 'eslint-plugin-boundaries';

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: {
      prettier,
      boundaries,
    },
    rules: {
      'prettier/prettier': 'warn',
      '@typescript-eslint/no-unused-vars': 'warn',
      
      // Module boundary enforcement for business modules
      'boundaries/no-unknown': 'error',
      'boundaries/no-ignored': 'error', 
      'boundaries/element-types': [
        'error',
        {
          default: 'disallow',
          rules: [
            // Shared packages can be imported by anyone
            {
              from: ['*'],
              allow: ['packages'],
            },
            // Core frontend (layouts, contexts, services) can be used by modules
            {
              from: ['modules'],
              allow: ['packages', 'core-frontend', ['modules', { type: 'same' }]],
            },
            // Individual modules can only import from packages, core, and themselves
            {
              from: [['modules', { type: 'database' }]],
              allow: ['packages', 'core-frontend', ['modules', { type: 'database' }]],
            },
            {
              from: [['modules', { type: 'lead-engine' }]],
              allow: ['packages', 'core-frontend', ['modules', { type: 'lead-engine' }]],
            },
            {
              from: [['modules', { type: 'sales-engine' }]],
              allow: ['packages', 'core-frontend', ['modules', { type: 'sales-engine' }]],
            },
            {
              from: [['modules', { type: 'automations' }]],
              allow: ['packages', 'core-frontend', ['modules', { type: 'automations' }]],
            },
            {
              from: [['modules', { type: 'propositions' }]],
              allow: ['packages', 'core-frontend', ['modules', { type: 'propositions' }]],
            },
            // Core frontend can import from packages only
            {
              from: ['core-frontend'],
              allow: ['packages'],
            },
          ],
        },
      ],
    },
    settings: {
      'boundaries/elements': [
        {
          type: 'packages',
          pattern: 'packages/*/**',
        },
        // Core frontend infrastructure (contexts, services, layouts)
        {
          type: 'core-frontend',
          pattern: [
            'apps/frontend/src/contexts/**',
            'apps/frontend/src/services/**', 
            'apps/frontend/src/layouts/**',
            'apps/frontend/src/hooks/**',
            'apps/frontend/src/components/**',
            'apps/frontend/src/utils/**',
          ],
        },
        // Business modules with specific boundaries
        {
          type: ['modules', 'database'],
          pattern: 'apps/frontend/src/modules/database/**',
        },
        {
          type: ['modules', 'lead-engine'],
          pattern: 'apps/frontend/src/modules/lead-engine/**',
        },
        {
          type: ['modules', 'sales-engine'],
          pattern: 'apps/frontend/src/modules/sales-engine/**',
        },
        {
          type: ['modules', 'automations'],
          pattern: 'apps/frontend/src/modules/automations/**',
        },
        {
          type: ['modules', 'propositions'],
          pattern: 'apps/frontend/src/modules/propositions/**',
        },
        {
          type: ['modules', 'marketing-engine'],
          pattern: 'apps/frontend/src/modules/marketing-engine/**',
        },
      ],
    },
    ignores: ['dist', 'build', 'node_modules'],
  }
);
