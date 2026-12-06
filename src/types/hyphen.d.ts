declare module "hyphen/ru" {
  /** Russian hyphenation (TeX ruhyph patterns) from the `hyphen` package. */
  const hyphen: {
    hyphenateSync: (
      text: string,
      options?: { hyphenChar?: string; minWordLength?: number },
    ) => string;
  };
  export default hyphen;
}
