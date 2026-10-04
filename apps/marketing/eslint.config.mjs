import baseConfig from '../../eslint.config.mjs';

export default [
  ...baseConfig,
  {
    files: ['**/*.ts', '**/*.js'],
    rules: {
      /* The site may use the template library only through its static renderer. */
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@cvgs/resume-templates',
              message:
                'Marketing may import only @cvgs/resume-templates/static.',
            },
          ],
          patterns: [
            {
              regex: '^@cvgs/resume-templates/(?!static$)',
              message:
                'Marketing may import only @cvgs/resume-templates/static.',
            },
          ],
        },
      ],
    },
  },
];
