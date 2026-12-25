# Tasks — declarative-templates

- [x] 1 Zod schema for the description format; the compiler in `tools/template-compiler` with unit tests
- [x] 2 Nx `resume-templates:generate` target, with `--check` for drift; wire `--check` into CI
- [x] 3 Write `harvard.template.yaml`; generate beside the hand-written Harvard
- [x] 4 Parity: DOM comparison (display and authoring) over the conformance fixtures; PDF text and raster comparison
- [x] 5 Measure size against the success criteria; decide go / no-go
- [x] 6 If go: swap Harvard to the generated files, remove the parity test, document "Declarative templates" in `docs/template-contract.md`, teach the `template-author` agent
- [x] 7 Go: decided on the measured 3.7× reduction with identical output
- [x] 8 Keep the compiler inside the library: its own dependencies, package scripts, package-relative messages
