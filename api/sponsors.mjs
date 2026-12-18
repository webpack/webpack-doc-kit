import { getCache } from '@vercel/functions';
import { fetchWithRetry } from '../scripts/utils/fetch.mjs';

const COLLECTIVE = 'webpack';
const API = 'https://api.opencollective.com/graphql/v2';
const PAGE_SIZE = 1000; // Open Collective's maximum page size

// Accounts to merge into another account, keyed by the slug a contribution comes
// from. Used when a company pays through an employee's personal account.
const ALIASES = {
  'ag-grid-226': 'ag-grid', // John Masterson → AG Grid
};

// ACTIVE covers live recurring subscriptions; PAID covers one-time contributions;
// CANCELLED keeps lapsed sponsors' all-time totals in the dataset.
const ORDERS_QUERY = `
  query Orders($slug: String!, $limit: Int!, $offset: Int!) {
    account(slug: $slug) {
      orders(
        status: [ACTIVE, PAID, CANCELLED]
        filter: INCOMING
        limit: $limit
        offset: $offset
      ) {
        totalCount
        nodes {
          status
          frequency
          amount { value }
          totalDonations { value }
          fromAccount { name slug imageUrl website }
        }
      }
    }
  }
`;

// Everything received since a date, whatever the way it was given.
const TRANSACTIONS_QUERY = `
  query Transactions(
    $slug: String!
    $limit: Int!
    $offset: Int!
    $dateFrom: DateTime
  ) {
    account(slug: $slug) {
      transactions(
        type: CREDIT
        kind: [CONTRIBUTION, ADDED_FUNDS, BALANCE_TRANSFER]
        includeIncognitoTransactions: false
        dateFrom: $dateFrom
        limit: $limit
        offset: $offset
      ) {
        totalCount
        nodes {
          isRefunded
          amountInHostCurrency { value }
          fromAccount { name slug imageUrl }
        }
      }
    }
  }
`;

/**
 * Recurring monthly amount (USD)
 *
 * @param {number} monthly
 * @returns {'platinum'|'gold'|'silver'|'bronze'|null}
 */
const tierForMonthly = monthly => {
  if (monthly >= 2500) return 'platinum';
  if (monthly >= 500) return 'gold';
  if (monthly >= 100) return 'silver';
  if (monthly >= 10) return 'bronze';
  return null;
};

/**
 * All-time total (USD)
 *
 * @param {number} allTime
 * @returns {'platinum'|'gold'|'silver'|'bronze'|null}
 */
const tierForAllTime = allTime => {
  if (allTime >= 50000) return 'platinum';
  if (allTime >= 10000) return 'gold';
  if (allTime >= 2000) return 'silver';
  if (allTime >= 200) return 'bronze';
  return null;
};

/** Normalize an order's recurring amount to a monthly figure. */
const monthlyAmount = node => {
  const value = node.amount?.value ?? 0;
  if (node.frequency === 'YEARLY') return value / 12;
  if (node.frequency === 'MONTHLY') return value;
  return 0;
};

/**
 * Fetch every node of one of the account's collections, following Open
 * Collective's offset pagination.
 *
 * @param {'orders'|'transactions'} field
 * @param {string} query
 * @param {Record<string, unknown>} [variables]
 */
const fetchAll = async (field, query, variables) => {
  let offset = 0;
  let totalCount = Infinity;
  const all = [];

  while (offset < totalCount) {
    const res = await fetchWithRetry(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        query,
        variables: { slug: COLLECTIVE, limit: PAGE_SIZE, offset, ...variables },
      }),
    });

    if (!res.ok) throw new Error(`Open Collective responded ${res.status}`);

    const { data, errors } = await res.json();
    if (errors?.length) throw new Error(errors.map(e => e.message).join('; '));

    const collection = data?.account?.[field];
    totalCount = collection?.totalCount ?? 0;
    all.push(...(collection?.nodes ?? []));
    offset += PAGE_SIZE;
  }

  return all;
};

/**
 * Everyone who contributed in the last year, one-time contributions included,
 * with their monthly average (USD).
 */
export const getLastYearSponsors = async () => {
  const dateFrom = new Date();
  dateFrom.setFullYear(dateFrom.getFullYear() - 1);

  const nodes = await fetchAll('transactions', TRANSACTIONS_QUERY, {
    dateFrom: dateFrom.toISOString(),
  });
  if (!nodes.length) throw new Error('No transactions returned');

  const bySlug = new Map();
  for (const { isRefunded, amountInHostCurrency, fromAccount } of nodes) {
    if (isRefunded || !fromAccount?.slug) continue;

    const slug = ALIASES[fromAccount.slug] ?? fromAccount.slug;
    const profile = {
      name: fromAccount.name ?? fromAccount.slug,
      imageUrl: fromAccount.imageUrl ?? null,
    };

    const existing = bySlug.get(slug) ?? { ...profile, slug, total: 0 };
    // The canonical account's own profile wins over an alias's.
    if (slug === fromAccount.slug) Object.assign(existing, profile);

    existing.total += amountInHostCurrency?.value ?? 0;
    bySlug.set(slug, existing);
  }

  // Rounded to cents, so sums of fractions don't end up just below a tier
  return [...bySlug.values()]
    .map(({ total, ...sponsor }) => ({
      ...sponsor,
      monthly: Math.round((total * 100) / 12) / 100,
    }))
    .sort((a, b) => b.monthly - a.monthly);
};

export const getOpenCollectiveSponsors = async () => {
  const nodes = await fetchAll('orders', ORDERS_QUERY);
  if (!nodes.length) throw new Error('No orders returned');

  // Collapse multiple orders from the same account into one entry. Monthly only
  // accrues from live subscriptions; all-time accrues from every order.
  const bySlug = new Map();
  for (const node of nodes) {
    const account = node.fromAccount;
    if (!account?.slug) continue; // guest/incognito contributions

    const slug = ALIASES[account.slug] ?? account.slug;
    const profile = {
      name: account.name ?? account.slug,
      imageUrl: account.imageUrl ?? null,
      url: account.website ?? `https://opencollective.com/${slug}`,
    };

    const existing = bySlug.get(slug) ?? {
      ...profile,
      slug,
      monthly: 0,
      allTime: 0,
    };
    // The canonical account's own profile wins over an alias's.
    if (slug === account.slug) Object.assign(existing, profile);

    if (node.status === 'ACTIVE') {
      existing.monthly += monthlyAmount(node);
    }
    existing.allTime += node.totalDonations?.value ?? 0;
    bySlug.set(slug, existing);
  }

  const sponsors = [];
  const backers = [];
  for (const entry of bySlug.values()) {
    const monthly = {
      value: Math.round(entry.monthly),
      tier: tierForMonthly(entry.monthly),
    };
    const allTime = {
      value: Math.round(entry.allTime),
      tier: tierForAllTime(entry.allTime),
    };

    if (monthly.tier || allTime.tier) {
      sponsors.push({
        name: entry.name,
        slug: entry.slug,
        imageUrl: entry.imageUrl,
        url: entry.url,
        monthly,
        allTime,
      });
    } else {
      backers.push({
        name: entry.name,
        slug: entry.slug,
        imageUrl: entry.imageUrl,
        allTime,
      });
    }
  }

  sponsors.sort(
    (a, b) =>
      b.monthly.value - a.monthly.value || b.allTime.value - a.allTime.value
  );
  backers.sort((a, b) => b.allTime.value - a.allTime.value);

  return { sponsors, backers };
};

export async function GET() {
  const cache = getCache();

  // https://vercel.com/docs/caching/runtime-cache?framework=other#using-runtime-cache
  let value = await cache.get('sponsors');

  if (!value) {
    value = await getOpenCollectiveSponsors();
    await cache.set('sponsors', value, {
      ttl: 3600, // 1 hour in seconds
    });
  }

  return Response.json(value);
}
