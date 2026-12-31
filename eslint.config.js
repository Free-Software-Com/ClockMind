import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'app.html', 'cm-*.js', 'server.js'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
