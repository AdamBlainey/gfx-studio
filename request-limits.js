export const DEFAULT_JSON_REQUEST_MAX_BYTES = 1024 * 1024;

export const PROJECT_DOCUMENT_MAX_BYTES = 5 * 1024 * 1024;
export const PROJECT_ASSET_MAX_BYTES = 2 * 1024 * 1024;
export const PROJECT_REQUEST_ENVELOPE_BYTES = 64 * 1024;
export const PROJECT_REQUEST_MAX_BYTES = PROJECT_DOCUMENT_MAX_BYTES + PROJECT_REQUEST_ENVELOPE_BYTES;

// A session seed wraps the repaired Project data with session metadata and
// runtime fields. Keep the allowance finite while accepting every valid
// persisted Project plus that bounded JSON envelope.
export const SESSION_SEED_REQUEST_ENVELOPE_BYTES = 256 * 1024;
export const SESSION_SEED_REQUEST_MAX_BYTES = PROJECT_DOCUMENT_MAX_BYTES + SESSION_SEED_REQUEST_ENVELOPE_BYTES;
