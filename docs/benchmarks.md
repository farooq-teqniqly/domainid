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

### 0.1.0

- Commit: `17d503b81b3e8468bf2e7f915c9a606b0d8926ee`
- Date: 2027-01-02
- Runner: GitHub Actions ubuntu26 20261214.36.1
- CPU: Intel(R) Xeon(R) 6975P-C
- Runtime: Node.js 22.24.0

| Operation | Operations per second | Mean (ns) | p99 (ns) | Margin of error |
| --- | ---: | ---: | ---: | ---: |
| Generate | 421,335 | 2,373.4 | 8,386.6 | ±2.96% |
| Parse canonical | 3,776,687 | 264.8 | 390.0 | ±0.23% |
| Parse normalized | 2,562,729 | 390.2 | 591.0 | ±0.33% |
| Reject invalid | 3,779,472 | 264.6 | 386.0 | ±0.23% |
| Reject very long | 25,226,752 | 39.6 | 43.0 | ±0.12% |
