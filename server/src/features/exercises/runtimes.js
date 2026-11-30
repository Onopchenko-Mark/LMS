// Exercise language -> Piston package (installed by `npm run runner:install`). Piston runs each
// one under our language name (node provides "javascript").
export const RUNTIMES = {
  javascript: { package: "node", version: "20.11.1" },
  python: { package: "python", version: "3.12.0" },
  java: { package: "java", version: "15.0.2" },
};
