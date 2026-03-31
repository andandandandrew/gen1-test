# Init Phase 2 — Scaffold: Web Storybook Configuration

This file is read by `phase-2-scaffold.md` for web-only or dual-platform Storybook configuration (§2.7).

---

### Web/Dual-Platform Storybook Config

Generate `.storybook/main.ts`:
```typescript
import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs'],
  framework: '@storybook/react-vite',
  // [If DUAL_PLATFORM: uncomment viteFinal block below]
  // viteFinal: async (config) => {
  //   config.resolve = config.resolve || {};
  //   config.resolve.alias = {
  //     ...config.resolve.alias,
  //     'react-native': 'react-native-web',
  //   };
  //   return config;
  // },
};

export default config;
```

For dual-platform projects: uncomment the `viteFinal` block above (the `react-native` → `react-native-web` alias is required for native component stories to render in the browser).

Generate `.storybook/preview.ts`:
```typescript
import type { Preview } from '@storybook/react';
// Import entry CSS for token availability
import '../src/index.css';

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;
```

Generate `.storybook/preview-head.html`:
```html
<!-- Google Fonts — populated by Phase 4 font detection -->
<!-- <link rel="preconnect" href="https://fonts.googleapis.com"> -->
<!-- <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin> -->
```
