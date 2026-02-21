// Allow importing uuid without type errors when @types/uuid is not installed
// If you install @types/uuid later, you can remove this file.

declare module 'uuid' {
  export function v4(): string;
  export function v1(): string;
  export function validate(id: string): boolean;
  export function version(id: string): number;
}
