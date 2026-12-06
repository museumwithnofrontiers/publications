// The old addresses of legacy books.museumwnf.org's book pages and the page
// each one opens here: a fixed list kept in the site (Inventory Principles,
// "Old legacy addresses are redirected from a fixed list kept in the site").
// Legacy's book page was `/book/<book_id>/<language>`; the list maps each
// legacy book number to its publication's id in the package. It was written
// once, on 2026-12-05, from the inventory's 28 publications; the ids are
// stable across re-imports. A new book never has a legacy address, so the
// list doesn't grow.
//
// The list answers two ways in: the page's own address once
// books.museumwnf.org points here (`openLegacyBookAddress`), and a link in
// another site's text to `books.museumwnf.org/book/<n>/<language>`, which
// viewer-core sends here as the route `#/book/<n>/<language>` without
// working out the book's id (the site's `legacyRoutes`, `LEGACY_BOOK_ROUTE`).
//
// Category and search addresses (`/category/<name>/<page>`, `/results?…`)
// name no record: viewer-core's legacy-address redirect (`site.legacyHost`)
// turns them into this site's routes.
export const LEGACY_BOOKS = Object.freeze({
  1: '0103b649-941d-51fb-a611-462f19b5de5a',
  2: 'c55c768c-9d1e-5f3b-8214-19bae2265df5',
  3: 'aa73308b-ed69-574e-966b-bcbb299c1a6a',
  4: '2fef9685-a9d3-5763-8fe4-b387e98fdb7a',
  5: '4a74f98f-eeaf-53ea-9c47-c31ebc1c8cfb',
  7: '58507226-597f-521b-8121-1fbaa176f61e',
  8: '8b0505ac-5eae-5bf3-88cd-7b7f014c9650',
  9: '3ad9761d-667a-5ffd-8201-96fdbeadc1aa',
  10: '08dd67c0-f440-51a8-ab43-9a4a7591bacb',
  11: 'c71f87aa-3fc6-58b9-8121-e76e0a415663',
  12: '31965ac6-be6e-53ca-9e09-7a22a188e603',
  14: 'f064a5e7-407e-5b4a-90b0-ade5438abc03',
  15: '995debd8-4ebb-5fcd-856e-e889a1335bf5',
  16: '9c8c6f8a-4801-5dc6-b571-a2497dba5158',
  17: '7738e90a-b880-51dd-9e23-786196af2021',
  33: '8ee79ad3-e3e2-59da-92fd-9f3e9c596d5c',
  34: 'f4c3cc68-fe45-5307-82b3-3daaae771582',
  35: 'bd501345-b0f6-5546-96d7-7a2dc97bff27',
  36: '645af302-e783-5de8-8867-c85b762ac99a',
  37: '3b86a0e9-508c-5b87-964e-0386f070e9ce',
  40: '94d3b603-7e48-5f7f-8136-58c5b112a37d',
  41: '512973c2-c391-5759-98c5-eba5e93fdfea',
  48: '5196b9b1-2ca8-54a0-a009-d028ecf01add',
  51: 'd316bad6-4024-5ec8-82da-fc27fc987b42',
  52: 'c5c5c32e-2ef3-58db-aeeb-3532b3136f00',
  53: '3d733e00-ef6b-5dd7-a398-cd917700767b',
  58: '976e6b2e-c9d1-5f5e-b8f0-714d65e41f47',
  59: 'cb040c61-0d43-5bb1-b7c2-1c108ad6c50c',
})

const BOOK_ADDRESS = /^\/book\/(\d+)(?:\/([a-z]{2}))?\/?$/i

/**
 * The book page a legacy book number opens, in the version's language when
 * one is given: `/publication/<id>[/<language>]`, or null for a number the
 * list doesn't hold.
 */
export function legacyBookTarget(number, language) {
  const id = LEGACY_BOOKS[Number(number)]
  if (!id) return null
  const lang = /^[a-z]{2}$/i.test(language ?? '') ? `/${language.toLowerCase()}` : ''
  return `/publication/${id}${lang}`
}

/**
 * The site's legacy route (viewer-core's `legacyRoutes`): `#/book/<n>/<language>`,
 * where a link in another site's text lands, opens the book from the list;
 * a number the list doesn't hold opens the not-found page.
 */
export const LEGACY_BOOK_ROUTE = Object.freeze({
  path: '/book/:number(\\d+)/:language([a-zA-Z]{2})?',
  name: 'legacy-book',
  resolve: ({ number, language }) => legacyBookTarget(number, language),
})

/**
 * The route an old book address opens: `/publication/<id>[/<language>]` for
 * a book in the list, `/book/<n>` (the not-found page) for any other number;
 * null for an address that is no book page.
 */
export function legacyBookRoute(path) {
  const match = BOOK_ADDRESS.exec(path ?? '')
  if (!match) return null
  return legacyBookTarget(match[1], match[2]) ?? `/book/${match[1]}`
}

/**
 * Before the viewer starts: when the page's own address is an old book
 * address under the site's base path (`origin`), moves it to the route it
 * opens. Does nothing when the address already has a route (a `#/…`).
 * Returns the address it moved to, or null.
 */
export function openLegacyBookAddress(origin, win = typeof window === 'undefined' ? undefined : window) {
  if (!win?.location || !win.history?.replaceState) return null
  const { pathname, hash } = win.location
  if (hash && hash !== '#' && hash !== '#/') return null
  let base = '/'
  try {
    base = new URL(origin).pathname.replace(/\/?$/, '/')
  } catch {
    // No origin: the site is served at the root.
  }
  if (!pathname.startsWith(base)) return null
  const route = legacyBookRoute(`/${pathname.slice(base.length)}`)
  if (!route) return null
  const target = `${base}#${route}`
  win.history.replaceState(win.history.state, '', target)
  return target
}
