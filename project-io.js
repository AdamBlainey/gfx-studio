import { repairProject } from './project-schema.js';
import {
  projectToSessionSeed,
  sessionToProject
} from './project-session-adapter.js';

export const PROJECT_EXPORT_FORMAT_VERSION = 1;
export const PROJECT_EXPORT_FILE_EXTENSION = '.gfxproject.json';

// Pass 10E adds pure Project export/import helpers only. No UI, storage,
// localStorage, download/upload, or persistence behavior is implemented here.

export function exportProjectFromSession(session) {
  return sessionToProject(session);
}

export function serializeProject(projectOrSessionProject, options = {}) {
  const repairedProject = stripPortableExportRuntimeMetadata(repairProject(projectOrSessionProject));
  const spacing = options.pretty === false ? 0 : 2;
  const json = JSON.stringify(repairedProject, null, spacing);
  return options.trailingNewline === false ? json : `${json}\n`;
}

export function stripPortableExportRuntimeMetadata(projectInput) {
  const project = repairProject(projectInput);
  const metadata = isObject(project.metadata) ? { ...project.metadata } : {};
  delete metadata.sourceSessionId;

  return {
    ...project,
    metadata
  };
}

export function parseProjectJson(jsonInput) {
  if (typeof jsonInput !== 'string') {
    return invalidProjectResult('Project JSON must be a string.');
  }

  try {
    const parsed = JSON.parse(jsonInput);
    if (!isObject(parsed)) {
      return invalidProjectResult('Project JSON must contain an object.');
    }

    return {
      ok: true,
      project: repairProject(parsed),
      error: null
    };
  } catch (error) {
    return invalidProjectResult('Invalid project JSON.');
  }
}

export function importProjectToSessionSeed(jsonOrProjectInput) {
  const parsed = typeof jsonOrProjectInput === 'string'
    ? parseProjectJson(jsonOrProjectInput)
    : parseProjectObject(jsonOrProjectInput);

  if (!parsed.ok) {
    return {
      ok: false,
      project: null,
      sessionSeed: null,
      error: parsed.error
    };
  }

  return {
    ok: true,
    project: parsed.project,
    sessionSeed: projectToSessionSeed(parsed.project),
    error: null
  };
}

function parseProjectObject(input) {
  if (!isObject(input)) {
    return invalidProjectResult('Project import must contain an object.');
  }

  return {
    ok: true,
    project: repairProject(input),
    error: null
  };
}

function invalidProjectResult(error) {
  return {
    ok: false,
    project: null,
    error
  };
}

function isObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
