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
              name: '@resumekit/react',
              message: 'Marketing may import only @resumekit/react/static.',
            },
          ],
          patterns: [
            {
              regex: '^@resumekit/react/(?!static$)',
              message: 'Marketing may import only @resumekit/react/static.',
            },
          ],
        },
      ],
    },
  },
];
