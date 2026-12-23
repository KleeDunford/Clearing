/** What a test's document lacks, for the tests that run in one (*.web.test.tsx). */
const query = {
  matches: false,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
};
Object.assign(window, { IS_REACT_ACT_ENVIRONMENT: true, matchMedia: () => query });
// Nothing has a size in here, and in a browser what has no size is out of sight.
Element.prototype.getClientRects = () => [{}] as unknown as DOMRectList;
