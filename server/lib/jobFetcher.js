import dns from 'node:dns/promises';
import net from 'node:net';

function isPrivateOrLoopbackIp(ip) {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    return false;
  }
  const lower = ip.toLowerCase();
  return lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80');
}

function decodeHtmlEntities(str = '') {
  return str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x27;/gi, "'");
}

function stripHtml(html = '') {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMeta(html, attrName, attrValue) {
  const rx = new RegExp(`<meta[^>]+${attrName}=["']${attrValue}["'][^>]+content=["']([\\s\\S]*?)["']`, 'i');
  const rxRev = new RegExp(`<meta[^>]+content=["']([\\s\\S]*?)["'][^>]+${attrName}=["']${attrValue}["']`, 'i');
  const match = html.match(rx) || html.match(rxRev);
  return match ? decodeHtmlEntities(match[1]).trim() : '';
}

function extractJobPostingJsonLd(html) {
  const scripts = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const m of scripts) {
    try {
      const parsed = JSON.parse(m[1].trim());
      const items = Array.isArray(parsed) ? parsed : parsed?.['@graph'] ? parsed['@graph'] : [parsed];
      for (const item of items) {
        if (item && (item['@type'] === 'JobPosting' || (Array.isArray(item['@type']) && item['@type'].includes('JobPosting')))) {
          return {
            title: String(item.title || '').trim(),
            company: String(item.hiringOrganization?.name || '').trim(),
            description: stripHtml(String(item.description || '')),
          };
        }
      }
    } catch {
      // ignore malformed JSON-LD block
    }
  }
  return null;
}

export async function fetchJobPostingFromUrl(rawUrl) {
  let parsedUrl;
  try {
    parsedUrl = new URL(String(rawUrl || '').trim());
  } catch {
    throw new Error('Please enter a valid URL starting with https://');
  }

  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw new Error('Only http and https URLs are supported.');
  }

  const hostLower = parsedUrl.hostname.toLowerCase();
  if (hostLower === 'localhost' || hostLower.endsWith('.local')) {
    throw new Error('Local or private network URLs are not allowed.');
  }

  try {
    const records = await dns.lookup(parsedUrl.hostname, { all: true });
    if (records.some((r) => isPrivateOrLoopbackIp(r.address))) {
      throw new Error('Private or internal IP addresses are not allowed.');
    }
  } catch (err) {
    if (err.message.includes('not allowed')) throw err;
    throw new Error(`Could not resolve host "${parsedUrl.hostname}".`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(parsedUrl.toString(), {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    const html = await response.text();
    const isLinkedIn = hostLower.includes('linkedin.com');
    const authWallDetected =
      response.status === 999 ||
      response.status === 401 ||
      response.status === 403 ||
      /authwall|sign in to view|join linkedin|security verification/i.test(html.slice(0, 5000));

    const jsonLd = extractJobPostingJsonLd(html);
    const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '';
    const ogTitle = extractMeta(html, 'property', 'og:title');
    const ogDesc = extractMeta(html, 'property', 'og:description') || extractMeta(html, 'name', 'description');

    const title = jsonLd?.title || ogTitle || decodeHtmlEntities(titleTag).trim();
    const company = jsonLd?.company || '';
    const bodyText = jsonLd?.description || stripHtml(html);

    let combinedText = '';
    if (jsonLd?.description && jsonLd.description.length > 80) {
      combinedText = `${title ? `Role: ${title}\n` : ''}${company ? `Company: ${company}\n` : ''}${jsonLd.description}`;
    } else if (!authWallDetected && bodyText.length > 140) {
      combinedText = `${title ? `Role: ${title}\n` : ''}${ogDesc ? `${ogDesc}\n\n` : ''}${bodyText}`;
    } else if (ogDesc && ogDesc.length > 50 && !/sign in|log in|join linkedin/i.test(ogDesc)) {
      combinedText = `${title ? `Role: ${title}\n` : ''}${ogDesc}`;
    }

    if (!combinedText || combinedText.length < 60) {
      return {
        fetched: false,
        requiresManualPaste: true,
        url: parsedUrl.toString(),
        title: title && !/sign in|linkedin login/i.test(title) ? title : '',
        company,
        jobText: '',
        message: isLinkedIn
          ? 'LinkedIn requires sign-in to read full job details directly. Please copy-paste the job description text below.'
          : 'Could not extract full job text from this URL. Please copy-paste the job description below.',
      };
    }

    return {
      fetched: true,
      requiresManualPaste: false,
      url: parsedUrl.toString(),
      title: title.slice(0, 160),
      company: company.slice(0, 100),
      jobText: combinedText.slice(0, 6000),
      message: `Loaded job details${title ? ` for "${title.slice(0, 70)}"` : ''}.`,
    };
  } catch (err) {
    return {
      fetched: false,
      requiresManualPaste: true,
      url: parsedUrl.toString(),
      title: '',
      company: '',
      jobText: '',
      message: `Unable to fetch URL (${err.name === 'AbortError' ? 'timed out' : err.message}). Paste the job description below instead.`,
    };
  } finally {
    clearTimeout(timeout);
  }
}
