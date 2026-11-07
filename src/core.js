const SENTINEL_KEY = '__depth_limit__';

/**
 * A sentinel object used to mark nodes that were truncated because they
 * exceeded the configured maximum depth.
 *
 * The object is frozen so callers cannot accidentally mutate it and so it
 * can be safely shared across all truncated nodes.
 */
export const DEPTH_LIMIT_SENTINEL = Object.freeze({ [SENTINEL_KEY]: true });

/**
 * Returns true for values that are plain objects or arrays.
 *
 * Functions, Dates, RegExps, Maps, Sets, etc. are intentionally treated as
 * "leaf" values and copied by reference. Only plain objects and arrays are
 * traversed, because those are the structures that can form arbitrarily deep
 * trees in JSON-like data and cause stack overflows in serializers.
 */
function isTraversable(value) {
  return value !== null && typeof value === 'object' &&
    (Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype);
}

/**
 * Recursively copies `value` down to `maxDepth` levels, replacing any node
 * deeper than that with DEPTH_LIMIT_SENTINEL.
 *
 * Depth is counted from the root: the root is depth 0. A node at depth
 * `maxDepth` is copied, but its children (which would be at `maxDepth + 1`)
 * are replaced by the sentinel. This means `maxDepth: 0` returns the sentinel
 * for any traversable root, and `maxDepth: 1` copies the root and replaces its
 * immediate children.
 *
 * Non-traversable values are returned as-is (by reference). This keeps the
 * function cheap for primitive data and avoids cloning objects that the caller
 * may rely on being identical (e.g. class instances).
 *
 * @param {*} value - the value to copy
 * @param {number} maxDepth - non-negative integer maximum depth
 * @returns {*} a depth-limited copy of `value`
 * @throws {TypeError} if `maxDepth` is not a non-negative integer
 */
export function limitDepth(value, maxDepth) {
  if (!Number.isInteger(maxDepth) || maxDepth < 0) {
    throw new TypeError('maxDepth must be a non-negative integer');
  }
  return clone(value, 0, maxDepth);
}

function clone(value, currentDepth, maxDepth) {
  if (!isTraversable(value)) {
    return value;
  }
  if (currentDepth >= maxDepth) {
    return DEPTH_LIMIT_SENTINEL;
  }
  if (Array.isArray(value)) {
    const result = new Array(value.length);
    for (let i = 0; i < value.length; i++) {
      result[i] = clone(value[i], currentDepth + 1, maxDepth);
    }
    return result;
  }
  const result = {};
  for (const key of Object.keys(value)) {
    result[key] = clone(value[key], currentDepth + 1, maxDepth);
  }
  return result;
}
