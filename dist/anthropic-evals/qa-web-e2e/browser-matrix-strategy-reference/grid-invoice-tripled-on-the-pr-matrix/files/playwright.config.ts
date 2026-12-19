import { defineConfig, devices } from '@playwright/test';
import { gridEndpoint } from './e2e/grid';

const grid = (caps: Record<string, string>) => ({ connectOptions: { wsEndpoint: gridEndpoint(caps) } });

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  projects: [
    { name: 'grid-chrome-win', use: { ...devices['Desktop Chrome'], ...grid({ browser: 'chrome', os: 'Windows 11' }) } },
    { name: 'grid-chrome-prev-win', use: { ...devices['Desktop Chrome'], ...grid({ browser: 'chrome', browserVersion: 'latest-1', os: 'Windows 11' }) } },
    { name: 'grid-edge-win', use: { ...devices['Desktop Edge'], ...grid({ browser: 'edge', os: 'Windows 11' }) } },
    { name: 'grid-firefox-win', use: { ...devices['Desktop Firefox'], ...grid({ browser: 'firefox', os: 'Windows 11' }) } },
    { name: 'grid-brave-win', use: { ...devices['Desktop Chrome'], ...grid({ browser: 'brave', os: 'Windows 11' }) } },
    { name: 'grid-opera-win', use: { ...devices['Desktop Chrome'], ...grid({ browser: 'opera', os: 'Windows 11' }) } },
    { name: 'grid-safari-mac', use: { ...devices['Desktop Safari'], ...grid({ browser: 'safari', os: 'macOS 15' }) } },
    { name: 'grid-iphone-real', use: { ...devices['iPhone 15'], ...grid({ device: 'iPhone 15', os: 'iOS 18', realDevice: 'true' }) } },
    { name: 'grid-pixel-real', use: { ...devices['Pixel 7'], ...grid({ device: 'Pixel 8', os: 'Android 15', realDevice: 'true' }) } },
  ],
});
