// Draws the sponsors image shown in READMEs (`/assets/sponsors.svg`)

import { resolve } from 'node:path';
import { defaultInlineCSS, defineConfig, tierPresets } from 'sponsorkit';
import { getLastYearSponsors } from './api/sponsors.mjs';

// The least monthly average (USD) that gets an account into the image
const MIN_MONTHLY = 1;

export default defineConfig({
  providers: [
    {
      name: 'opencollective',
      // Averages the last year, unlike the sponsors page, so one-time and lapsed
      // contributions stay in the image for a year
      async fetchSponsors() {
        const sponsors = await getLastYearSponsors();

        return sponsors
          .filter(({ monthly }) => monthly >= MIN_MONTHLY)
          .map(({ name, slug, imageUrl, monthly }) => ({
            sponsor: {
              type: 'Organization',
              login: slug,
              name,
              avatarUrl: imageUrl,
              linkUrl: `https://opencollective.com/${slug}`,
            },
            monthlyDollars: monthly,
          }));
      },
    },
  ],
  name: 'sponsors',
  outputDir: './public/assets',
  // Relative paths are resolved from `outputDir`, which is published
  cacheFile: resolve('.cache/sponsorkit.json'),
  formats: ['svg'],
  imageFormat: 'png',
  width: 800,
  svgInlineCSS: `${defaultInlineCSS}
    text { fill: #475569; }
    @media (prefers-color-scheme: dark) {
      text { fill: #cbd5e1; }
    }
  `,
  // The monthly tiers of `api/sponsors.mjs`
  tiers: [
    { title: 'Backers', preset: tierPresets.base },
    {
      title: 'Bronze Sponsors',
      monthlyDollars: 10,
      preset: tierPresets.medium,
    },
    {
      title: 'Silver Sponsors',
      monthlyDollars: 100,
      preset: { ...tierPresets.large, name: { maxLength: 12 } },
    },
    { title: 'Gold Sponsors', monthlyDollars: 500, preset: tierPresets.xl },
    {
      title: 'Platinum Sponsors',
      monthlyDollars: 2500,
      preset: {
        ...tierPresets.xl,
        avatar: { size: 120 },
        boxWidth: 180,
        boxHeight: 160,
      },
    },
  ],
});
