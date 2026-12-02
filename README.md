# object-depth-limiter-tools

Recursively copies an object down to a configurable maximum depth, replacing deeper nodes with a sentinel marker.

```js
import { limitDepth, DEPTH_LIMIT_SENTINEL } from 'object-depth-limiter-tools';

const data = {
  user: {
    name: 'Ada',
    address: { city: 'London', geo: { lat: 51.5, lon: -0.1 } },
  },
};

const safe = limitDepth(data, 2);
// {
//   user: {
//     name: 'Ada',
//     address: DEPTH_LIMIT_SENTINEL,
//   },
// }
```

The root is depth 0. `limitDepth(value, 0)` returns `DEPTH_LIMIT_SENTINEL` for any
plain object or array, and `limitDepth(value, 1)` copies the root while replacing
its immediate children. Non-plain objects (class instances, `Date`, `Map`, `Set`,
functions) are treated as leaf values and copied by reference; only plain objects
and arrays are traversed. The sentinel is a frozen, shared object, so identity
comparisons work across calls.

## Why this exists

Serializers such as `JSON.stringify` walk the entire object graph. When an object
contains a cycle or is simply deeper than the serializer's stack can handle, the
process throws `RangeError: Maximum call stack size exceeded` or produces output
that is too large to be useful. A depth limiter gives the caller a bounded,
serializable copy without having to know the shape of the input in advance.

The trade-off is that the copy is shallow in a specific way: any value deeper
than `maxDepth` is replaced by a single shared sentinel object rather than being
omitted or stringified. Callers who need to distinguish "truncated" from "a real
object that happens to look like the sentinel" should compare against
`DEPTH_LIMIT_SENTINEL` by identity. The sentinel is not a string or a special
symbol, so it survives `JSON.stringify` as `{"__depth_limit__":true}` — which is
intentional, because the goal is to keep the output valid JSON.

## The awkward edge

`limitDepth` only traverses plain objects and arrays. A `Date`, a class instance,
or a `Map` is returned by reference, so it is not depth-limited even if it
contains nested data. The alternative — cloning arbitrary objects — would
require guessing constructors and would silently break identity guarantees that
callers often rely on. If you need to limit a `Map`, convert it to a plain object
first.

## Performance

The window keeps a bounded buffer, so `push` is constant time and memory does not
grow with the length of the stream. `peak` and `trough` are linear in the window
size, which is the trade that keeps `push` cheap.

## Design notes

The window stores values eagerly rather than keeping running aggregates. Running
sums drift with floating point over long streams, and recomputing from a small
buffer is cheap enough that the drift is not worth the speed.

## Contributing

Issues and pull requests are welcome. Please keep the dependency list empty —
that constraint is the point of the project, not an oversight.

## Limitations

Values are coerced to floats, so very large integers lose precision. If you need
exact integer aggregates over a window, this is the wrong tool.

