import type { SiteTemplateId } from '../types';
import { boutiqueTemplate } from './boutique';
import { classicTemplate } from './classic';
import { modernTemplate } from './modern';
import type { SiteTemplate } from './shared';

// The three website templates. They share the gym's data and the logic in ../lib and
// ../components, but each has its own frame and page layouts. Adding one: build its Shell and
// Page, then register it here and in SITE_TEMPLATES (types.ts).
export const templates: Record<SiteTemplateId, SiteTemplate> = {
  modern: modernTemplate,
  classic: classicTemplate,
  boutique: boutiqueTemplate,
};
