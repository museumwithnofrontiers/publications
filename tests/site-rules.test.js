import { describe, expect, it } from 'vitest'
import { LEGACY_BOOKS, legacyBookRoute, legacyBookTarget, openLegacyBookAddress } from '../src/legacyAddresses.js'
import { newBookIds } from '../src/rules.js'

describe('the site’s "NEW" list (its own rule, U2)', () => {
  const editions = new Map([
    ['a1', { id: 'a1', publish_year: 2024 }],
    ['a2', { id: 'a2', publish_year: 2010 }],
    ['b1', { id: 'b1', publish_year: 2022 }],
    ['c1', { id: 'c1', publish_year: 2024 }],
  ])
  const books = [
    { id: 'b', edition_ids: ['b1'] },
    { id: 'a', edition_ids: ['a2', 'a1'] },
    { id: 'c', edition_ids: ['c1'] },
    { id: 'd', edition_ids: [] },
  ]

  it('holds the books whose newest version is from the newest year', () => {
    expect(newBookIds(books, editions)).toEqual(['a', 'c'])
  })

  it('counts back as many years as the site says', () => {
    expect(newBookIds(books, editions, 3)).toEqual(['a', 'c', 'b'])
  })

  it('is empty without years', () => {
    expect(newBookIds(books, new Map())).toEqual([])
  })
})

describe('old book addresses, from the site’s fixed list', () => {
  it('lists the 28 legacy books', () => {
    expect(Object.keys(LEGACY_BOOKS)).toHaveLength(28)
  })

  it('opens a listed book, in the language the address names', () => {
    expect(legacyBookRoute('/book/5/EN')).toBe(`/publication/${LEGACY_BOOKS[5]}/en`)
    expect(legacyBookRoute('/book/5')).toBe(`/publication/${LEGACY_BOOKS[5]}`)
  })

  it('sends an unknown book to the not-found page and leaves other addresses alone', () => {
    expect(legacyBookRoute('/book/999/en')).toBe('/book/999')
    expect(legacyBookRoute('/category/travel-books/2')).toBeNull()
  })

  it('moves the page’s own address under the base path, before the router starts', () => {
    const calls = []
    const win = { location: { pathname: '/publications/book/5/en', hash: '' }, history: { state: null, replaceState: (...a) => calls.push(a[2]) } }
    expect(openLegacyBookAddress('https://example.test/publications', win)).toBe(`/publications/#/publication/${LEGACY_BOOKS[5]}/en`)
    expect(calls).toHaveLength(1)
    const routed = { ...win, location: { pathname: '/publications/', hash: '#/search/results' } }
    expect(openLegacyBookAddress('https://example.test/publications', routed)).toBeNull()
  })
})

describe('a link to legacy’s book page from another site (B3b)', () => {
  it('opens the book from the site’s own list, in the version’s language', () => {
    expect(legacyBookTarget('5', 'EN')).toBe(`/publication/${LEGACY_BOOKS[5]}/en`)
    expect(legacyBookTarget(33)).toBe(`/publication/${LEGACY_BOOKS[33]}`)
    expect(legacyBookTarget('999', 'en')).toBeNull()
  })
})
