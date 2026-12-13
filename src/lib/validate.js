export class ToolInputError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ToolInputError';
  }
}

export function asObject(value, label = 'arguments') {
  if (value === undefined || value === null) return {};
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw new ToolInputError(`${label} must be a JSON object.`);
  }
  return value;
}

export function stringField(args, key, { required = false, min = 1, max = 512, pattern, label } = {}) {
  const value = args[key];
  const name = label || key;
  if (value === undefined || value === null || value === '') {
    if (required) throw new ToolInputError(`Missing required field "${name}".`);
    return undefined;
  }
  if (typeof value !== 'string') {
    throw new ToolInputError(`Field "${name}" must be a string.`);
  }
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    throw new ToolInputError(`Field "${name}" must be between ${min} and ${max} characters.`);
  }
  if (pattern && !pattern.test(trimmed)) {
    throw new ToolInputError(`Field "${name}" has an unexpected format.`);
  }
  return trimmed;
}

export function intField(args, key, { required = false, min = -Infinity, max = Infinity, fallback } = {}) {
  const value = args[key];
  if (value === undefined || value === null) {
    if (required) throw new ToolInputError(`Missing required field "${key}".`);
    return fallback;
  }
  if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isInteger(value)) {
    throw new ToolInputError(`Field "${key}" must be an integer.`);
  }
  if (value < min || value > max) {
    throw new ToolInputError(`Field "${key}" must be between ${min} and ${max}.`);
  }
  return value;
}

export function numberField(args, key, { required = false, min = -Infinity, max = Infinity, fallback } = {}) {
  const value = args[key];
  if (value === undefined || value === null) {
    if (required) throw new ToolInputError(`Missing required field "${key}".`);
    return fallback;
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ToolInputError(`Field "${key}" must be a number.`);
  }
  if (value < min || value > max) {
    throw new ToolInputError(`Field "${key}" must be between ${min} and ${max}.`);
  }
  return value;
}

export function booleanField(args, key, fallback = false) {
  const value = args[key];
  if (value === undefined || value === null) return fallback;
  if (typeof value !== 'boolean') {
    throw new ToolInputError(`Field "${key}" must be a boolean.`);
  }
  return value;
}

export function arrayField(args, key, { required = false, min = 0, max = Infinity, label } = {}) {
  const value = args[key];
  const name = label || key;
  if (value === undefined || value === null) {
    if (required) throw new ToolInputError(`Missing required field "${name}".`);
    return [];
  }
  if (!Array.isArray(value)) {
    throw new ToolInputError(`Field "${name}" must be an array.`);
  }
  if (value.length < min || value.length > max) {
    throw new ToolInputError(`Field "${name}" must contain between ${min} and ${max} items.`);
  }
  return value;
}

export function oneOf(value, allowed, fieldName) {
  if (!allowed.includes(value)) {
    throw new ToolInputError(`Field "${fieldName}" must be one of: ${allowed.join(', ')}.`);
  }
  return value;
}
