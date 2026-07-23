/** Injectable identifier source, so use-cases don't call a global uuid(). */
export interface IdGenerator {
  newId(): string;
}
