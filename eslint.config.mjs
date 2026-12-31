import github from 'eslint-plugin-github'
import jest from 'eslint-plugin-jest'

const {recommended, typescript} = github.getFlatConfigs()

export default [
  {ignores: ['dist/', 'lib/', 'coverage/', 'node_modules/', '*.js', '*.mjs']},
  recommended,
  ...[typescript].flat(),
  {
    files: ['*.ts'],
    languageOptions: {
      parserOptions: {
        projectService: {allowDefaultProject: ['*.test.ts']},
        tsconfigRootDir: import.meta.dirname
      }
    },
    // the rules of the old .eslintrc.json that still exist
    rules: {
      // action logs are English only, and TypeScript already checks imports
      'i18n-text/no-en': 'off',
      'import/no-unresolved': 'off',
      'no-console': 'off',
      'eslint-comments/no-use': 'off',
      'import/no-namespace': 'off',
      'no-unused-vars': 'off',
      camelcase: 'off',
      '@typescript-eslint/no-unused-vars': 'error',
      '@typescript-eslint/explicit-member-accessibility': [
        'error',
        {accessibility: 'no-public'}
      ],
      '@typescript-eslint/no-require-imports': 'error',
      '@typescript-eslint/array-type': 'error',
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
      '@typescript-eslint/consistent-type-assertions': 'error',
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        {allowExpressions: true}
      ],
      '@typescript-eslint/no-array-constructor': 'error',
      '@typescript-eslint/no-empty-interface': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-extraneous-class': 'error',
      '@typescript-eslint/no-for-in-array': 'error',
      '@typescript-eslint/no-inferrable-types': 'error',
      '@typescript-eslint/no-misused-new': 'error',
      '@typescript-eslint/no-namespace': 'error',
      '@typescript-eslint/no-non-null-assertion': 'warn',
      '@typescript-eslint/no-unnecessary-qualifier': 'error',
      '@typescript-eslint/no-unnecessary-type-assertion': 'error',
      '@typescript-eslint/no-useless-constructor': 'error',
      '@typescript-eslint/no-var-requires': 'error',
      '@typescript-eslint/prefer-for-of': 'warn',
      '@typescript-eslint/prefer-function-type': 'warn',
      '@typescript-eslint/prefer-includes': 'error',
      '@typescript-eslint/prefer-string-starts-ends-with': 'error',
      '@typescript-eslint/promise-function-async': 'error',
      '@typescript-eslint/require-array-sort-compare': 'error',
      '@typescript-eslint/restrict-plus-operands': 'error',
      '@typescript-eslint/unbound-method': 'error',
      'prettier/prettier': ['error', {endOfLine: 'auto'}]
    }
  },
  {files: ['*.test.ts'], ...jest.configs['flat/recommended']}
]
