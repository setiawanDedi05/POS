export default {
  '*.{js,cjs,mjs,ts,tsx}': ['eslint --fix --max-warnings=0', 'prettier --write'],
  '*.json': 'prettier --write',
  // Run last, while lint-staged still hides unstaged changes.
  '*.{js,cjs,mjs,ts,tsx,json}': () => 'npm run typecheck',
};
