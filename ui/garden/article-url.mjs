/** Zero-dependency article URL validation shared by compile-time and client runtimes. */
export class ArticleContentError extends Error {
  constructor(message) {
    super(message);
    this.name = "ArticleContentError";
    this.code = "compose-content";
  }
}

export function articleUrl(value, image = false) {
  const url = String(value).trim();
  if (/[\u0000-\u0020\u007f\\]/u.test(url)) {
    throw new ArticleContentError("内容 URL 不能包含空白、控制字符或反斜线。");
  }
  if (
    url.startsWith("//") ||
    (/^[a-z][a-z0-9+.-]*:/iu.test(url) && !/^https?:/iu.test(url) && !(!image && /^(?:mailto|tel):/iu.test(url)))
  ) {
    throw new ArticleContentError("内容 URL 只支持 http(s)、相对路径、锚点，以及链接的 mailto/tel；不支持脚本或 data URL。");
  }
  return url;
}
