import fs from 'node:fs';
import path from 'node:path';

const cognitoClientId = (process.env.COGNITO_CLIENT_ID || '').trim();
const rawApiUrl = (process.env.API_BASE_URL || '').trim().replace(/\/+$/, '');

if (!cognitoClientId && !rawApiUrl) {
  console.log('[inject-env] No production env vars provided; keeping environment.prod.ts placeholders.');
  process.exit(0);
}

const envFilePath = path.resolve('src/environments/environment.prod.ts');
let content = fs.readFileSync(envFilePath, 'utf8');

if (cognitoClientId) {
  content = content.replace(/__COGNITO_CLIENT_ID__/g, cognitoClientId);
}

if (rawApiUrl) {
  const apiBaseUrl = rawApiUrl.endsWith('/api/v1') ? rawApiUrl : `${rawApiUrl}/api/v1`;
  content = content.replace(/__API_BASE_URL__/g, apiBaseUrl);
}

fs.writeFileSync(envFilePath, content, 'utf8');
console.log(
  `[inject-env] Injected production config into environment.prod.ts (apiBaseUrl=${rawApiUrl ? 'set' : 'default'}, cognitoClientId=${cognitoClientId ? 'set' : 'default'})`
);
