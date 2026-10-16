import baseConfig from '../../eslint.config.mjs';

export default [
  ...baseConfig,
  {
    files: ['**/*.ts', '**/*.js'],
    rules: {
      /*
       * The site draws templates only as static HTML, at build time, through
       * `@resumekit/static`; the React library never reaches it.
       */
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@resumekit/react',
              message:
                'Marketing renders templates through @resumekit/static only.',
            },
          ],
          patterns: [
            {
              regex: '^@resumekit/react/',
              message:
                'Marketing renders templates through @resumekit/static only.',
            },
          ],
        },
      ],
    },
  },
];
