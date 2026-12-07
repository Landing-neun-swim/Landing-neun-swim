import { config } from './config.js';

// "<" dilolos agar data tidak bisa menutup tag <script> lebih awal.
const toJson = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');

function build(path, title, description, robots, jsonLd = []) {
  return {
    title,
    description,
    canonical: `${config.baseUrl}${path}`,
    robots,
    ogImage: `${config.baseUrl}/og-image.png`,
    jsonLd: jsonLd.map(toJson),
  };
}

/** Halaman yang boleh diindeks. */
export const page = (path, title, description, jsonLd) =>
  build(path, title, description, 'index, follow, max-image-preview:large', jsonLd);

/** Halaman privat/transaksional: tidak diindeks. */
export const noindex = (path, title) =>
  build(path, title, 'Neun Swimming Registration System', 'noindex, nofollow');

/** WebSite + SportsActivityLocation untuk beranda. Field kontak hanya dimasukkan bila diisi. */
export function homeJsonLd(description) {
  const { email, phone, address, city } = config.contact;
  const org = {
    '@context': 'https://schema.org',
    '@type': 'SportsActivityLocation',
    name: config.siteName,
    url: `${config.baseUrl}/`,
    image: `${config.baseUrl}/og-image.png`,
    description,
  };
  if (email) org.email = email;
  if (phone) org.telephone = phone;
  if (address || city) {
    org.address = {
      '@type': 'PostalAddress',
      ...(address ? { streetAddress: address } : {}),
      ...(city ? { addressLocality: city } : {}),
      addressCountry: 'ID',
    };
  }
  return [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: config.siteName, url: `${config.baseUrl}/`, inLanguage: 'id-ID' },
    org,
  ];
}

export const breadcrumb = (name, path) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${config.baseUrl}/` },
    { '@type': 'ListItem', position: 2, name, item: `${config.baseUrl}${path}` },
  ],
});

export const faqPage = (faqs) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({
    '@type': 'Question',
    name: f.question,
    acceptedAnswer: { '@type': 'Answer', text: f.answer },
  })),
});
