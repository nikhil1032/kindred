import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_FILE = path.join(__dirname, 'data.json');
const PORT = process.env.PORT || 3100;

// Core professionalized support groups
const GROUPS = [
  {
    id: 'workplace-burnout',
    name: 'Workplace Stress & Burnout Recovery',
    shortName: 'Burnout Recovery',
    category: 'Career & Wellbeing',
    description:
      'Support for professionals navigating chronic exhaustion, imposter syndrome, work-life imbalance, and career fatigue.',
    keywords: [
      'work', 'job', 'boss', 'manager', 'burnout', 'burnt out', 'burned out',
      'office', 'career', 'deadline', 'overtime', 'exhausted', 'workplace',
      'coworker', 'colleague', 'workload', 'promotion', 'layoff', 'corporate',
      'meetings', 'email', 'hustle', 'fatigue', 'tired of working'
    ]
  },
  {
    id: 'relationship-wellness',
    name: 'Relationship & Interpersonal Wellness',
    shortName: 'Relationships',
    category: 'Connection & Boundaries',
    description:
      'Safe space for navigating communication breakdowns, trust, breakup recovery, intimacy, and healthy boundaries.',
    keywords: [
      'partner', 'boyfriend', 'girlfriend', 'spouse', 'husband', 'wife',
      'relationship', 'marriage', 'dating', 'breakup', 'broke up', 'divorce',
      'cheat', 'trust', 'lonely', 'love', 'communication', 'argument',
      'ex', 'romantic', 'jealous', 'attachment', 'toxic partner'
    ]
  },
  {
    id: 'family-dynamics',
    name: 'Family Dynamics & Support',
    shortName: 'Family Support',
    category: 'Home & Caregiving',
    description:
      'Guidance for addressing family conflict, parenting or caregiving stress, generational boundaries, and household harmony.',
    keywords: [
      'family', 'parent', 'parents', 'mom', 'mother', 'dad', 'father',
      'sibling', 'brother', 'sister', 'child', 'children', 'kids', 'teen',
      'caregiver', 'caregiving', 'in-law', 'household', 'relatives', 'home',
      'elderly', 'upbringing', 'estranged'
    ]
  },
  {
    id: 'gambling-recovery',
    name: 'Gambling Recovery & Financial Wellness',
    shortName: 'Gambling Recovery',
    category: 'Behavioral Recovery',
    description:
      'Confidential peer support for overcoming betting or wagering urges, managing triggers, and rebuilding financial stability.',
    keywords: [
      'gamble', 'gambling', 'bet', 'betting', 'casino', 'poker', 'slots',
      'sportsbook', 'wager', 'lottery', 'scratch', 'crypto trading', 'debt',
      'lost money', 'chasing losses', 'odds', 'parlay', 'roulette', 'blackjack'
    ]
  },
  {
    id: 'smoking-cessation',
    name: 'Nicotine & Smoking Cessation',
    shortName: 'Smoking Cessation',
    category: 'Health & Habits',
    description:
      'Evidence-informed peer accountability for quitting cigarettes, vaping, and nicotine dependence one day at a time.',
    keywords: [
      'smoke', 'smoking', 'cigarette', 'cigarettes', 'vape', 'vaping',
      'nicotine', 'tobacco', 'juul', 'iqos', 'cigar', 'pack a day',
      'craving', 'quit smoking', 'lungs', 'lighter', 'patch', 'gum'
    ]
  }
];

// Fallback templates when no existing core group is a strong match
const FALLBACK_THEMES = [
  {
    id: 'anxiety-stress-management',
    name: 'Anxiety & Stress Management Circle',
    shortName: 'Anxiety & Stress',
    category: 'Emotional Wellbeing',
    description:
      'A dedicated circle for managing persistent worry, panic, overwhelm, and grounding techniques with peers.',
    keywords: ['anxiety', 'anxious', 'panic', 'worry', 'overwhelmed', 'nervous', 'phobia', 'restless', 'stress']
  },
  {
    id: 'grief-life-transitions',
    name: 'Grief & Life Transitions Support',
    shortName: 'Grief & Transitions',
    category: 'Emotional Wellbeing',
    description:
      'Compassionate peer support for processing loss, bereavement, relocation, or major life changes.',
    keywords: ['grief', 'loss', 'died', 'passed away', 'bereavement', 'mourning', 'moving', 'transition']
  },
  {
    id: 'sleep-rest-restoration',
    name: 'Sleep & Restorative Habits Circle',
    shortName: 'Sleep & Rest',
    category: 'Health & Habits',
    description:
      'Peer accountability and practical routines for overcoming insomnia, irregular sleep, and nighttime rumination.',
    keywords: ['sleep', 'insomnia', 'awake', 'nightmare', 'cant sleep', "can't sleep", 'restless night']
  },
  {
    id: 'academic-student-support',
    name: 'Academic & Student Pressure Support',
    shortName: 'Student Support',
    category: 'Education & Growth',
    description:
      'Support for students navigating exam anxiety, thesis pressure, procrastination, and academic expectations.',
    keywords: ['exam', 'study', 'studying', 'university', 'college', 'school', 'thesis', 'grades', 'professor']
  }
];

const GENERAL_FALLBACK_GROUP = {
  id: 'general-wellness-circle',
  name: 'General Emotional Wellness & Peer Support',
  shortName: 'General Wellness',
  category: 'Open Peer Circle',
  description:
    'An open, welcoming support circle for life challenges that span multiple areas or fall outside specialized groups.',
  isCustom: true
};

// In-memory demo store (seeded with demo users)
const users = new Map([
  [
    'alex@kindred.app',
    {
      id: 'usr_demo_1',
      name: 'Alex Morgan',
      email: 'alex@kindred.app',
      password: 'password123',
      groupId: 'workplace-burnout',
      groupIds: ['workplace-burnout', 'relationship-wellness'],
      callConsent: { audio: true, video: true },
      createdAt: Date.now() - 86400000 * 5
    }
  ],
  [
    'quietcedar@kindred.app',
    {
      id: 'usr_demo_2',
      name: 'QuietCedar',
      email: 'quietcedar@kindred.app',
      password: 'password123',
      groupId: 'workplace-burnout',
      groupIds: ['workplace-burnout'],
      callConsent: { audio: true, video: false },
      createdAt: Date.now() - 86400000 * 3
    }
  ],
  [
    'softlantern@kindred.app',
    {
      id: 'usr_demo_3',
      name: 'SoftLantern',
      email: 'softlantern@kindred.app',
      password: 'password123',
      groupId: 'workplace-burnout',
      groupIds: ['workplace-burnout', 'smoking-cessation'],
      callConsent: { audio: true, video: true },
      createdAt: Date.now() - 86400000 * 2
    }
  ]
]);

const onlineUsers = new Map();
const callInvites = new Map();
const rtcSignals = new Map();

function markUserOnline(user) {
  if (!user?.id) return;
  onlineUsers.set(user.id, {
    userId: user.id,
    name: user.name || 'Peer',
    groupIds: resolveUserGroups(user).map((g) => g.id),
    callConsent: user.callConsent || { audio: false, video: false },
    lastSeen: Date.now()
  });
}

function findUserById(userId) {
  for (const u of users.values()) {
    if (u.id === userId) return u;
  }
  return null;
}

function resolveUserGroups(user) {
  const ids = Array.isArray(user.groupIds) && user.groupIds.length > 0
    ? user.groupIds
    : [user.groupId].filter(Boolean);
  const resolved = ids
    .map((id) => GROUPS.find((g) => g.id === id))
    .filter(Boolean);
  return resolved.length > 0 ? resolved : [GROUPS[0]];
}

// Pre-seeded messages per group
const messagesByGroup = new Map([
  [
    'workplace-burnout',
    [
      {
        id: 'msg_wb_1',
        groupId: 'workplace-burnout',
        author: 'Circle Notice',
        role: 'system',
        content: 'Peer-to-peer space · Protected by automated AI abuse moderation. What is shared here stays here.',
        createdAt: Date.now() - 3600000 * 2
      },
      {
        id: 'msg_wb_2',
        groupId: 'workplace-burnout',
        author: 'QuietCedar',
        role: 'user',
        content: 'Honestly, I have been staring at my laptop all week and even replying to one email feels exhausting.',
        createdAt: Date.now() - 1800000
      },
      {
        id: 'msg_wb_3',
        groupId: 'workplace-burnout',
        author: 'SoftLantern',
        role: 'user',
        content: 'You are definitely not alone in that. Taking a 10-minute walk without checking Slack helped me a tiny bit yesterday.',
        createdAt: Date.now() - 900000
      }
    ]
  ],
  [
    'relationship-wellness',
    [
      {
        id: 'msg_rw_1',
        groupId: 'relationship-wellness',
        author: 'Circle Notice',
        role: 'system',
        content: 'Peer-to-peer space · Protected by automated AI abuse moderation.',
        createdAt: Date.now() - 3600000
      },
      {
        id: 'msg_rw_2',
        groupId: 'relationship-wellness',
        author: 'WarmPebble',
        role: 'user',
        content: 'Setting boundaries without feeling guilty is something I am still learning every day.',
        createdAt: Date.now() - 1200000
      }
    ]
  ],
  [
    'family-dynamics',
    [
      {
        id: 'msg_fd_1',
        groupId: 'family-dynamics',
        author: 'Circle Notice',
        role: 'system',
        content: 'Peer-to-peer space · Protected by automated AI abuse moderation.',
        createdAt: Date.now() - 3600000
      }
    ]
  ],
  [
    'gambling-recovery',
    [
      {
        id: 'msg_gr_1',
        groupId: 'gambling-recovery',
        author: 'Circle Notice',
        role: 'system',
        content: 'Peer-to-peer space · Protected by automated AI abuse moderation. One day at a time.',
        createdAt: Date.now() - 3600000
      }
    ]
  ],
  [
    'smoking-cessation',
    [
      {
        id: 'msg_sc_1',
        groupId: 'smoking-cessation',
        author: 'Circle Notice',
        role: 'system',
        content: 'Peer-to-peer space · Protected by automated AI abuse moderation.',
        createdAt: Date.now() - 3600000
      }
    ]
  ]
]);

function saveData() {
  try {
    const payload = {
      groups: GROUPS,
      users: Array.from(users.entries()),
      messages: Array.from(messagesByGroup.entries())
    };
    const tmpFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(payload, null, 2), 'utf8');
    fs.renameSync(tmpFile, DATA_FILE);
  } catch (err) {
    console.error('Failed to save data.json:', err.message);
  }
}

function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    saveData();
    return;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);

    if (Array.isArray(parsed.groups)) {
      for (const g of parsed.groups) {
        if (g?.id && !GROUPS.some((existing) => existing.id === g.id)) {
          GROUPS.push(g);
        }
      }
    }
    if (Array.isArray(parsed.users)) {
      users.clear();
      for (const [email, u] of parsed.users) {
        if (email && u) users.set(email, u);
      }
    }
    if (Array.isArray(parsed.messages)) {
      messagesByGroup.clear();
      for (const [groupId, msgs] of parsed.messages) {
        if (groupId && Array.isArray(msgs)) {
          messagesByGroup.set(groupId, msgs);
        }
      }
    }
  } catch (err) {
    console.error('Failed to load data.json, using seed data:', err.message);
  }
}

loadData();

function getGroupMessages(groupId) {
  if (!messagesByGroup.has(groupId)) {
    messagesByGroup.set(groupId, [
      {
        id: `msg_${crypto.randomUUID().slice(0, 8)}`,
        groupId,
        author: 'Circle Notice',
        role: 'system',
        content: 'Peer-to-peer space · Protected by automated AI abuse moderation. Say hello when you are ready.',
        createdAt: Date.now()
      }
    ]);
    saveData();
  }
  return messagesByGroup.get(groupId);
}

function localModerate(text, fromApiBlock = false) {
  const lower = text.toLowerCase();
  const crisisKeywords = [
    'kill myself',
    'end my life',
    'suicide',
    'suicidal',
    'want to die',
    'hurt myself',
    'hurting myself',
    'harm myself',
    'harming myself',
    'self harm',
    'self-harm',
    'cutting myself',
    'no reason to live',
    "don't want to live",
    'dont want to live'
  ];
  if (crisisKeywords.some((k) => lower.includes(k))) {
    return {
      category: 'crisis',
      reason: 'Potential self-harm or crisis signal detected',
      userWarning: ''
    };
  }

  const abusiveKeywords = [
    'idiot',
    'stupid',
    'shut up',
    'loser',
    'pathetic',
    'worthless',
    'hate you',
    'kill yourself',
    'kys',
    'moron',
    'trash',
    'dumbass'
  ];
  if (fromApiBlock || abusiveKeywords.some((k) => lower.includes(k))) {
    return {
      category: 'abusive',
      reason: 'Harassment, insults, or hurtful language detected',
      userWarning:
        'Your message was held back by our AI Moderator to keep this peer circle respectful and safe.'
    };
  }

  return {
    category: 'safe',
    reason: 'Respectful peer message',
    userWarning: ''
  };
}

async function moderateMessage(content, recentMessages, attachment = null) {
  const text = content.trim();
  const hasImage = Boolean(
    attachment?.mimeType?.startsWith('image/') && attachment?.dataUrl?.includes(',')
  );

  if (text.length < 2 && !hasImage) {
    return { category: 'safe', reason: 'Short message', userWarning: '' };
  }

  // Always surface crisis helplines immediately if explicit self-harm signals appear
  const preCheck = localModerate(text);
  if (preCheck.category === 'crisis') {
    return preCheck;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || process.env.MOCK_AI === 'true') {
    return localModerate(text);
  }

  try {
    const contextLines = recentMessages
      .slice(-3)
      .map((m) => `${m.author}: ${m.content || (m.attachment ? `[Attachment: ${m.attachment.name}]` : '')}`)
      .join('\n');

    const prompt = `You are an automated safety moderator for a peer-to-peer support chat room.
Classify the NEW MESSAGE (and any attached image) into exactly one category:
1. "safe": Supportive, neutral, or the user expressing their own sadness, venting, or stress (e.g. "I feel exhausted", "I hate my job"). DO NOT block people for expressing personal distress.
2. "abusive": Harassment, insults, bullying, hate speech, mockery, graphic violence, or encouraging someone to hurt themselves.
3. "crisis": Explicit suicidal ideation, self-harm intent, or immediate danger to self.

Return ONLY valid JSON:
{
  "category": "safe | abusive | crisis",
  "reason": "<brief 5-10 word reason>",
  "userWarning": "<polite warning if abusive, empty string otherwise>"
}

Recent context:
${contextLines || '(none)'}

NEW MESSAGE: "${text || '(attachment only)'}"`;

    const parts = [{ text: prompt }];
    if (hasImage) {
      const base64Data = attachment.dataUrl.split(',')[1];
      if (base64Data) {
        parts.push({
          inlineData: {
            mimeType: attachment.mimeType,
            data: base64Data
          }
        });
      }
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 150,
            responseMimeType: 'application/json'
          }
        })
      }
    );

    if (!response.ok) {
      return localModerate(text);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned);
    if (parsed && ['safe', 'abusive', 'crisis'].includes(parsed.category)) {
      return parsed;
    }
  } catch (err) {
    console.error('Gemini moderation fallback:', err.message);
    return localModerate(text, true);
  }

  return localModerate(text);
}

function countOnlineInGroup(groupId) {
  const now = Date.now();
  let count = 0;
  for (const [uid, entry] of onlineUsers.entries()) {
    if (now - entry.lastSeen > 300_000) {
      onlineUsers.delete(uid);
      continue;
    }
    if (Array.isArray(entry.groupIds) && entry.groupIds.includes(groupId)) {
      count += 1;
    }
  }
  return count;
}

async function generateCompanionReply(group, recentMessages, userText) {
  const text = userText.trim();
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || process.env.MOCK_AI === 'true') {
    return `I hear you—dealing with "${text.slice(0, 48)}${text.length > 48 ? '...' : ''}" takes real energy. Many people in ${group.shortName || group.name} have walked through that exact hurdle one day at a time. What part feels heaviest right now?`;
  }

  try {
    const context = recentMessages
      .slice(-4)
      .map((m) => `${m.author}: ${m.content}`)
      .join('\n');

    const prompt = `You are "Kindred Listener", an AI active-listening companion in a peer-support circle ("${group.name}") when no other human peers are online yet.
Rules:
- Be a warm, honest companion who listens and engages naturally.
- Do NOT give medical/clinical advice, diagnoses, or false promises/guarantees.
- When helpful, use Google Search to mention real, grounded examples of how others have navigated the exact same struggle (without inventing fake people or fake stats).
- Keep your reply concise (2–3 short sentences, under 55 words) and end with a gentle question.

Recent chat:
${context || '(none)'}

User's latest message: "${text}"`;

    const attempts = [
      { model: 'gemini-4-hydrogen', useSearch: true },
      { model: 'gemini-3.5-flash-lite', useSearch: false }
    ];

    for (const attempt of attempts) {
      const body = {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.65,
          maxOutputTokens: 160
        }
      };
      if (attempt.useSearch) {
        body.tools = [{ google_search: {} }];
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${attempt.model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        }
      );

      if (response.ok) {
        const data = await response.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const reply = parts.map((p) => p.text || '').join('').trim();
        if (reply) return reply;
      } else {
        const errText = await response.text().catch(() => '');
        console.error(`Gemini companion (${attempt.model}) error:`, response.status, errText.slice(0, 180));
      }
    }
  } catch (err) {
    console.error('Gemini companion fallback:', err.message);
  }

  const fallbacks = [
    `I hear you—many people in ${group.shortName || group.name} have walked through that exact feeling one step at a time. What part of it feels heaviest right now?`,
    `It takes honesty to put that into words. While we wait for another peer to join, what usually triggers this feeling most for you?`,
    `You're not alone in wondering how to get through this—others in ${group.shortName || group.name} have started small and built momentum slowly. What feels like one small, manageable step today?`
  ];
  return fallbacks[recentMessages.length % fallbacks.length];
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 4e6) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function scoreGroup(text, group) {
  const normalized = text.toLowerCase();
  const matchedKeywords = [];
  let score = 0;

  for (const kw of group.keywords || []) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`\\b${escaped}\\b`, 'i');
    if (pattern.test(normalized)) {
      matchedKeywords.push(kw);
      score += kw.includes(' ') ? 3 : 2;
    }
  }
  return { score, matchedKeywords };
}

function matchUserToGroup({ summary = '', impactArea = '', duration = '' }) {
  const combinedText = `${summary} ${impactArea}`.trim();

  // 1. Score against existing groups
  const scoredCore = GROUPS.map((group) => {
    const { score, matchedKeywords } = scoreGroup(combinedText, group);
    let bonus = 0;
    if (impactArea && group.id === impactArea) bonus += 3;
    return { group, score: score + bonus, matchedKeywords };
  }).sort((a, b) => b.score - a.score);

  const bestCore = scoredCore[0];

  if (bestCore && bestCore.score >= 2) {
    const confidence = Math.min(96, 68 + bestCore.score * 6);
    return {
      matchedGroup: bestCore.group,
      isNewGroup: false,
      confidence,
      rationale:
        bestCore.matchedKeywords.length > 0
          ? `Your responses highlighted themes around ${bestCore.matchedKeywords
              .slice(0, 3)
              .map((k) => `"${k}"`)
              .join(', ')}, which align closely with ${bestCore.group.name}.`
          : `Based on your primary focus area, ${bestCore.group.name} is the strongest fit for your current goals.`,
      alternatives: scoredCore.slice(1, 3).map((s) => s.group)
    };
  }

  // 2. No core group matched strongly -> check specialized fallback themes & create if needed
  const scoredFallbacks = FALLBACK_THEMES.map((theme) => {
    const { score, matchedKeywords } = scoreGroup(combinedText, theme);
    return { theme, score, matchedKeywords };
  }).sort((a, b) => b.score - a.score);

  const bestFallback = scoredFallbacks[0];
  let createdGroup;
  let rationale;

  if (bestFallback && bestFallback.score >= 2) {
    createdGroup = { ...bestFallback.theme, isCustom: true };
    rationale = `None of the 5 core groups were an exact fit, so we created and placed you into "${createdGroup.name}" based on your mention of ${bestFallback.matchedKeywords
      .slice(0, 3)
      .map((k) => `"${k}"`)
      .join(', ')}.`;
  } else {
    createdGroup = { ...GENERAL_FALLBACK_GROUP };
    rationale = `Your situation spans outside our 5 specialized tracks, so we placed you into "${createdGroup.name}" where you can connect with peers and get broad, supportive guidance${duration ? ` (${duration})` : ''}.`;
  }

  if (!GROUPS.some((g) => g.id === createdGroup.id)) {
    GROUPS.push(createdGroup);
    saveData();
  }

  return {
    matchedGroup: createdGroup,
    isNewGroup: true,
    confidence: 82,
    rationale,
    alternatives: GROUPS.slice(0, 2).filter((g) => g.id !== createdGroup.id)
  };
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host}`);
  const pathname = url.pathname;

  try {
    if (pathname === '/api/groups' && req.method === 'GET') {
      return sendJson(res, 200, { groups: GROUPS });
    }

    if (pathname === '/api/auth/signin' && req.method === 'POST') {
      const { email = '', password = '', callConsent = null } = await readJsonBody(req);
      const cleanEmail = email.trim().toLowerCase();
      const user = users.get(cleanEmail);

      if (!user || user.password !== password) {
        return sendJson(res, 401, {
          error: 'Invalid email or password. Try demo: alex@kindred.app / password123'
        });
      }

      if (callConsent && typeof callConsent === 'object') {
        user.callConsent = {
          audio: Boolean(callConsent.audio),
          video: Boolean(callConsent.video)
        };
        saveData();
      } else if (!user.callConsent) {
        user.callConsent = { audio: false, video: false };
      }

      const userGroups = resolveUserGroups(user);
      const activeGroup = userGroups.find((g) => g.id === user.groupId) || userGroups[0];
      markUserOnline(user);
      return sendJson(res, 200, {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          groupId: activeGroup.id,
          groupIds: userGroups.map((g) => g.id),
          callConsent: user.callConsent
        },
        group: activeGroup,
        groups: userGroups
      });
    }

    if (pathname === '/api/auth/signup' && req.method === 'POST') {
      const {
        name = '',
        email = '',
        password = '',
        groupId = '',
        callConsent = null
      } = await readJsonBody(req);
      const cleanEmail = email.trim().toLowerCase();

      if (!name.trim() || !cleanEmail || password.length < 6 || !groupId) {
        return sendJson(res, 400, {
          error: 'Please provide your name, a valid email, a password (6+ chars), and select a support group.'
        });
      }

      if (users.has(cleanEmail)) {
        return sendJson(res, 409, {
          error: 'An account with this email already exists. Please sign in as an existing user.'
        });
      }

      const group = GROUPS.find((g) => g.id === groupId);
      if (!group) {
        return sendJson(res, 400, { error: 'Selected support group was not found.' });
      }

      const consent = {
        audio: Boolean(callConsent?.audio),
        video: Boolean(callConsent?.video)
      };

      const newUser = {
        id: `usr_${crypto.randomUUID().slice(0, 8)}`,
        name: name.trim(),
        email: cleanEmail,
        password,
        groupId,
        groupIds: [groupId],
        callConsent: consent,
        createdAt: Date.now()
      };
      users.set(cleanEmail, newUser);
      saveData();
      markUserOnline(newUser);

      return sendJson(res, 201, {
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          groupId: newUser.groupId,
          groupIds: newUser.groupIds,
          callConsent: newUser.callConsent
        },
        group,
        groups: [group]
      });
    }

    if (pathname === '/api/users/join-group' && req.method === 'POST') {
      const { email = '', groupId = '' } = await readJsonBody(req);
      const cleanEmail = email.trim().toLowerCase();
      const user = users.get(cleanEmail);
      if (!user) {
        return sendJson(res, 404, { error: 'User account not found. Please sign in again.' });
      }
      const group = GROUPS.find((g) => g.id === groupId);
      if (!group) {
        return sendJson(res, 404, { error: 'Support group not found.' });
      }
      if (!Array.isArray(user.groupIds)) {
        user.groupIds = user.groupId ? [user.groupId] : [];
      }
      if (!user.groupIds.includes(groupId)) {
        user.groupIds.push(groupId);
      }
      user.groupId = groupId;
      saveData();
      markUserOnline(user);
      const userGroups = resolveUserGroups(user);

      return sendJson(res, 200, {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          groupId: group.id,
          groupIds: userGroups.map((g) => g.id),
          callConsent: user.callConsent || { audio: false, video: false }
        },
        group,
        groups: userGroups
      });
    }

    if (pathname === '/api/ai-match' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const { summary = '', name = '', email = '', password = '' } = body;

      if (!summary.trim() || summary.trim().length < 10) {
        return sendJson(res, 400, {
          error: 'Please share a bit more about what you are experiencing (at least 10 characters).'
        });
      }

      const matchResult = matchUserToGroup(body);

      let user = null;
      if (email.trim() && password.length >= 6 && name.trim()) {
        const cleanEmail = email.trim().toLowerCase();
        user = {
          id: `usr_${crypto.randomUUID().slice(0, 8)}`,
          name: name.trim(),
          email: cleanEmail,
          password,
          groupId: matchResult.matchedGroup.id,
          createdAt: Date.now()
        };
        users.set(cleanEmail, user);
        saveData();
      }

      return sendJson(res, 200, {
        ...matchResult,
        user: user
          ? { id: user.id, name: user.name, email: user.email, groupId: user.groupId }
          : null
      });
    }

    if (pathname === '/api/presence' && req.method === 'POST') {
      const { userId = '', name = '', email = '', groupId = '' } = await readJsonBody(req);
      if (!userId) return sendJson(res, 400, { error: 'userId required' });

      const stored =
        (email ? users.get(email.trim().toLowerCase()) : null) ||
        findUserById(userId);
      if (stored) {
        markUserOnline(stored);
      } else {
        onlineUsers.set(userId, {
          userId,
          name: name || 'Peer',
          groupIds: [groupId].filter(Boolean),
          callConsent: { audio: false, video: false },
          lastSeen: Date.now()
        });
      }
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/presence/offline' && req.method === 'POST') {
      const { userId = '' } = await readJsonBody(req);
      if (userId) onlineUsers.delete(userId);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/calls/invite' && req.method === 'POST') {
      const {
        fromUserId = '',
        fromName = 'Peer',
        toUserId = '',
        toUserIds = null,
        toName = 'Peer',
        groupId = '',
        groupName = '',
        mode = 'video',
        isGroup = false
      } = await readJsonBody(req);

      const targets = Array.isArray(toUserIds) && toUserIds.length > 0
        ? toUserIds.filter(Boolean)
        : [toUserId].filter(Boolean);

      if (!fromUserId || targets.length === 0 || !groupId) {
        return sendJson(res, 400, { error: 'Missing call invite details.' });
      }

      const id = `call_${crypto.randomUUID().slice(0, 8)}`;
      const roomSlug = `kindred-call-${groupId}-${id}`;
      const peerStatuses = {};
      for (const tid of targets) {
        peerStatuses[tid] = 'ringing';
      }

      const invite = {
        id,
        fromUserId,
        fromName,
        toUserId: targets[0],
        toUserIds: targets,
        toName: isGroup ? `${targets.length} peers` : toName,
        isGroup: Boolean(isGroup || targets.length > 1),
        groupId,
        groupName,
        mode: mode === 'audio' ? 'audio' : 'video',
        roomSlug,
        peerStatuses,
        status: 'ringing',
        createdAt: Date.now()
      };
      callInvites.set(id, invite);
      return sendJson(res, 201, { invite });
    }

    if (pathname === '/api/calls/poll' && req.method === 'GET') {
      const userId = url.searchParams.get('userId') || '';
      const activeUser = userId ? findUserById(userId) : null;
      if (activeUser) markUserOnline(activeUser);
      const now = Date.now();
      let incoming = null;
      let outgoing = null;

      for (const [id, inv] of callInvites.entries()) {
        if (now - inv.createdAt > 60_000) {
          callInvites.delete(id);
          continue;
        }
        if (inv.peerStatuses?.[userId] === 'ringing') {
          incoming = inv;
        }
        if (inv.fromUserId === userId && (!outgoing || inv.createdAt > outgoing.createdAt)) {
          outgoing = inv;
        }
      }
      return sendJson(res, 200, { incoming, outgoing });
    }

    if (pathname === '/api/calls/respond' && req.method === 'POST') {
      const { inviteId = '', userId = '', action = '' } = await readJsonBody(req);
      const invite = callInvites.get(inviteId);
      if (!invite) {
        return sendJson(res, 404, { error: 'Call invite expired or not found.' });
      }
      if (!['accept', 'reject', 'cancel'].includes(action)) {
        return sendJson(res, 400, { error: 'Invalid action.' });
      }
      const nextState = action === 'accept' ? 'accepted' : action === 'reject' ? 'rejected' : 'cancelled';
      if (userId && invite.peerStatuses && userId in invite.peerStatuses) {
        invite.peerStatuses[userId] = nextState;
      } else {
        invite.status = nextState;
      }

      const statuses = Object.values(invite.peerStatuses || {});
      if (statuses.includes('accepted')) {
        invite.status = 'accepted';
      } else if (statuses.length > 0 && statuses.every((s) => s === 'rejected')) {
        invite.status = 'rejected';
      } else if (action === 'cancel') {
        invite.status = 'cancelled';
      }

      return sendJson(res, 200, { invite });
    }

    if (pathname === '/api/rtc/signal' && req.method === 'POST') {
      const { roomSlug = '', fromUserId = '', type = '', payload = null } = await readJsonBody(req);
      if (!roomSlug || !fromUserId || !type) {
        return sendJson(res, 400, { error: 'Missing signal fields.' });
      }
      if (!rtcSignals.has(roomSlug)) {
        rtcSignals.set(roomSlug, []);
      }
      const list = rtcSignals.get(roomSlug);
      const entry = {
        id: list.length + 1,
        fromUserId,
        type,
        payload,
        createdAt: Date.now()
      };
      list.push(entry);
      if (list.length > 200) list.splice(0, list.length - 200);
      return sendJson(res, 201, { ok: true, id: entry.id });
    }

    if (pathname === '/api/rtc/poll' && req.method === 'GET') {
      const roomSlug = url.searchParams.get('roomSlug') || '';
      const excludeUserId = url.searchParams.get('excludeUserId') || '';
      const after = Number(url.searchParams.get('after') || 0);
      const list = rtcSignals.get(roomSlug) || [];
      const signals = list.filter((s) => s.id > after && s.fromUserId !== excludeUserId);
      return sendJson(res, 200, { signals });
    }

    if (pathname.startsWith('/api/groups/') && pathname.endsWith('/online-users') && req.method === 'GET') {
      const parts = pathname.split('/').filter(Boolean);
      const groupId = parts[2];
      const group = GROUPS.find((g) => g.id === groupId);
      if (!group) {
        return sendJson(res, 404, { error: 'Support group not found.' });
      }

      const now = Date.now();
      const online = [];
      for (const [uid, entry] of onlineUsers.entries()) {
        if (now - entry.lastSeen > 300_000) {
          onlineUsers.delete(uid);
          continue;
        }
        const inGroup = Array.isArray(entry.groupIds) && entry.groupIds.includes(groupId);
        if (inGroup) {
          online.push({
            id: entry.userId,
            name: entry.name,
            audio: Boolean(entry.callConsent?.audio),
            video: Boolean(entry.callConsent?.video)
          });
        }
      }

      return sendJson(res, 200, { users: online });
    }

    if (pathname.startsWith('/api/groups/') && pathname.endsWith('/call-peers') && req.method === 'GET') {
      const parts = pathname.split('/').filter(Boolean);
      const groupId = parts[2];
      const excludeUserId = url.searchParams.get('excludeUserId') || '';
      const group = GROUPS.find((g) => g.id === groupId);
      if (!group) {
        return sendJson(res, 404, { error: 'Support group not found.' });
      }

      const now = Date.now();
      const peers = [];
      for (const [uid, entry] of onlineUsers.entries()) {
        if (now - entry.lastSeen > 300_000) {
          onlineUsers.delete(uid);
          continue;
        }
        if (uid === excludeUserId) continue;
        const inGroup = Array.isArray(entry.groupIds) && entry.groupIds.includes(groupId);
        const audio = Boolean(entry.callConsent?.audio);
        const video = Boolean(entry.callConsent?.video);
        if (inGroup && (audio || video)) {
          peers.push({ id: entry.userId, name: entry.name, audio, video, online: true });
        }
      }

      return sendJson(res, 200, { peers });
    }

    if (pathname.startsWith('/api/groups/') && pathname.endsWith('/react') && req.method === 'POST') {
      const parts = pathname.split('/').filter(Boolean);
      const groupId = parts[2];
      const msgId = parts[4];
      const { emoji = '', userId = '' } = await readJsonBody(req);
      const ALLOWED = ['🫂', '🤍', '🙏'];
      if (!ALLOWED.includes(emoji) || !userId) {
        return sendJson(res, 400, { error: 'Invalid reaction.' });
      }
      const messages = getGroupMessages(groupId);
      const msg = messages.find((m) => m.id === msgId);
      if (!msg) {
        return sendJson(res, 404, { error: 'Message not found.' });
      }
      if (!msg.reactions || typeof msg.reactions !== 'object') {
        msg.reactions = {};
      }
      const list = Array.isArray(msg.reactions[emoji]) ? msg.reactions[emoji] : [];
      const idx = list.indexOf(userId);
      if (idx >= 0) {
        list.splice(idx, 1);
      } else {
        list.push(userId);
      }
      msg.reactions[emoji] = list;
      saveData();
      return sendJson(res, 200, { message: msg });
    }

    if (pathname.startsWith('/api/groups/') && pathname.endsWith('/messages')) {
      const parts = pathname.split('/').filter(Boolean);
      const groupId = parts[2];
      const group = GROUPS.find((g) => g.id === groupId);

      if (!group) {
        return sendJson(res, 404, { error: 'Support group not found.' });
      }

      if (req.method === 'GET') {
        const messages = getGroupMessages(groupId);
        return sendJson(res, 200, { group, messages });
      }

      if (req.method === 'POST') {
        const { author = 'Peer', content = '', attachment = null } = await readJsonBody(req);
        const cleanContent = content.trim();
        const validAttachment =
          attachment &&
          typeof attachment.name === 'string' &&
          typeof attachment.dataUrl === 'string' &&
          attachment.dataUrl.startsWith('data:')
            ? {
                name: attachment.name.slice(0, 120),
                mimeType: String(attachment.mimeType || 'application/octet-stream'),
                size: Number(attachment.size || 0),
                dataUrl: attachment.dataUrl
              }
            : null;

        if (!cleanContent && !validAttachment) {
          return sendJson(res, 400, { error: 'Message or attachment cannot be empty.' });
        }

        const messages = getGroupMessages(groupId);
        const moderation = await moderateMessage(cleanContent, messages, validAttachment);

        if (moderation.category === 'abusive') {
          return sendJson(res, 200, {
            blocked: true,
            moderation
          });
        }

        const newMsg = {
          id: `msg_${crypto.randomUUID().slice(0, 8)}`,
          groupId,
          author: author.trim() || 'Peer',
          role: 'user',
          content: cleanContent,
          attachment: validAttachment,
          createdAt: Date.now()
        };
        messages.push(newMsg);

        let companionMessage = null;
        if (
          moderation.category === 'safe' &&
          cleanContent.length >= 3 &&
          countOnlineInGroup(groupId) <= 1
        ) {
          const replyText = await generateCompanionReply(group, messages, cleanContent);
          companionMessage = {
            id: `msg_${crypto.randomUUID().slice(0, 8)}`,
            groupId,
            author: 'Kindred Listener',
            role: 'ai-companion',
            content: replyText,
            createdAt: Date.now()
          };
          messages.push(companionMessage);
        }

        saveData();

        return sendJson(res, 201, {
          blocked: false,
          crisis: moderation.category === 'crisis',
          moderation,
          message: newMsg,
          companionMessage
        });
      }
    }

    const safePath = pathname === '/' ? '/index.html' : pathname;
    const filePath = path.join(PUBLIC_DIR, safePath);

    if (filePath.startsWith(PUBLIC_DIR) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      return fs.createReadStream(filePath).pipe(res);
    }

    const indexPath = path.join(PUBLIC_DIR, 'index.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return fs.createReadStream(indexPath).pipe(res);
  } catch (err) {
    console.error(err);
    return sendJson(res, 500, { error: 'Internal server error' });
  }
});

server.listen(PORT, () => {
  console.log(`Kindred server running at http://localhost:${PORT}`);
});
