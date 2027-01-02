# Benchmarks

How fast each release of each library was, newest first. The numbers are informational: a slow result
never blocks a release. [`releasing.md`](releasing.md) says how an entry is made.

## Reading the results

**Results from different CPUs are not directly comparable.** GitHub can assign different hardware to
each run, so check that two entries name the same CPU before comparing them. Even then, other work on
the same machine can change a result.

| Operation | Input |
| --- | --- |
| Generate | None |
| Parse canonical | A Canonical ID |
| Parse normalized | A lowercase ID with `O`, `I` or `L` in its Body |
| Reject invalid | An invalid ID of ordinary length |
| Reject very long | A hostile string of 1,000,000 characters |

Every operation uses the default Body length of 10.

- **Mean** and **p99** are in nanoseconds per call. 99% of calls were at least as fast as the p99.
- **Operations per second** is one second divided by the mean.
- **Margin of error** is the 95% confidence interval of the mean, as a percentage of it.

The JavaScript benchmarks time each call on its own, so the time includes reading the clock. That is
a large part of the fastest results, such as Reject very long.

## JavaScript

No release has been benchmarked yet.
