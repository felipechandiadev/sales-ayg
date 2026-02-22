// setup file executed before the Jest test suite
// we can apply any global mocks or environment tweaks here

// disable logging during tests to keep output clean
jest.spyOn(console, 'log').mockImplementation(() => {});
jest.spyOn(console, 'warn').mockImplementation(() => {});
jest.spyOn(console, 'error').mockImplementation(() => {});
