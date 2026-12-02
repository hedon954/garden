function schemaDate(value: string) {
  const day = String(value ?? "").match(/^(\d{4}-\d{2}-\d{2})/u);
  return day ? day[1] : value;
}

export function BlogPostingJsonLd({
  headline,
  description,
  datePublished,
  author,
  url,
}: {
  headline: string;
  description?: string;
  datePublished: string;
  author: string;
  url: string;
}) {
  const data = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline,
    description: description || undefined,
    datePublished: schemaDate(datePublished),
    author: { "@type": "Person", name: author },
    url,
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
