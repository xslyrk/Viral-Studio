import { HOOK_AND_IMPACT_ELEMENTS } from './hookAndImpact.js';
import { PROOF_AND_DATA_ELEMENTS } from './proofAndData.js';
import { STORY_AND_FORMULA_ELEMENTS } from './storyAndFormula.js';
import { CONVERSION_AND_SOCIAL_ELEMENTS } from './conversionAndSocial.js';

export const CATEGORY_REGISTRIES = {
  hookAndImpact: HOOK_AND_IMPACT_ELEMENTS,
  proofAndData: PROOF_AND_DATA_ELEMENTS,
  storyAndFormula: STORY_AND_FORMULA_ELEMENTS,
  conversionAndSocial: CONVERSION_AND_SOCIAL_ELEMENTS
};

export const ELEMENT_REGISTRY = {
  ...HOOK_AND_IMPACT_ELEMENTS,
  ...PROOF_AND_DATA_ELEMENTS,
  ...STORY_AND_FORMULA_ELEMENTS,
  ...CONVERSION_AND_SOCIAL_ELEMENTS
};

export function resolveElementComponent(element) {
  if (!element) return null;
  const rendererId = element.baseElementId || element.elementId;
  return ELEMENT_REGISTRY[rendererId] || null;
}
