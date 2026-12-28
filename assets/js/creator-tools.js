// SaveMyVideo — creator tools (pure logic, shared by browser + Node tests).
// Thumbnail image URLs + a client-side title/tag/description TEMPLATE
// generator. No APIs, no AI claims, no video stream/download extraction.
import { isValidVideoId } from './youtube-url.js';

/* ---------- Thumbnail download ---------- */

export const THUMBNAIL_SIZES = [
  { key: 'maxresdefault', label: 'HD 1280×720', fileSuffix: 'hd', note: 'May not exist for every video' },
  { key: 'sddefault', label: 'SD 640×480', fileSuffix: 'sd', note: '' },
  { key: 'hqdefault', label: 'HQ 480×360', fileSuffix: 'hq', note: '' },
  { key: 'mqdefault', label: 'MQ 320×180', fileSuffix: 'mq', note: '' },
];

export function thumbnailUrls(videoId) {
  if (!isValidVideoId(videoId)) return [];
  return THUMBNAIL_SIZES.map((size) => ({
    ...size,
    url: `https://i.ytimg.com/vi/${videoId}/${size.key}.jpg`,
    filename: `${videoId}-thumbnail-${size.fileSuffix}.jpg`,
  }));
}

/* ---------- YouTube Studio shortcut ---------- */

// Standard Studio video edit URL pattern. Download itself lives in the
// video's ⋮ (options) menu in Studio / Content list — this only deep-links
// the owner to their own video's Studio page.
export function studioEditUrl(videoId) {
  if (!isValidVideoId(videoId)) return 'https://studio.youtube.com';
  return `https://studio.youtube.com/video/${videoId}/edit`;
}

/* ---------- Title / tag / description template generator ---------- */

export const CONTENT_TYPES = ['facts-shorts', 'documentary', 'money-story', 'how-to', 'review'];
export const LANGUAGES = ['en', 'hi'];

function cleanTopic(topic) {
  return String(topic || '').replace(/\s+/g, ' ').trim().slice(0, 90);
}
function titleCase(text) {
  return text.replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

const TITLE_TEMPLATES = {
  en: {
    'facts-shorts': [
      (t) => `${titleCase(t)} — The Fact Nobody Told You 😲`,
      (t) => `You Won't Believe This About ${titleCase(t)}!`,
      (t) => `${titleCase(t)} Explained in 30 Seconds`,
      (t) => `Stop Scrolling: ${titleCase(t)} Will Shock You`,
      (t) => `3 Hidden Facts About ${titleCase(t)} #shorts`,
    ],
    documentary: [
      (t) => `${titleCase(t)}: The Untold Story`,
      (t) => `Inside ${titleCase(t)} — A Complete Documentary`,
      (t) => `The Truth Behind ${titleCase(t)}`,
      (t) => `${titleCase(t)} Explained: History, Facts & Secrets`,
      (t) => `How ${titleCase(t)} Changed Everything`,
    ],
    'money-story': [
      (t) => `He Tried ${titleCase(t)}… Then Reality Hit`,
      (t) => `The Hidden Cost of ${titleCase(t)}`,
      (t) => `How ${titleCase(t)} Quietly Drained His Savings`,
      (t) => `${titleCase(t)}: A Money Story With a Twist`,
      (t) => `She Thought ${titleCase(t)} Was Smart. She Was Wrong.`,
    ],
    'how-to': [
      (t) => `How to ${t} (Step by Step for Beginners)`,
      (t) => `${titleCase(t)} Tutorial — Easy Method That Works`,
      (t) => `Do This Before You ${titleCase(t)}`,
      (t) => `${titleCase(t)} in 5 Simple Steps`,
      (t) => `The Beginner's Guide to ${titleCase(t)}`,
    ],
    review: [
      (t) => `${titleCase(t)} Review — Honest Verdict After 30 Days`,
      (t) => `Is ${titleCase(t)} Worth It? Pros, Cons & Truth`,
      (t) => `${titleCase(t)}: Don't Buy Before Watching This`,
      (t) => `I Tested ${titleCase(t)} So You Don't Have To`,
      (t) => `${titleCase(t)} Full Review (What Nobody Mentions)`,
    ],
  },
  hi: {
    'facts-shorts': [
      (t) => `${t} — ये बात आपको कोई नहीं बताएगा 😲`,
      (t) => `${t} का ऐसा सच, यकीन नहीं होगा!`,
      (t) => `सिर्फ़ 30 सेकंड में समझो: ${t}`,
      (t) => `रुको! ${t} के बारे में ये जानना ज़रूरी है`,
      (t) => `${t} के 3 छिपे हुए तथ्य #shorts`,
    ],
    documentary: [
      (t) => `${t}: अनकही कहानी`,
      (t) => `${t} के अंदर की पूरी सच्चाई | Documentary`,
      (t) => `${t} के पीछे छिपा सच`,
      (t) => `${t} समझो आसान भाषा में — इतिहास और रहस्य`,
      (t) => `कैसे ${t} ने सब कुछ बदल दिया`,
    ],
    'money-story': [
      (t) => `उसने ${t} आज़माया… फिर असलियत सामने आई`,
      (t) => `${t} की छिपी हुई कीमत`,
      (t) => `कैसे ${t} ने चुपचाप उसकी बचत खत्म कर दी`,
      (t) => `${t}: पैसों की एक कहानी, बड़े ट्विस्ट के साथ`,
      (t) => `उसे लगा ${t} समझदारी है। वो गलत थी।`,
    ],
    'how-to': [
      (t) => `${t} कैसे करें (शुरुआत करने वालों के लिए आसान तरीका)`,
      (t) => `${t} ट्यूटोरियल — आसान तरीका जो सच में काम करता है`,
      (t) => `${t} करने से पहले ये ज़रूर जान लो`,
      (t) => `सिर्फ़ 5 आसान स्टेप में ${t}`,
      (t) => `${t} की पूरी गाइड — बिल्कुल शुरुआत से`,
    ],
    review: [
      (t) => `${t} रिव्यू — 30 दिन इस्तेमाल के बाद ईमानदार राय`,
      (t) => `क्या ${t} लेना सही है? फायदे, नुकसान और सच`,
      (t) => `${t}: ये वीडियो देखे बिना मत खरीदना`,
      (t) => `मैंने ${t} टेस्ट किया ताकि आपको न करना पड़े`,
      (t) => `${t} पूरा रिव्यू (जो कोई नहीं बताता)`,
    ],
  },
};

const TAG_SUFFIXES = {
  en: {
    'facts-shorts': ['facts', 'amazing facts', 'did you know', 'shorts', 'viral shorts', 'fact shorts', 'interesting facts', 'knowledge', 'trivia', 'learn in 30 seconds'],
    documentary: ['documentary', 'explained', 'untold story', 'history', 'full documentary', 'facts', 'deep dive', 'story', 'educational', 'documentary film'],
    'money-story': ['money story', 'personal finance', 'money lessons', 'finance story', 'savings', 'budgeting', 'money mistakes', 'financial story', 'story time', 'money tips'],
    'how-to': ['how to', 'tutorial', 'step by step', 'for beginners', 'easy method', 'guide', 'tips and tricks', 'how to guide', 'learn', 'diy'],
    review: ['review', 'honest review', 'worth it', 'pros and cons', 'unboxing', 'tested', 'buying guide', 'full review', 'verdict', 'before you buy'],
  },
  hi: {
    'facts-shorts': ['facts hindi', 'रोचक तथ्य', 'क्या आप जानते हैं', 'shorts', 'hindi shorts', 'ज्ञान', 'amazing facts hindi', 'fact video', 'जानकारी', 'viral shorts hindi'],
    documentary: ['documentary hindi', 'hindi documentary', 'पूरी कहानी', 'इतिहास', 'explained hindi', 'सच्चाई', 'educational hindi', 'कहानी', 'deep dive hindi', 'जानकारी'],
    'money-story': ['money story hindi', 'पैसे की कहानी', 'personal finance hindi', 'बचत', 'money lessons hindi', 'finance kahani', 'पैसा', 'budget tips hindi', 'story hindi', 'आर्थिक कहानी'],
    'how-to': ['how to hindi', 'कैसे करें', 'tutorial hindi', 'आसान तरीका', 'step by step hindi', 'guide hindi', 'tips hindi', 'सीखो', 'beginners guide hindi', 'जानकारी'],
    review: ['review hindi', 'honest review hindi', 'क्या लेना चाहिए', 'फायदे नुकसान', 'unboxing hindi', 'tested hindi', 'buying guide hindi', 'पूरा रिव्यू', 'verdict hindi', 'खरीदने से पहले'],
  },
};

function buildTags(topic, language, type) {
  const lower = topic.toLowerCase();
  const words = lower.split(' ').filter((w) => w.length > 2);
  const candidates = [
    lower,
    `${lower} ${language === 'hi' ? 'hindi' : 'explained'}`,
    ...TAG_SUFFIXES[language][type].map((s) => (s.includes(' ') || /[^\x00-\x7F]/.test(s) ? s : `${lower} ${s}`)),
    ...words,
    ...TAG_SUFFIXES[language][type].slice(0, 5).map((s) => `${lower} ${s}`),
    language === 'hi' ? 'hindi video' : 'youtube video',
    'creator tips',
  ];
  const seen = new Set();
  const tags = [];
  for (const raw of candidates) {
    const tag = raw.replace(/\s+/g, ' ').trim();
    const key = tag.toLowerCase();
    if (!tag || seen.has(key) || tag.length > 60) continue;
    seen.add(key);
    tags.push(tag);
    if (tags.length >= 20) break;
  }
  return tags;
}

function buildHashtags(topic, language, type) {
  const compact = topic.replace(/[^\p{L}\p{N}]+/gu, '');
  const typeTag = {
    'facts-shorts': '#shorts', documentary: '#documentary', 'money-story': '#moneystory',
    'how-to': '#howto', review: '#review',
  }[type];
  const langTag = language === 'hi' ? '#hindi' : '#learn';
  return [...new Set([compact ? `#${compact}` : '', typeTag, langTag, '#creator'].filter(Boolean))];
}

function buildDescription(topic, language, type, hashtags) {
  const T = titleCase(topic);
  if (language === 'hi') {
    return [
      `${topic} — इस वीडियो में हम आसान भाषा में पूरी जानकारी देंगे। अंत तक ज़रूर देखें!`,
      '',
      '[यहाँ 2-3 लाइन में बताएं कि दर्शक को इस वीडियो से क्या मिलेगा]',
      '',
      '⏱ अध्याय (Chapters):',
      '00:00 शुरुआत',
      '00:30 मुख्य जानकारी',
      '02:00 महत्वपूर्ण बातें',
      '04:00 निष्कर्ष',
      '',
      '👍 वीडियो पसंद आए तो Like करें, चैनल Subscribe करें और Bell आइकन दबाएं।',
      '💬 अपनी राय Comment में बताएं।',
      '',
      hashtags.join(' '),
    ].join('\n');
  }
  return [
    `${T} — in this video we break it down in simple, clear steps. Watch till the end!`,
    '',
    '[Add 2–3 lines here: what will the viewer learn or gain from this video?]',
    '',
    '⏱ Chapters:',
    '00:00 Intro',
    '00:30 The main idea',
    '02:00 Key points',
    '04:00 Conclusion',
    '',
    '👍 If this helped you, like the video, subscribe, and tap the bell icon.',
    '💬 Tell us your thoughts in the comments.',
    '',
    hashtags.join(' '),
  ].join('\n');
}

/**
 * Generate a creator pack from templates. Returns
 * { ok:true, topic, language, type, titles[5], tags[15..20], hashtags, description }
 * or { ok:false, message } for an empty topic.
 */
export function generateCreatorPack({ topic, language = 'en', type = 'facts-shorts' } = {}) {
  const clean = cleanTopic(topic);
  if (!clean) return { ok: false, message: 'Enter a topic or a few keywords first — for example “gold in e-waste” or “saving money”.' };
  const lang = LANGUAGES.includes(language) ? language : 'en';
  const kind = CONTENT_TYPES.includes(type) ? type : 'facts-shorts';
  const titles = TITLE_TEMPLATES[lang][kind].map((fn) => fn(clean));
  const tags = buildTags(clean, lang, kind);
  const hashtags = buildHashtags(clean, lang, kind);
  return {
    ok: true,
    topic: clean,
    language: lang,
    type: kind,
    titles,
    tags,
    hashtags,
    description: buildDescription(clean, lang, kind, hashtags),
  };
}
