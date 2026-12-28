import catalog from './freellm-catalog.json' with { type: 'json' };

export const FREELLM_URL = catalog.url;
export const FREELLM_MODELS = Object.freeze(catalog.models.map(model => model.id));
export const FREELLM_ROLES = new Map(catalog.models.map(model => [model.id, model.role]));
export const FREELLM_NAMES = new Map(catalog.models.map(model => [model.id, model.name]));
export const FREELLM_REPLACEMENTS = new Map(catalog.models.filter(model => model.replaces).flatMap(({ replaces, id, name }) => [replaces].flat().map(old => [old, { id, name }])));
export const SWARM_ORCHESTRATORS = Object.freeze(catalog.orchestrators);
