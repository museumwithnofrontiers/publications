// The Publications package, read the one way every website reads records:
// through viewer-core's data layer. Every page reads the books and their
// versions, and the books' entries in the page's language (their country and
// project names). Everything a page shows comes ready from the package
// (inventory-app#2850): the site displays it.
import { computed, watch } from 'vue'
import { byId, entityRef, useDataPackage, useI18n, useSiteConfig } from '@museumwnf/viewer-core'
import { limitLanguages, PUBLICATION_CATEGORIES } from '../rules.js'

const publications = entityRef('publications')
const editions = entityRef('editions')

/** The texts of the site's lists: its settings' own (`publications.categories`), else its defaults. */
export function categoriesOf(config) {
  return config?.publications?.categories ?? PUBLICATION_CATEGORIES
}

/**
 * The books and what every page shows of them. `languagesToLoad` (a getter)
 * names the languages whose entries the page needs on top of English and
 * the page's language.
 */
export function usePublications({ languagesToLoad = () => [] } = {}) {
  const pkg = useDataPackage()
  const config = useSiteConfig()
  const { locale } = useI18n()
  const editionById = byId('editions')
  const publicationById = byId('publications')

  const all = computed(() => publications.value ?? [])

  watch(
    () => [...new Set(['en', locale.value, ...languagesToLoad()])].filter(Boolean),
    (codes) => Promise.all(codes.map((code) => pkg.loadTranslations('publications', code))),
    { immediate: true },
  )

  /** The package's lists, in menu order, each with its texts. */
  const categories = computed(() => {
    const texts = categoriesOf(config)
    return (pkg.manifest.site?.categories ?? []).map((entry) => ({ ...entry, ...(texts.find((t) => t.slug === entry.slug) ?? { label: entry.slug }) }))
  })

  /** A book's entry in one language, `{}` where it has none. */
  const text = (publication, code) => pkg.translations('publications', code)[publication?.id] ?? {}

  /** A book's country and project, named in the page's language. */
  const countryName = (publication) => text(publication, locale.value).country ?? ''
  const projectName = (publication) => text(publication, locale.value).project ?? ''

  /** A language's own name. */
  const languageName = (code) => pkg.manifest.site?.language_names?.[code] ?? code

  /**
   * A book's tile, as legacy's home, category and results pages drew it: the
   * package's tile in `requested` (its default language when it has none
   * there), the language chips, its country and project.
   */
  function tile(publication, requested = null) {
    const tiles = publication.tiles ?? {}
    const lang = requested && tiles[requested] ? requested : publication.default_language
    const view = tiles[lang] ?? {}
    return {
      id: publication.id,
      language: lang,
      to: { name: 'publication', params: { id: publication.id, language: lang } },
      cover: view.cover ?? null,
      languages: limitLanguages(publication.available_languages),
      country: countryName(publication),
      project: projectName(publication),
      title: view.title ?? '',
      subtitle: view.subtitle ?? '',
      author: view.author ?? '',
      formats: view.formats ?? '',
    }
  }

  /** The books of a list, in the package's order. */
  function inCategory(entry) {
    const index = publicationById.value
    return (entry?.publication_ids ?? []).map((id) => index.get(id)).filter(Boolean)
  }

  return {
    pkg,
    config,
    publications: all,
    editions,
    editionById,
    publicationById,
    categories,
    text,
    tile,
    inCategory,
    countryName,
    projectName,
    languageName,
  }
}
