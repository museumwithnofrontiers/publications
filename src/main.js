import { createStandardViewer, textsByLanguage } from '@museumwnf/viewer-core'
import { catalogues as sharedTexts } from '@museumwnf/viewer-i18n/publications'
import '@museumwnf/viewer-layout/style.css'
import './styles/publications.css'
import '../theme/tokens.css'
import '../theme/overrides.css'
import './styles/site.css'
import config from './dataset.config.js'
import { openLegacyBookAddress } from './legacyAddresses.js'

// An old book address (`/book/5/en`) opens its book from the site's own fixed
// list, before viewer-core's legacy-address redirect looks at the address.
if (config.site?.legacyHost) openLegacyBookAddress(config.site.origin)

// Every locales/<lang>.json holds this website's own texts, and may overload
// any entry it receives. Local wins — that is the only merge rule there is.
createStandardViewer(config, {
  dictionary: sharedTexts,
  ownMessages: textsByLanguage(import.meta.glob('../locales/*.json', { eager: true })),
})
