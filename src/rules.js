// What the Books site's pages print, as pure functions over the Publications
// package (inventory-app#2542). Which books a category holds and in what
// order, a book's languages and versions, a version's texts, its tile and the
// search's choices come ready from the package (inventory-app#2850,
// `src/core/site-view.ts` there). The site's own rules are here: page sizes,
// texts, how much of a list to show, matching what a visitor types against
// the values the package gives, and which books are new (`newBookIds`).

/** The entities every Publications page reads. */
export const PUBLICATION_ENTITIES = ['publications', 'editions']

/** Legacy's page size (site_lang `book_api_item_per_page`). */
export const PAGE_SIZE = 12

/**
 * The texts of the site's lists, by the address the package gives each list
 * (`manifest.site.categories`): `label` is the title over the list and on the
 * home page, `menu` the header's word when it differs.
 */
export const PUBLICATION_CATEGORIES = Object.freeze([
  { slug: 'new', label: 'publications.category.new', menu: 'publications.menu.new' },
  { slug: 'virtual-museum-books', label: 'publications.category.virtualMuseum' },
  { slug: 'travel-books', label: 'publications.category.travelBooks' },
  { slug: 'educational-books', label: 'publications.category.educational' },
  { slug: 'other-books', label: 'publications.category.other' },
])

/**
 * The site's "NEW" list: how many publication years count as new, counted
 * back from the newest year any book has a version in. With 1, the new books
 * are those whose newest version is from that year. The site's own setting
 * (decision U2, 2026-12-05): the inventory holds only each version's year.
 * Legacy's list held one book, Discover Islamic Art, whose newest version is
 * the package's newest year.
 */
export const NEW_BOOK_YEARS = 1

/**
 * The ids of the new books, newest year first, then in the package's order:
 * the books whose newest version (`publish_year` of the versions the package
 * ships) falls within `years` of the newest year of any book.
 */
export function newBookIds(publications, editionById, years = NEW_BOOK_YEARS) {
  const newest = (publication) =>
    Math.max(0, ...(publication.edition_ids ?? []).map((id) => Number(editionById.get(id)?.publish_year) || 0))
  const rows = (publications ?? []).map((publication, order) => ({ id: publication.id, order, year: newest(publication) }))
  const latest = Math.max(0, ...rows.map((row) => row.year))
  if (latest === 0 || years < 1) return []
  return rows
    .filter((row) => row.year > latest - years)
    .sort((a, b) => b.year - a.year || a.order - b.order)
    .map((row) => row.id)
}

/**
 * How many tiles a home page band shows at a window's width: legacy kept six
 * of a category's first page, and cut them to 5 up to 1349px, 4 up to 1124px,
 * 3 up to 899px, 2 up to 699px and 1 up to 474px (assignBooks, its
 * max-width media queries).
 */
export function homeLimit(width) {
  if (width <= 474) return 1
  if (width <= 699) return 2
  if (width <= 899) return 3
  if (width <= 1124) return 4
  if (width <= 1349) return 5
  return 6
}

/** The search form's keys, as legacy's client wrote them in the results' address. */
export const SEARCH_KEYS = ['title', 'author', 'isbn', 'language', 'country', 'subject', 'type', 'publisher']

/** The texts of the formats, by the `key` the package gives each (`manifest.site.search_options.type`). */
export const FORMATS = Object.freeze([
  { key: 'print', label: 'publications.format.print' },
  { key: 'printOnDemand', label: 'publications.format.printOnDemand' },
  { key: 'ebook', label: 'publications.format.ebook' },
])

/** A list by its address, among `categories`; null for an address with none. */
export function categoryBySlug(slug, categories = PUBLICATION_CATEGORIES) {
  return categories.find((entry) => entry.slug === slug) ?? null
}

/**
 * The language chips of a tile: legacy listed six codes and a "+" for the
 * rest (limitLangs).
 */
export function limitLanguages(codes, max = 6) {
  const list = Array.isArray(codes) ? codes : []
  return list.length > max ? { shown: list.slice(0, max), more: true } : { shown: list, more: false }
}

/**
 * Legacy's truncate(): the text up to the last space before `chars`, and
 * "..." — the home page's subtitles.
 */
export function truncate(chars, text) {
  if (!text) return text ?? ''
  if (text.length <= chars) return text
  return `${text.substring(0, text.lastIndexOf(' ', chars))}...`
}

/** Legacy's checkExists(): a value it printed — anything but empty, so a 0 count shows. */
export function present(value) {
  return value !== null && value !== undefined && String(value).trim() !== ''
}

// What a visitor types, folded the way the package folds the values it is
// matched against (lower case, no accents; an ISBN's digits).
const fold = (value) => String(value ?? '').toLocaleLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const digits = (value) => String(value ?? '').replace(/[^0-9xX]/g, '').toLowerCase()

/** Whether the search has anything to search for. */
export function hasSearch(query) {
  return SEARCH_KEYS.some((key) => present(query?.[key]))
}

/**
 * The books a search finds, in the package's order: every field the visitor
 * filled must match the book's `search` values (legacy's book API combined
 * them with AND). Title, author and ISBN match a part of a value; the selects
 * match a value.
 */
export function searchPublications(publications, query) {
  if (!hasSearch(query)) return []
  const title = fold(query.title).trim()
  const author = fold(query.author).trim()
  const isbn = digits(query.isbn)
  return (publications ?? []).filter((publication) => {
    const values = publication.search ?? {}
    const has = (list, value) => (list ?? []).includes(value)
    if (title && !(values.titles ?? []).some((text) => text.includes(title))) return false
    if (author && !(values.authors ?? []).some((text) => text.includes(author))) return false
    if (isbn && !(values.isbns ?? []).some((text) => text.includes(isbn))) return false
    if (present(query.language) && !has(values.languages, query.language)) return false
    if (present(query.type) && !has(values.formats, query.type)) return false
    if (present(query.publisher) && !has(values.publishers, query.publisher)) return false
    if (present(query.country) && values.country !== query.country) return false
    if (present(query.subject) && !has(values.subjects, query.subject)) return false
    return true
  })
}
