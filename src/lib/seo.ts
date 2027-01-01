export const SITE_ORIGIN = 'https://bornobeejpublication.github.io';
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/assets/aistudio/Logo_Bornobeej_Publications_45cc5a3f.png`;

function setMetaByName(name: string, content: string): void {
  let el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setMetaByProperty(property: string, content: string): void {
  let el = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('property', property);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(url: string): void {
  let el = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', url);
}

export interface DocumentSeoInput {
  title: string;
  description: string;
  path?: string;
  image?: string;
  ogType?: 'website' | 'book' | 'profile';
  jsonLd?: Record<string, unknown>;
}

export function updateDocumentSeo(input: DocumentSeoInput): void {
  if (typeof document === 'undefined') return;

  const cleanPath = input.path && input.path.startsWith('/') ? input.path : '/';
  const canonicalUrl = `${SITE_ORIGIN}${cleanPath}`;
  const ogImage =
    input.image && !input.image.startsWith('data:')
      ? input.image.startsWith('http')
        ? input.image
        : `${SITE_ORIGIN}${input.image.startsWith('/') ? '' : '/'}${input.image}`
      : DEFAULT_OG_IMAGE;

  document.title = input.title;
  setMetaByName('description', input.description);
  setMetaByName('twitter:title', input.title);
  setMetaByName('twitter:description', input.description);
  setMetaByName('twitter:image', ogImage);

  setMetaByProperty('og:title', input.title);
  setMetaByProperty('og:description', input.description);
  setMetaByProperty('og:type', input.ogType ?? 'website');
  setMetaByProperty('og:url', canonicalUrl);
  setMetaByProperty('og:image', ogImage);

  setCanonicalLink(canonicalUrl);

  const scriptId = 'bornobeej-dynamic-jsonld';
  let script = document.getElementById(scriptId) as HTMLScriptElement | null;
  if (input.jsonLd) {
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(input.jsonLd);
  } else if (script) {
    script.remove();
  }
}
