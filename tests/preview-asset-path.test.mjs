import assert from "node:assert/strict";
import test from "node:test";
import { repositoryContentPath } from "../app/lib/repository-path.mjs";
import { resolveSidecarPath } from "../ui/core/fence.mjs";

test("admin reads only Markdown under content/posts", () => {
  assert.equal(repositoryContentPath("posts/llm/kv.md"), "content/posts/llm/kv.md");
  for (const value of [
    "content/posts/../../.env.md",
    "posts/%2e%2e/secret.md",
    "posts/a%2fb.md",
    "posts/a\\b.md",
    "content/drafts/a.md",
    "content/posts/a.txt",
    "content/posts.md",
    "",
  ]) {
    assert.throws(() => repositoryContentPath(value), Error, value);
  }
});

test("resolves files in the attachment directory and the legacy directory beside the post", () => {
  assert.deepEqual(resolveSidecarPath("posts/redis/redis-datatype.md", "../../assets/redis/redis-datatype/bench.csv"), { path: "assets/redis/redis-datatype/bench.csv" });
  assert.deepEqual(resolveSidecarPath("posts/llm/kv.md", "../../assets/llm/kv/bench.csv"), { path: "assets/llm/kv/bench.csv" });
  assert.deepEqual(resolveSidecarPath("content/posts/a.md", "../assets/a/x.json"), { path: "content/assets/a/x.json" });
  assert.deepEqual(resolveSidecarPath("/site/content/posts/redis/note.md", "../../assets/redis/note/a.png"), { path: "/site/content/assets/redis/note/a.png" });
  assert.deepEqual(resolveSidecarPath("posts/llm/kv.md", "../../media/llm/kv/bench.csv", "content/media"), { path: "media/llm/kv/bench.csv" });
  assert.deepEqual(resolveSidecarPath("posts/llm/kv.md", "./kv/bench.csv"), { path: "posts/llm/kv/bench.csv" });
  assert.deepEqual(resolveSidecarPath("posts/llm/kv.md", "kv/img/a.png"), { path: "posts/llm/kv/img/a.png" });
  assert.deepEqual(resolveSidecarPath("content/posts/a.md", "./a/x.json"), { path: "content/posts/a/x.json" });
});

test("rejects anything outside that directory", () => {
  for (const relative of [
    "../kv/bench.csv",
    "../../assets/other/kv/bench.csv",
    "../../media/llm/kv/bench.csv",
    "./other/bench.csv",
    "./kv/../../secret.csv",
    "/etc/passwd",
    "https://example.com/a.csv",
    "file:///etc/passwd",
    "./kv",
    "./kv/",
    "",
  ]) {
    assert.ok(resolveSidecarPath("posts/llm/kv.md", relative).error, relative);
  }
  assert.ok(resolveSidecarPath("posts/llm/kv.txt", "./kv/a.csv").error);
});
