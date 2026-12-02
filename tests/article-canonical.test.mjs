import assert from "node:assert/strict";
import test from "node:test";
import { articleCanonical } from "../ui/garden/article-canonical.mjs";

test("articleCanonical always names the blog address", () => {
  assert.equal(
    articleCanonical("how-to-protect-your-image-hosting-bill", "https://hedon.top", true),
    "https://hedon.top/blog/how-to-protect-your-image-hosting-bill/",
  );
  assert.equal(
    articleCanonical("building-in-public/ship-with-evidence", "https://hedon.top/", true),
    "https://hedon.top/blog/building-in-public/ship-with-evidence/",
  );
  assert.equal(
    articleCanonical("/go/go-gpm/", "https://example.com", false),
    "https://example.com/blog/go/go-gpm",
  );
});
