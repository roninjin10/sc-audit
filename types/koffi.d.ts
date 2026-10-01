// smthrs 0.35.0 publishes @smthrs/testing's .ts sources next to its .d.ts files,
// so tsc type-checks fakeAgent.ts, which imports the optional, undeclared `koffi`.
declare module "koffi";
