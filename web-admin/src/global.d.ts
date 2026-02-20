declare global {
  interface Global {
    __activeTab?: 'products' | 'categories' | 'units';
  }

  // Extend globalThis to include the custom property
  var globalThis: Global;
}

export {};