// Shared by the docs (vite-config.ts) and API descriptions (api-markdown.tsx), so both accept the same callouts.
export const ADMONITION_TAGS = {
  CalloutContainer: 'Callout',
  CalloutTitle: 'CalloutTitle',
  CalloutDescription: 'CalloutDescription',
};

export const ADMONITION_TYPES: Record<string, string> = {
  note: 'accent',
  tip: 'accent',
  info: 'accent',
  warn: 'attention',
  warning: 'attention',
  danger: 'alert',
  caution: 'alert',
  success: 'success',
};
