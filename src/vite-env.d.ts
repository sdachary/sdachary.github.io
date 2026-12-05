/// <reference types="vite/client" />
/// <reference types="react" />
/// <reference types="react-dom" />

declare module '*.css' {
  const content: string;
  export default content;
}

declare module '*.mjs' {
  const content: any;
  export default content;
}