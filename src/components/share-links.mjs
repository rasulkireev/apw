// Share targets receive each value as one encoded query parameter, so titles and
// descriptions containing "&", "#", "?" or "+" reach the service intact.
const AUTHOR = 'Rasul Kireev';

function query(base, params) {
  const pairs = Object.entries(params).map(
    ([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value ?? ''))}`,
  );
  return `${base}?${pairs.join('&')}`;
}

export function buildShareLinks({ title = '', url = '', text = '' }) {
  const shareUrl = String(url);
  return {
    hackerNews: query('https://news.ycombinator.com/submitlink', { u: shareUrl, t: title }),
    twitter: query('https://twitter.com/intent/tweet/', { text: `${title} @rasulkireev`, url: shareUrl }),
    email: query('mailto:', { subject: title, body: `${text} ${shareUrl}`.trim() }),
    reddit: query('https://reddit.com/submit/', { url: shareUrl, resubmit: 'true', title: `${title} by ${AUTHOR}` }),
    linkedIn: query('https://www.linkedin.com/shareArticle', { mini: 'true', url: shareUrl, title: `${title} by ${AUTHOR}`, summary: text }),
    telegram: query('https://telegram.me/share/url', { text: `${title} by ${AUTHOR}`, url: shareUrl }),
    facebook: query('https://facebook.com/sharer/sharer.php', { u: shareUrl }),
  };
}
