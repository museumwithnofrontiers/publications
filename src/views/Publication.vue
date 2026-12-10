<script setup>
// Legacy's book page (BookPage.vue, `/book/<id>/<language>`): the category
// and "<language> version"; "This title is available in:" and the book's
// languages, one of them current; the current version — its cover ("Image
// Coming Soon" without one), its year and language, its format and size,
// "Look Inside" (the sample PDF) and "View Credits" (the credits PDF); the
// book's country and project; the version's title, subtitle, authors,
// photographers, editors, counts, publisher and ISBN, "About This Book",
// "More About This Book" (folded) and its note. Under it, when the language
// has more than one version, "Editions of <title>. <subtitle>, <language>
// version" and every version, a click making it the current one.
//
// The labels are read in the version's language, English where it has none,
// as legacy's were (R(language)). Everything the page prints comes ready
// from the package (inventory-app#2850): the book's languages and the one it
// opens in, its versions in a language newest year first, each version's
// `display` texts (its own first, the book's otherwise), its PDFs, and the
// book's own cover and texts when it has no version there (`book_views`).
// A version's shop links ("Get It From") are the package's `shop_links`
// (pass 10, S1, replacing D-P8), drawn under its ISBN and in the list of
// editions as legacy drew them; a package from before they shipped has none,
// and the line is not drawn. Legacy's availability line is not drawn: the
// package carries no stock flag. The publisher popup read publisher records
// the package does not carry (D-P4).
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { byId, isRtl, renderBlock, siteLink, useI18n } from '@museumwnf/viewer-core'
import { usePublications } from '../composables/publications.js'
import { useNamedText } from '../composables/texts.js'
import { present } from '../rules.js'

const props = defineProps({
  id: { type: String, required: true },
  /** The version's language, legacy's `/book/<id>/<language>`; the book's default language when absent. */
  language: { type: String, default: '' },
})
const { t, tIn } = useI18n()
const named = useNamedText()
const router = useRouter()

const publication = computed(() => byId('publications').value.get(props.id) ?? null)
const languages = computed(() => publication.value?.available_languages ?? [])
const current = computed(() => {
  if (!publication.value) return 'en'
  return props.language && languages.value.includes(props.language) ? props.language : (publication.value.default_language ?? 'en')
})
// The book's entry in its page's language: its texts when it has no version there.
const data = usePublications({ languagesToLoad: () => [current.value] })
const dir = computed(() => (isRtl(current.value) ? 'rtl' : 'ltr'))
/** A label in the version's language, English where legacy had none. */
const label = (key) => tIn(current.value, key)

const editions = computed(() =>
  (publication.value?.edition_ids_by_language?.[current.value] ?? []).map((id) => data.editionById.value.get(id)).filter(Boolean),
)
const index = ref(0)
watch([() => props.id, current], () => { index.value = 0 })
const edition = computed(() => editions.value[index.value] ?? editions.value[0] ?? null)

// The current version, or the book's own page where it has none in the language.
const bookView = computed(() => publication.value?.book_views?.[current.value] ?? null)
const text = computed(() => (edition.value ? edition.value.display : bookView.value?.display) ?? {})
const cover = computed(() => (edition.value ? edition.value.cover?.url : bookView.value?.cover) ?? null)

const categoryLabel = computed(() => {
  const entry = data.categories.value.find((row) => row.slug === publication.value?.category_slug)
  return entry ? named(entry.label) : ''
})

// Legacy's getCoverInfoString(): the year, then "<language> version".
const coverInfo = computed(() => [edition.value?.publish_year, label('publications.edition.languageVersion')].filter(present).join(', '))

/**
 * A version's "Get It From" links, in their order: each link's title, else
 * its address; only web addresses. None for a version without `shop_links`.
 */
function shopLinks(row) {
  return (Array.isArray(row?.shop_links) ? row.shop_links : [])
    .filter((link) => typeof link?.url === 'string' && (link.url.startsWith('https://') || link.url.startsWith('http://')))
    .map((link, position) => ({ link, position }))
    .sort((a, b) => (Number(a.link.order) || 0) - (Number(b.link.order) || 0) || a.position - b.position)
    .map(({ link }) => ({ url: link.url, label: present(link.title) ? String(link.title) : link.url }))
}

const moreAbout = ref(false)
const html = (value) => (present(value) ? renderBlock(String(value), { breaks: true }) : '')

function selectLanguage(code) {
  if (code !== current.value) router.replace({ name: 'publication', params: { id: props.id, language: code } })
}

function selectEdition(i) {
  index.value = i
  moreAbout.value = false
  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
    try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch { /* jsdom */ }
  }
}
</script>

<template>
  <div class="mwnf-books-publication">
    <p v-if="!publication" class="mwnf-books-list__empty">{{ t('core.detail.notFound') }}</p>
    <template v-else>
      <div class="mwnf-books-publication__header">
        <span v-if="categoryLabel" class="mwnf-books-publication__category">{{ categoryLabel }}, </span>
        <span class="mwnf-books-publication__language">{{ label('publications.edition.languageVersion') }}</span>
      </div>
      <div class="mwnf-books-publication__versions">
        {{ label('publications.publication.languages') }}:
        <button
          v-for="code in languages"
          :key="code"
          type="button"
          class="mwnf-books-publication__version"
          :class="{ 'mwnf-books-publication__version--current': code === current }"
          :aria-pressed="code === current"
          @click="selectLanguage(code)"
        >{{ data.languageName(code) }}</button>
      </div>

      <div class="mwnf-books-edition" :dir="dir" :lang="current">
        <div class="mwnf-books-edition__cover-column">
          <div v-if="cover" class="mwnf-books-edition__cover"><img :src="cover" alt=""></div>
          <div v-else class="mwnf-books-edition__cover mwnf-books-edition__cover--none">{{ t('publications.card.imageComingSoon') }}</div>
          <div class="mwnf-books-edition__cover-info">
            <div v-if="coverInfo">{{ coverInfo }}</div>
            <div v-if="present(edition?.binding)" class="mwnf-books-edition__format">
              {{ edition.binding }}<span v-if="present(edition.dimensions)"> ({{ edition.dimensions }})</span>
            </div>
            <div v-if="edition?.sample_url" class="mwnf-books-edition__pdf">
              <a :href="siteLink(edition.sample_url)" target="_blank" rel="noopener">{{ label('publications.edition.lookInside') }}</a>
            </div>
            <div v-if="edition?.credits_url" class="mwnf-books-edition__pdf">
              <a :href="siteLink(edition.credits_url)" target="_blank" rel="noopener">{{ label('publications.edition.credits') }}</a>
            </div>
          </div>
        </div>

        <div class="mwnf-books-edition__information">
          <div class="mwnf-books-edition__group">
            <div v-if="data.countryName(publication)" class="mwnf-books-edition__country">{{ data.countryName(publication) }}</div>
            <div v-if="data.projectName(publication)" class="mwnf-books-edition__project">{{ data.projectName(publication) }}</div>
          </div>
          <div class="mwnf-books-edition__group">
            <div v-if="present(text.title)" class="mwnf-books-edition__title">{{ String(text.title).toUpperCase() }}</div>
            <div v-if="present(text.subtitle)" class="mwnf-books-edition__subtitle">{{ text.subtitle }}</div>
          </div>
          <div class="mwnf-books-edition__group">
            <div v-if="present(text.authors)">{{ label('publications.edition.authors') }}: {{ text.authors }}</div>
            <div v-if="present(text.photographers)">{{ label('publications.edition.photographers') }}: {{ text.photographers }}</div>
            <div v-if="present(text.editors)">{{ label('publications.edition.editors') }}: {{ text.editors }}</div>
            <div v-if="present(text.pages)">{{ label('publications.edition.pages') }}: {{ text.pages }}</div>
            <div v-if="present(text.images)">{{ label('publications.edition.images') }}: {{ text.images }}</div>
            <div v-if="present(text.plans)" class="mwnf-books-edition__plans">{{ label('publications.edition.plans') }}: {{ text.plans }}</div>
          </div>
          <div class="mwnf-books-edition__group">
            <div v-if="present(edition?.publisher)" class="mwnf-books-edition__publisher">{{ label('publications.edition.publishers') }}: {{ edition.publisher }}</div>
            <div v-if="present(edition?.isbn)" class="mwnf-books-edition__isbn">{{ label('publications.edition.isbn') }}: {{ edition.isbn }}</div>
          </div>
          <div v-if="shopLinks(edition).length" class="mwnf-books-edition__get">
            {{ label('publications.edition.getItFrom') }}:
            <div v-for="link in shopLinks(edition)" :key="link.url"><a :href="siteLink(link.url)">{{ link.label }}</a></div>
          </div>
          <div v-if="present(text.about)" class="mwnf-books-edition__about">
            <div class="mwnf-books-edition__about-header">{{ label('publications.edition.about') }}</div>
            <div class="mwnf-books-edition__prose" v-html="html(text.about)"></div>
          </div>
          <div v-if="present(text.more_about)" class="mwnf-books-edition__more-about">
            <button type="button" class="mwnf-books-edition__more-about-header" :aria-expanded="moreAbout" @click="moreAbout = !moreAbout">
              {{ label('publications.edition.moreAbout') }}
            </button>
            <div v-show="moreAbout" class="mwnf-books-edition__prose" v-html="html(text.more_about)"></div>
          </div>
          <div v-if="present(text.note)" class="mwnf-books-edition__note mwnf-books-edition__prose" v-html="html(text.note)"></div>
        </div>
      </div>

      <div v-if="editions.length > 1" class="mwnf-books-editions" :dir="dir" :lang="current">
        <div class="mwnf-books-editions__information">
          {{ label('publications.edition.editionsOf') }} <span>{{ text.title }}. </span>
          <span v-if="present(text.subtitle)" class="mwnf-books-editions__subtitle">{{ text.subtitle }}, </span>{{ label('publications.edition.languageVersion') }}
        </div>
        <div class="mwnf-books-editions__list" :class="{ 'mwnf-books-editions__list--scroll': editions.length > 4 }">
          <div
            v-for="(row, i) in editions"
            :key="row.id"
            class="mwnf-books-editions__item"
            :class="{ 'mwnf-books-editions__item--current': i === index }"
            role="button"
            tabindex="0"
            :aria-pressed="i === index"
            @click="selectEdition(i)"
            @keydown.enter.prevent="selectEdition(i)"
          >
            <div v-if="row.cover" class="mwnf-books-editions__image"><img :src="row.cover.url" alt="" loading="lazy"></div>
            <div class="mwnf-books-editions__group">
              <div v-if="present(row.publisher)">{{ label('publications.edition.publishers') }}: {{ row.publisher }}</div>
              <div v-if="present(row.binding)" class="mwnf-books-editions__format">{{ row.binding }}</div>
              <div v-if="present(row.dimensions)">{{ row.dimensions }}</div>
              <div v-if="present(row.isbn)">{{ row.isbn }}</div>
              <div v-if="present(row.publish_year)">{{ row.publish_year }}</div>
              <div v-if="present(row.edition)">{{ label('publications.edition.edition') }}: {{ row.edition }}</div>
            </div>
            <div v-if="shopLinks(row).length" class="mwnf-books-edition__get">
              {{ label('publications.edition.getItFrom') }}:
              <div v-for="link in shopLinks(row)" :key="link.url"><a :href="siteLink(link.url)" @click.stop>{{ link.label }}</a></div>
            </div>
            <div class="mwnf-books-editions__group">
              <div v-if="row.sample_url" class="mwnf-books-edition__pdf">
                <a :href="siteLink(row.sample_url)" target="_blank" rel="noopener" @click.stop>{{ label('publications.edition.lookInside') }}</a>
              </div>
              <div v-if="row.credits_url" class="mwnf-books-edition__pdf">
                <a :href="siteLink(row.credits_url)" target="_blank" rel="noopener" @click.stop>{{ label('publications.edition.credits') }}</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
