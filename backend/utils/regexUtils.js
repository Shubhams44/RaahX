/**
 * Escapes special RegExp metacharacters to prevent ReDoS or malformed regex errors.
 */
const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export { escapeRegex };

