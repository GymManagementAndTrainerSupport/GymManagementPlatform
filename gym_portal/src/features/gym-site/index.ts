// Public API of the "gym-site" feature: every gym's own website on its subdomain.
export { SiteFrame, SitePage, siteMetadata, type SiteParams } from './components/site-page';
export { getGymSite, siteCacheTag } from './api/gym-site-api';
export { TemplatePickerPage } from './components/template-picker-page';
export {
  isValidSubdomain,
  platformOrigin,
  siteOrigin,
  siteUrl,
  subdomainFromHost,
} from './lib/host';
export { isSiteTemplateId, SITE_TEMPLATES, type SiteTemplateId } from './types';
