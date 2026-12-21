const config = require('@modusoperandi/eslint-config');
module.exports = [
  ...config.getFlatConfig({
    appPrefix: 'licit',
    strict: false,
    header: config.header.mit,
  }),
  {
    // The demo app under projects/ is an application, not library code —
    // its dependencies live in the workspace root's devDependencies.
    files: ['projects/**/*.ts'],
    rules: {
      'import/no-extraneous-dependencies': [
        'error',
        { devDependencies: ['projects/**/*.ts'] },
      ],
    },
  },
];
