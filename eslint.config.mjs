import js from '@eslint/js';
import tseslint from 'typescript-eslint';
export default tseslint.config(
  {ignores: ['node_modules/**','android/**','.agents/**']},
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {files:['**/*.js','scripts/*.mjs'],languageOptions:{globals:{module:'readonly',require:'readonly',__dirname:'readonly',process:'readonly'}},rules:{'@typescript-eslint/no-require-imports':'off'}},
);
