// The portal footer legacy's books pages drew (FooterComponent.vue, read from
// www.museumwnf.org/api/footer): four columns of links and the bottom line.
// The addresses are the portal's, kept in viewer-core (`mwnfLinks`,
// `mwnfPortalPages`), so they change there when the portal does.
import { mwnfLinks, mwnfPortalPages as pages } from '@museumwnf/viewer-core'

export const PUBLICATIONS_FOOTER = Object.freeze({
  columns: [
    {
      heading: 'publications.footer.more',
      links: [
        { label: 'publications.footer.chronology', href: pages.chronology },
        { label: 'publications.footer.support', href: pages.support },
        { label: 'publications.footer.volunteers', href: pages.volunteers },
        { label: 'publications.footer.honoraryCommittee', href: pages.honoraryCommittee },
        { label: 'publications.footer.commemoration', href: pages.commemoration },
      ],
    },
    {
      heading: 'publications.footer.archive',
      links: [
        { label: 'publications.footer.leagueOfArabStates', href: pages.leagueOfArabStates },
        { label: 'publications.footer.cafeteria', href: pages.cafeteria },
      ],
    },
    {
      heading: 'publications.footer.others',
      links: [
        { label: 'publications.footer.pressLounge', href: pages.pressLounge },
        { label: 'publications.footer.languagePolicy', href: pages.languagePolicy },
      ],
    },
    {
      heading: 'publications.footer.contact',
      links: [
        { label: 'publications.footer.contactTeam', href: mwnfLinks.contact },
        { label: 'publications.footer.contactPartners', href: pages.partnerList },
      ],
    },
  ],
  bottom: [
    { label: 'publications.footer.contactLink', href: mwnfLinks.contact },
    { label: 'publications.footer.legalNotice', href: mwnfLinks.legalNotice },
    { label: 'publications.footer.credits', href: mwnfLinks.credits },
    { label: 'publications.footer.cookies', href: mwnfLinks.cookies },
  ],
})
