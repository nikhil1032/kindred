const appEl = document.getElementById('app');

const state = {
  groups: [],
  session: loadSession(),
  selectedGroupId: '',
  aiResult: null,
  chatPollTimer: null,
  activeRecognition: null,
  gameRaf: null
};

const MIC_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" x2="12" y1="19" y2="22"></line></svg>`;

const CLIP_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"></path></svg>`;

function attachVoiceInput(btnEl, inputEl) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec || !btnEl || !inputEl) {
    if (btnEl) btnEl.style.display = 'none';
    return;
  }

  let isListening = false;
  let recognition = null;
  let baseText = '';

  btnEl.addEventListener('click', () => {
    if (isListening && recognition) {
      recognition.stop();
      return;
    }

    if (state.activeRecognition) {
      try { state.activeRecognition.stop(); } catch {}
    }

    recognition = new SpeechRec();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = true;
    baseText = inputEl.value.trim();

    recognition.onstart = () => {
      isListening = true;
      state.activeRecognition = recognition;
      btnEl.classList.add('listening');
      btnEl.title = 'Listening... Click to stop';
    };

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      const clean = transcript.trim();
      inputEl.value = baseText ? `${baseText} ${clean}` : clean;
    };

    recognition.onerror = () => {
      isListening = false;
      btnEl.classList.remove('listening');
      btnEl.title = 'Speak instead of typing';
    };

    recognition.onend = () => {
      isListening = false;
      if (state.activeRecognition === recognition) {
        state.activeRecognition = null;
      }
      btnEl.classList.remove('listening');
      btnEl.title = 'Speak instead of typing';
      inputEl.focus();
    };

    recognition.start();
  });
}

function loadSession() {
  try {
    const raw = localStorage.getItem('kindred_session');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(session) {
  state.session = session;
  if (session) {
    localStorage.setItem('kindred_session', JSON.stringify(session));
  } else {
    localStorage.removeItem('kindred_session');
  }
}

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function fetchGroups() {
  const res = await fetch('/api/groups');
  const data = await res.json();
  state.groups = data.groups || [];
}

function navigate(path) {
  if (window.location.pathname !== path) {
    window.history.pushState({}, '', path);
  }
  render();
}

function updateNavActive(pathname) {
  const normalized = pathname === '/' ? '/signin' : pathname;
  document.querySelectorAll('[data-link]').forEach((el) => {
    const target = el.getAttribute('data-link');
    el.classList.toggle('active', target === normalized);
  });
}

function renderConsentBox(prefix) {
  return `
    <div class="consent-box">
      <div class="consent-title">Peer Call Consent (Optional)</div>
      <p class="consent-sub">Choose if you&apos;re comfortable being listed as available for audio or video calls with peers in your circle.</p>
      <div class="consent-checks">
        <label class="consent-check">
          <input type="checkbox" id="${prefix}-consent-audio" />
          🎧 Audio Call
        </label>
        <label class="consent-check">
          <input type="checkbox" id="${prefix}-consent-video" />
          🎥 Video Call
        </label>
      </div>
    </div>
  `;
}

function readConsentBox(prefix) {
  return {
    audio: Boolean(document.getElementById(`${prefix}-consent-audio`)?.checked),
    video: Boolean(document.getElementById(`${prefix}-consent-video`)?.checked)
  };
}

function renderSignIn() {
  appEl.innerHTML = `
    <section class="card card-narrow">
      <div class="card-header">
        <span class="eyebrow">Existing Users</span>
        <h1>Welcome back</h1>
        <p class="subtitle">Sign in to rejoin your support group, live chat, and video sessions.</p>
      </div>

      <div id="signin-alert"></div>

      <form id="signin-form" class="form-grid" novalidate>
        <div class="field">
          <label for="signin-email">Email address</label>
          <input id="signin-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" required />
        </div>

        <div class="field">
          <label for="signin-password">Password</label>
          <input id="signin-password" name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required />
        </div>

        ${renderConsentBox('signin')}

        <button type="submit" class="btn btn-primary btn-full" id="signin-submit">Sign In</button>
      </form>

      <div class="demo-hint">
        <span>Demo account: <strong>alex@kindred.app</strong></span>
        <button type="button" class="link-btn" id="fill-demo-btn">Use demo</button>
      </div>

      <div class="divider-links">
        <span>New to Kindred? <a href="/onboarding" data-route="/onboarding">Create an account &amp; choose a group</a></span>
        <span>Unsure which group fits? <a href="/ai-match" data-route="/ai-match">Let AI match you automatically</a></span>
      </div>
    </section>
  `;

  document.getElementById('fill-demo-btn').addEventListener('click', () => {
    document.getElementById('signin-email').value = 'alex@kindred.app';
    document.getElementById('signin-password').value = 'password123';
    document.getElementById('signin-consent-audio').checked = true;
    document.getElementById('signin-consent-video').checked = true;
  });

  document.getElementById('signin-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById('signin-alert');
    const submitBtn = document.getElementById('signin-submit');
    alertEl.innerHTML = '';

    const email = document.getElementById('signin-email').value.trim();
    const password = document.getElementById('signin-password').value;
    const callConsent = readConsentBox('signin');

    if (!email || !password) {
      alertEl.innerHTML = `<div class="alert alert-error">Please enter both your email and password.</div>`;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in...';

    try {
      const res = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, callConsent })
      });
      const data = await res.json();

      if (!res.ok) {
        alertEl.innerHTML = `<div class="alert alert-error">${escapeHtml(data.error || 'Sign in failed')}</div>`;
        return;
      }

      saveSession({
        user: data.user,
        group: data.group,
        groups: data.groups || [data.group]
      });
      navigate('/dashboard');
    } catch {
      alertEl.innerHTML = `<div class="alert alert-error">Unable to reach server. Please try again.</div>`;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In';
    }
  });
}

function renderOnboarding() {
  const coreGroups = state.groups.slice(0, 5);
  if (!state.selectedGroupId && coreGroups.length > 0) {
    state.selectedGroupId = coreGroups[0].id;
  }

  appEl.innerHTML = `
    <section class="card card-wide">
      <div class="card-header">
        <span class="eyebrow">New Users</span>
        <h1>Create your account &amp; choose a support group</h1>
        <p class="subtitle">Select the peer support circle that best reflects what you want to work through right now.</p>
      </div>

      <div id="signup-alert"></div>

      <form id="signup-form" class="form-grid" novalidate>
        <div class="form-row-2">
          <div class="field">
            <label for="signup-name">Full name or preferred alias</label>
            <input id="signup-name" name="name" type="text" placeholder="e.g. Jordan Lee" required />
          </div>
          <div class="field">
            <label for="signup-email">Email address</label>
            <input id="signup-email" name="email" type="email" placeholder="you@example.com" required />
          </div>
        </div>

        <div class="field">
          <label for="signup-password">Create password (6+ characters)</label>
          <input id="signup-password" name="password" type="password" placeholder="Minimum 6 characters" required />
        </div>

        <div>
          <div class="section-label">What support are you looking for?</div>
          <div class="group-grid" role="radiogroup" aria-label="Support groups">
            ${coreGroups
              .map(
                (group) => `
              <button
                type="button"
                class="group-card ${state.selectedGroupId === group.id ? 'selected' : ''}"
                data-group-id="${escapeHtml(group.id)}"
                role="radio"
                aria-checked="${state.selectedGroupId === group.id}"
              >
                <span class="group-category">${escapeHtml(group.category)}</span>
                <h3 class="group-title">${escapeHtml(group.name)}</h3>
                <p class="group-desc">${escapeHtml(group.description)}</p>
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        ${renderConsentBox('signup')}

        <button type="submit" class="btn btn-primary btn-full" id="signup-submit">Join Selected Group</button>
      </form>

      <div class="divider-links">
        <span>Not sure which group fits best? <a href="/ai-match" data-route="/ai-match">Answer a few questions for AI matching</a></span>
        <span>Already have an account? <a href="/signin" data-route="/signin">Sign in here</a></span>
      </div>
    </section>
  `;

  document.querySelectorAll('.group-card').forEach((card) => {
    card.addEventListener('click', () => {
      state.selectedGroupId = card.getAttribute('data-group-id');
      document.querySelectorAll('.group-card').forEach((c) => {
        const isSelected = c.getAttribute('data-group-id') === state.selectedGroupId;
        c.classList.toggle('selected', isSelected);
        c.setAttribute('aria-checked', String(isSelected));
      });
    });
  });

  document.getElementById('signup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById('signup-alert');
    const submitBtn = document.getElementById('signup-submit');
    alertEl.innerHTML = '';

    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const groupId = state.selectedGroupId;
    const callConsent = readConsentBox('signup');

    if (!name || !email || password.length < 6 || !groupId) {
      alertEl.innerHTML = `<div class="alert alert-error">Please fill in all fields (password 6+ chars) and select a support group.</div>`;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account...';

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, groupId, callConsent })
      });
      const data = await res.json();

      if (!res.ok) {
        alertEl.innerHTML = `<div class="alert alert-error">${escapeHtml(data.error || 'Registration failed')}</div>`;
        return;
      }

      saveSession({
        user: data.user,
        group: data.group,
        groups: data.groups || [data.group]
      });
      navigate('/dashboard');
    } catch {
      alertEl.innerHTML = `<div class="alert alert-error">Unable to reach server. Please try again.</div>`;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Join Selected Group';
    }
  });
}

function renderAiMatch() {
  appEl.innerHTML = `
    <section class="card card-wide">
      <div class="card-header">
        <span class="eyebrow eyebrow-ai">✦ AI-Guided Placement</span>
        <h1>Tell us what you’re going through</h1>
        <p class="subtitle">Describe your current challenges in your own words. Our AI will place you into the most suitable group—or create a dedicated circle if none of the existing groups fit.</p>
      </div>

      <div id="ai-alert"></div>

      <form id="ai-form" class="form-grid" novalidate>
        <div class="field">
          <label for="ai-summary">What’s been weighing on you lately?</label>
          <div class="textarea-wrap">
            <textarea
              id="ai-summary"
              placeholder="Example: I've been working 60-hour weeks and feel completely exhausted and detached from my job..."
              required
            ></textarea>
            <button type="button" id="ai-mic-btn" class="mic-btn textarea-mic" title="Speak instead of typing" aria-label="Voice to text">
              ${MIC_ICON}
            </button>
          </div>
        </div>

        <div class="form-row-2">
          <div class="field">
            <label for="ai-impact">Primary area affected (optional)</label>
            <select id="ai-impact">
              <option value="">Not sure / Multiple areas</option>
              <option value="workplace-burnout">Work &amp; Career</option>
              <option value="relationship-wellness">Partner &amp; Relationships</option>
              <option value="family-dynamics">Family &amp; Home</option>
              <option value="gambling-recovery">Gambling &amp; Finances</option>
              <option value="smoking-cessation">Smoking &amp; Nicotine Habits</option>
            </select>
          </div>

          <div class="field">
            <label for="ai-duration">How long has this been happening?</label>
            <select id="ai-duration">
              <option value="recently">Just started recently</option>
              <option value="a few weeks">A few weeks</option>
              <option value="several months">Several months or longer</option>
            </select>
          </div>
        </div>

        <button type="submit" class="btn btn-ai btn-full" id="ai-submit">Find My Support Group</button>
      </form>

      <div id="ai-result-container"></div>

      <div class="divider-links">
        <span>Prefer to pick a group yourself? <a href="/onboarding" data-route="/onboarding">Browse all support groups</a></span>
        <span>Already a member? <a href="/signin" data-route="/signin">Sign in</a></span>
      </div>
    </section>
  `;

  if (state.aiResult) {
    renderAiResultBox(state.aiResult);
  }

  attachVoiceInput(
    document.getElementById('ai-mic-btn'),
    document.getElementById('ai-summary')
  );

  document.getElementById('ai-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById('ai-alert');
    const submitBtn = document.getElementById('ai-submit');
    alertEl.innerHTML = '';

    const summary = document.getElementById('ai-summary').value.trim();
    const impactArea = document.getElementById('ai-impact').value;
    const duration = document.getElementById('ai-duration').value;

    if (summary.length < 10) {
      alertEl.innerHTML = `<div class="alert alert-error">Please write at least 10 characters so we can match you accurately.</div>`;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Analyzing your response...';

    try {
      const res = await fetch('/api/ai-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ summary, impactArea, duration })
      });
      const data = await res.json();

      if (!res.ok) {
        alertEl.innerHTML = `<div class="alert alert-error">${escapeHtml(data.error || 'Matching failed')}</div>`;
        return;
      }

      state.aiResult = data;
      await fetchGroups();
      renderAiResultBox(data);
    } catch {
      alertEl.innerHTML = `<div class="alert alert-error">Unable to reach server. Please try again.</div>`;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Find My Support Group';
    }
  });
}

function renderAiResultBox(result) {
  const container = document.getElementById('ai-result-container');
  if (!container) return;
  const { matchedGroup, isNewGroup, confidence, rationale } = result;
  let signedInUser = state.session?.user || null;

  container.innerHTML = `
    <div class="match-result">
      <div class="match-badge-row">
        <span class="badge ${isNewGroup ? 'badge-new' : ''}">
          ${isNewGroup ? '✦ New Group Created for You' : `${confidence}% Match`}
        </span>
        <span class="group-category">${escapeHtml(matchedGroup.category)}</span>
      </div>

      <h3 class="group-title">${escapeHtml(matchedGroup.name)}</h3>
      <p class="group-desc" style="margin-top: 6px;">${escapeHtml(rationale)}</p>

      ${
        signedInUser
          ? `<p id="ai-signedin-note" class="group-desc" style="margin-top: 12px;">Signed in as <strong>${escapeHtml(signedInUser.name)}</strong> (${escapeHtml(signedInUser.email)}).</p>`
          : ''
      }

      <div id="ai-signup-box" class="form-grid" style="margin-top: 16px; display: none;">
        <p class="group-desc" style="margin: 0; font-weight: 600; color: var(--text);">Create a quick account to save your progress and enter the chat:</p>
        <div class="form-row-2">
          <div class="field">
            <label for="ai-name">Your name or alias</label>
            <input id="ai-name" type="text" placeholder="Jordan Lee" />
          </div>
          <div class="field">
            <label for="ai-email">Email address</label>
            <input id="ai-email" type="email" placeholder="you@example.com" />
          </div>
        </div>
        <div class="field">
          <label for="ai-password">Create password (6+ characters)</label>
          <input id="ai-password" type="password" placeholder="Minimum 6 characters" />
        </div>
        ${renderConsentBox('ai')}
      </div>

      <div id="ai-join-alert" style="margin-top: 12px;"></div>

      <div class="match-actions">
        <button type="button" class="btn btn-primary" id="ai-join-btn">
          Add &amp; Enter ${escapeHtml(matchedGroup.shortName || matchedGroup.name)} →
        </button>
        <a href="/onboarding" class="btn btn-secondary" data-route="/onboarding">Choose Manually Instead</a>
      </div>
    </div>
  `;

  const joinBtn = document.getElementById('ai-join-btn');
  const signupBox = document.getElementById('ai-signup-box');
  const joinAlert = document.getElementById('ai-join-alert');
  let signupRevealed = false;

  joinBtn.addEventListener('click', async () => {
    joinAlert.innerHTML = '';

    if (signedInUser) {
      const res = await fetch('/api/users/join-group', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: signedInUser.email, groupId: matchedGroup.id })
      });
      const data = await res.json();
      if (res.status === 404) {
        // Stale localStorage session: clear it and ask to create an account
        saveSession(null);
        signedInUser = null;
        const note = document.getElementById('ai-signedin-note');
        if (note) note.remove();
        signupBox.style.display = 'grid';
        signupRevealed = true;
        joinBtn.textContent = `Create Account & Enter ${matchedGroup.shortName || matchedGroup.name} →`;
        document.getElementById('ai-name').focus();
        return;
      }
      if (!res.ok) {
        joinAlert.innerHTML = `<div class="alert alert-error">${escapeHtml(data.error || 'Could not join circle')}</div>`;
        return;
      }
      saveSession({
        user: data.user,
        group: data.group,
        groups: data.groups || [data.group],
        aiRationale: rationale
      });
      state.aiResult = null;
      navigate('/chat');
      return;
    }

    // Step 1 for guests: reveal account creation form first
    if (!signupRevealed) {
      signupBox.style.display = 'grid';
      signupRevealed = true;
      joinBtn.textContent = `Create Account & Enter ${matchedGroup.shortName || matchedGroup.name} →`;
      document.getElementById('ai-name').focus();
      return;
    }

    // Step 2 for guests: create account and enter chat directly
    const name = document.getElementById('ai-name').value.trim();
    const email = document.getElementById('ai-email').value.trim();
    const password = document.getElementById('ai-password').value;
    const callConsent = readConsentBox('ai');

    if (!name || !email || password.length < 6) {
      joinAlert.innerHTML = `<div class="alert alert-error">Please enter your name, email, and a 6+ character password to enter the group.</div>`;
      return;
    }

    joinBtn.disabled = true;
    joinBtn.textContent = 'Creating account...';
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, groupId: matchedGroup.id, callConsent })
      });
      const data = await res.json();

      if (!res.ok) {
        joinAlert.innerHTML = `<div class="alert alert-error">${escapeHtml(data.error || 'Could not complete signup')}</div>`;
        return;
      }

      saveSession({
        user: data.user,
        group: data.group,
        groups: data.groups || [data.group],
        aiRationale: rationale
      });
      state.aiResult = null;
      navigate('/chat');
    } finally {
      joinBtn.disabled = false;
      joinBtn.textContent = `Create Account & Enter ${matchedGroup.shortName || matchedGroup.name} →`;
    }
  });
}

function renderDashboard() {
  if (!state.session) {
    navigate('/signin');
    return;
  }

  const { user, group, aiRationale } = state.session;
  const userGroups = Array.isArray(state.session.groups) && state.session.groups.length > 0
    ? state.session.groups
    : [group];

  appEl.innerHTML = `
    <section class="card card-wide">
      <div class="dash-hero">
        <div class="match-badge-row">
          <span class="dash-pill">✦ Active Support Circle</span>
          <button type="button" class="btn btn-ghost-light" id="signout-btn">Sign Out</button>
        </div>

        <h1>Welcome back, ${escapeHtml(user.name)}</h1>
        <p class="subtitle">Active circle: <strong>${escapeHtml(group.name)}</strong> · ${escapeHtml(group.category)}</p>
      </div>

      <div class="circles-bar" aria-label="Your support circles">
        <span class="circles-label">My Circles (${userGroups.length}):</span>
        ${userGroups
          .map(
            (g) => `
            <button type="button" class="circle-pill ${g.id === group.id ? 'active' : ''}" data-switch-group="${escapeHtml(g.id)}">
              ${escapeHtml(g.shortName || g.name)}
            </button>
          `
          )
          .join('')}
        <button type="button" id="toggle-join-panel-btn" class="circle-pill circle-pill-add">+ Join Another Circle</button>
      </div>

      <div id="join-circle-panel" class="match-result" style="display: none; margin-top: 0; margin-bottom: 18px;">
        <div class="match-badge-row">
          <div>
            <h3 class="group-title" style="margin: 0;">Join Another Support Circle</h3>
            <p class="group-desc" style="margin-top: 2px;">Pick an existing circle manually below, or let AI match you based on what you&apos;re going through.</p>
          </div>
          <a href="/ai-match" data-route="/ai-match" class="btn btn-ai" style="padding: 8px 14px; font-size: 13px;">✦ Use AI Match</a>
        </div>

        <div id="join-panel-alert"></div>

        <div class="group-grid" style="margin-top: 12px;">
          ${(state.groups || [])
            .map((g) => {
              const alreadyJoined = userGroups.some((ug) => ug.id === g.id);
              return `
                <button
                  type="button"
                  class="group-card ${alreadyJoined ? 'selected' : ''}"
                  data-manual-join="${escapeHtml(g.id)}"
                  ${alreadyJoined ? 'disabled' : ''}
                >
                  <span class="group-category">${escapeHtml(g.category)}</span>
                  <h4 class="group-title">${escapeHtml(g.name)}</h4>
                  <p class="group-desc">${escapeHtml(g.description)}</p>
                  <span class="badge" style="align-self: flex-start; margin-top: 6px;">
                    ${alreadyJoined ? '✓ Already Joined' : '+ Join Circle'}
                  </span>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>

      ${
        aiRationale
          ? `<div class="alert alert-success">${escapeHtml(aiRationale)}</div>`
          : ''
      }

      <div class="dashboard-grid">
        <div class="feature-tile">
          <div>
            <div class="tile-icon tile-icon-teal" aria-hidden="true">💬</div>
            <h3>Group Chat Room</h3>
            <p>Connect with peers in ${escapeHtml(group.shortName || group.name)} via real-time AI-moderated messaging.</p>
          </div>
          <button type="button" class="btn btn-primary" id="open-chat-btn">Open Group Chat →</button>
        </div>

        <div class="feature-tile">
          <div>
            <div class="tile-icon tile-icon-indigo" aria-hidden="true">🎥</div>
            <h3>Video / Audio Call</h3>
            <p>Connect with consenting peers in ${escapeHtml(group.shortName || group.name)} via audio or video.</p>
          </div>
          <button type="button" class="btn btn-ai" id="open-call-btn">Video / Audio Call →</button>
        </div>

        <div class="feature-tile">
          <div>
            <div class="tile-icon tile-icon-amber" aria-hidden="true">🌿</div>
            <h3>Relaxing Games</h3>
            <p>Unwind with hands-on, stress-free mindful games like Balance the Stones &amp; Firefly Shepherd.</p>
          </div>
          <button type="button" class="btn btn-warm" id="open-games-btn">Play &amp; Unwind →</button>
        </div>

        <div class="feature-tile">
          <div>
            <div class="tile-icon tile-icon-teal" aria-hidden="true">🌬️</div>
            <h3>Take a Breather</h3>
            <p>Pause for a 60-second guided breathing session (Inhale 4s · Hold 4s · Exhale 4s) whenever you feel overwhelmed.</p>
          </div>
          <button type="button" class="btn btn-primary" id="dash-breathe-btn">Start 60s Breather →</button>
        </div>
      </div>
    </section>
  `;

  document.querySelectorAll('[data-switch-group]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-switch-group');
      const nextGroup = userGroups.find((g) => g.id === targetId);
      if (nextGroup) {
        saveSession({ ...state.session, group: nextGroup, aiRationale: '' });
        renderDashboard();
      }
    });
  });

  const joinPanel = document.getElementById('join-circle-panel');
  const toggleJoinBtn = document.getElementById('toggle-join-panel-btn');
  toggleJoinBtn.addEventListener('click', () => {
    const isOpen = joinPanel.style.display !== 'none';
    joinPanel.style.display = isOpen ? 'none' : 'block';
    toggleJoinBtn.textContent = isOpen ? '+ Join Another Circle' : '× Close';
  });

  document.querySelectorAll('[data-manual-join]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetId = btn.getAttribute('data-manual-join');
      const alertEl = document.getElementById('join-panel-alert');
      alertEl.innerHTML = '';

      const res = await fetch('/api/users/join-group', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, groupId: targetId })
      });
      const data = await res.json();
      if (!res.ok) {
        alertEl.innerHTML = `<div class="alert alert-error">${escapeHtml(data.error || 'Could not join circle')}</div>`;
        return;
      }
      saveSession({
        user: data.user,
        group: data.group,
        groups: data.groups || [data.group],
        aiRationale: `You joined ${data.group.name}.`
      });
      renderDashboard();
    });
  });

  document.getElementById('open-chat-btn').addEventListener('click', () => {
    navigate('/chat');
  });

  document.getElementById('open-call-btn').addEventListener('click', () => {
    openGroupCallModal(group, user);
  });

  document.getElementById('open-games-btn').addEventListener('click', () => {
    navigate('/games');
  });

  document.getElementById('dash-breathe-btn')?.addEventListener('click', () => {
    openBreathingModal();
  });

  document.getElementById('signout-btn').addEventListener('click', () => {
    markOffline();
    saveSession(null);
    navigate('/signin');
  });
}

function getAudioCtx() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!window.__kindredAudioCtx) {
    window.__kindredAudioCtx = new AudioCtx();
  }
  const ctx = window.__kindredAudioCtx;
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

let ambientTimer = null;
let ambientNodes = [];

function stopAmbientMusic() {
  if (ambientTimer) {
    clearInterval(ambientTimer);
    ambientTimer = null;
  }
  for (const n of ambientNodes) {
    try { n.stop(); } catch {}
    try { n.disconnect(); } catch {}
  }
  ambientNodes = [];
}

function startAmbientMusic() {
  if (ambientTimer) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  // Warm Cmaj9 -> Fmaj7 -> Am7 -> G6 pad chord progression
  const chords = [
    [130.81, 196.0, 246.94, 293.66],
    [174.61, 220.0, 261.63, 329.63],
    [110.0, 196.0, 261.63, 329.63],
    [98.0, 196.0, 246.94, 329.63]
  ];
  let step = 0;

  function playPadChord() {
    const c = getAudioCtx();
    if (!c) return;
    const notes = chords[step % chords.length];
    step += 1;

    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, c.currentTime);

    const master = c.createGain();
    master.gain.setValueAtTime(0.0001, c.currentTime);
    master.gain.linearRampToValueAtTime(0.032, c.currentTime + 1.4);
    master.gain.linearRampToValueAtTime(0.0001, c.currentTime + 4.4);

    filter.connect(master);
    master.connect(c.destination);

    for (const freq of notes) {
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, c.currentTime);
      osc.connect(filter);
      osc.start(c.currentTime);
      osc.stop(c.currentTime + 4.5);
      ambientNodes.push(osc);
    }
    if (ambientNodes.length > 24) {
      ambientNodes = ambientNodes.slice(-16);
    }
  }

  playPadChord();
  ambientTimer = setInterval(playPadChord, 4200);
}

function playCalmChime(step = 0, soft = false) {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;

    const notes = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
    const freq = soft ? 160 : notes[step % notes.length];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = soft ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(soft ? 0.05 : 0.12, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (soft ? 0.25 : 0.9));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (soft ? 0.3 : 0.95));
  } catch {
    // ignore audio errors
  }
}

function renderGames() {
  if (!state.session) {
    navigate('/signin');
    return;
  }

  let activeGame = 'stones';
  let soundEnabled = true;

  appEl.innerHTML = `
    <section class="games-card">
      <div class="games-topbar">
        <div class="chat-header-left">
          <button type="button" class="icon-btn" id="games-back-btn" title="Back to Dashboard" aria-label="Back to Dashboard">←</button>
          <div class="chat-title-wrap">
            <h1>Mindful Games</h1>
            <p>Hands-on, zero-timer activities to gently focus your mind</p>
          </div>
        </div>

        <div class="game-tabs" role="tablist">
          <button type="button" class="game-tab active" data-game-tab="stones">🪨 Balance the Stones</button>
          <button type="button" class="game-tab" data-game-tab="fireflies">🌊 Firefly Shepherd</button>
        </div>

        <div class="chat-header-badges">
          <button type="button" class="btn btn-secondary" id="game-sound-btn" style="padding: 7px 12px; font-size: 12.5px;">🔊 Sound: ON</button>
          <button type="button" class="btn btn-secondary" id="game-reset-btn" style="padding: 7px 12px; font-size: 12.5px;">↺ Reset</button>
        </div>
      </div>

      <div class="game-hud">
        <span id="game-instructions">Move your pointer to position the river stone, then click or tap to gently place it on the stack.</span>
        <span id="game-score" class="status-pill">Stacked: 0</span>
      </div>

      <div class="game-canvas-wrap">
        <canvas id="game-canvas" class="game-canvas" width="900" height="440"></canvas>
      </div>
    </section>
  `;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const instrEl = document.getElementById('game-instructions');
  const scoreEl = document.getElementById('game-score');
  const soundBtn = document.getElementById('game-sound-btn');

  document.getElementById('games-back-btn').addEventListener('click', () => {
    stopAmbientMusic();
    navigate('/dashboard');
  });

  soundBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundBtn.textContent = soundEnabled ? '🔊 Sound: ON' : '🔇 Sound: OFF';
    if (soundEnabled) startAmbientMusic();
    else stopAmbientMusic();
  });

  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  }

  let gameSessionId = 0;

  function stopLoop() {
    gameSessionId += 1;
    if (state.gameRaf) {
      cancelAnimationFrame(state.gameRaf);
      state.gameRaf = null;
    }
  }

  // --- GAME 1: BALANCE THE STONES ---
  function startStonesGame() {
    stopLoop();
    const mySession = gameSessionId;
    instrEl.textContent =
      'Align the floating stone (watch for gentle breeze after 3 stones!) and click to stack. Golden Lotus stones widen your base.';

    let stacked = [];
    let pointerX = canvas.width / 2;
    let falling = null;
    let tumbled = [];
    let particles = [];
    let floatingTexts = [];
    let waterRipples = [];
    let bestCount = 0;
    let combo = 0;
    let wind = 0;

    const stoneThemes = [
      { top: '#14b8a6', bottom: '#0f766e', name: 'River Jade' },
      { top: '#fb923c', bottom: '#c2410c', name: 'Terracotta' },
      { top: '#94a3b8', bottom: '#475569', name: 'River Slate' },
      { top: '#a78bfa', bottom: '#5b21b6', name: 'Amethyst' },
      { top: '#eab308', bottom: '#a16207', name: 'Sandstone' }
    ];

    const ambientMotes = Array.from({ length: 18 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * (canvas.height - 60),
      r: 1.5 + Math.random() * 2,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -0.15 - Math.random() * 0.2,
      phase: Math.random() * Math.PI * 2
    }));

    function initBase() {
      stacked = [
        {
          x: canvas.width / 2,
          y: canvas.height - 52,
          w: 185,
          h: 36,
          topColor: '#475569',
          bottomColor: '#1e293b',
          isLotus: false,
          wobble: 0
        }
      ];
      tumbled = [];
      particles = [];
      floatingTexts = [];
      waterRipples = [];
      falling = null;
      combo = 0;
      wind = 0;
      scoreEl.textContent = 'Stacked: 0';
    }

    function nextStoneSpec() {
      const count = stacked.length;
      const isLotus = count > 0 && count % 4 === 0;
      const top = stacked[stacked.length - 1];
      const w = isLotus
        ? Math.min(165, top.w + 26)
        : Math.max(64, top.w - (5 + Math.random() * 11));
      const h = isLotus ? 30 : 25 + Math.random() * 7;
      const theme = isLotus
        ? { top: '#fde047', bottom: '#ca8a04' }
        : stoneThemes[count % stoneThemes.length];
      return {
        w,
        h,
        topColor: theme.top,
        bottomColor: theme.bottom,
        isLotus
      };
    }

    initBase();
    let currentSpec = nextStoneSpec();

    function spawnBurst(x, y, color, count = 14) {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.3;
        const sp = 1.2 + Math.random() * 2.8;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 0.8,
          life: 1,
          color
        });
      }
    }

    function addFloatingText(x, y, text, color = '#fef08a') {
      floatingTexts.push({ x, y, text, color, life: 1 });
    }

    function drawStone(s, angle = 0) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(angle);

      // Soft shadow beneath stone
      ctx.beginPath();
      ctx.ellipse(0, 4, s.w / 2, s.h / 2, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fill();

      // Main organic pebble
      ctx.beginPath();
      ctx.ellipse(0, 0, s.w / 2, s.h / 2, 0, 0, Math.PI * 2);
      const grad = ctx.createLinearGradient(-s.w / 3, -s.h / 2, s.w / 3, s.h / 2);
      grad.addColorStop(0, s.topColor);
      grad.addColorStop(1, s.bottomColor);
      ctx.fillStyle = grad;
      ctx.fill();

      // Subtle rim highlight
      ctx.strokeStyle = s.isLotus ? 'rgba(254, 240, 138, 0.85)' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = s.isLotus ? 2.2 : 1.4;
      ctx.stroke();

      // Top glossy sheen
      ctx.beginPath();
      ctx.ellipse(-s.w * 0.14, -s.h * 0.2, s.w * 0.22, s.h * 0.14, -0.15, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fill();

      if (s.isLotus) {
        ctx.fillStyle = '#713f12';
        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✦ LOTUS', 0, 4);
      }
      ctx.restore();
    }

    function dropStone() {
      if (falling) return;
      falling = {
        x: Math.max(60, Math.min(canvas.width - 60, pointerX)),
        y: 66,
        vy: 0,
        vx: wind,
        ...currentSpec
      };
    }

    canvas.onpointermove = (e) => {
      const pt = getCanvasCoords(e);
      pointerX = pt.x;
    };
    canvas.onpointerdown = (e) => {
      if (soundEnabled) startAmbientMusic();
      const pt = getCanvasCoords(e);
      pointerX = pt.x;
      dropStone();
    };

    function loop() {
      if (mySession !== gameSessionId) return;

      // Warm twilight sunset sky
      const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
      bg.addColorStop(0, '#1e1b4b');
      bg.addColorStop(0.55, '#0f766e');
      bg.addColorStop(0.88, '#134e4a');
      bg.addColorStop(1, '#0f172a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Soft glowing moon / sun
      const moonGrad = ctx.createRadialGradient(730, 88, 8, 730, 88, 90);
      moonGrad.addColorStop(0, 'rgba(254, 243, 199, 0.92)');
      moonGrad.addColorStop(0.35, 'rgba(253, 224, 71, 0.22)');
      moonGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = moonGrad;
      ctx.beginPath();
      ctx.arc(730, 88, 90, 0, Math.PI * 2);
      ctx.fill();

      // Distant layered mountains
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.beginPath();
      ctx.moveTo(0, canvas.height - 34);
      ctx.lineTo(180, 270);
      ctx.lineTo(390, 355);
      ctx.lineTo(620, 250);
      ctx.lineTo(900, 345);
      ctx.lineTo(900, canvas.height - 34);
      ctx.closePath();
      ctx.fill();

      // Shimmering water surface
      ctx.fillStyle = 'rgba(20, 184, 166, 0.16)';
      ctx.fillRect(0, canvas.height - 34, canvas.width, 34);

      for (const wr of waterRipples) {
        wr.rx += 1.8;
        wr.alpha *= 0.95;
        ctx.beginPath();
        ctx.ellipse(wr.x, canvas.height - 20, wr.rx, wr.rx * 0.22, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(153, 246, 228, ${wr.alpha})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      waterRipples = waterRipples.filter((wr) => wr.alpha > 0.04);

      // Drifting ambient motes
      for (const m of ambientMotes) {
        m.x += m.vx + wind * 0.25;
        m.y += m.vy;
        m.phase += 0.04;
        if (m.y < 0) m.y = canvas.height - 40;
        if (m.x < 0) m.x = canvas.width;
        if (m.x > canvas.width) m.x = 0;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(254, 249, 195, ${0.25 + Math.sin(m.phase) * 0.2})`;
        ctx.fill();
      }

      // Wind indicator badge when breeze is active
      if (Math.abs(wind) > 0.05) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fillRect(18, 16, 175, 28);
        ctx.fillStyle = '#ccfbf1';
        ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(
          wind > 0 ? `🌬️ Gentle Breeze →` : `🌬️ ← Gentle Breeze`,
          28,
          34
        );
      }

      // Draw stacked stones
      for (let i = 0; i < stacked.length; i++) {
        const s = stacked[i];
        const angle = Math.sin(Date.now() * 0.004 + i) * s.wobble;
        drawStone(s, angle);
        s.wobble *= 0.96;
      }

      // Draw tumbled stones
      for (const t of tumbled) {
        t.vy += 0.45;
        t.x += t.vx;
        t.y += t.vy;
        t.angle += t.va;
        drawStone(t, t.angle);
      }
      tumbled = tumbled.filter((t) => t.y < canvas.height + 60);

      // Guide stone at top when ready
      const topStone = stacked[stacked.length - 1];
      if (!falling) {
        const previewX = Math.max(60, Math.min(canvas.width - 60, pointerX));
        const isAligned = Math.abs(previewX - topStone.x) <= 12;

        ctx.save();
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = isAligned ? 'rgba(253, 224, 71, 0.5)' : 'rgba(204, 251, 241, 0.22)';
        ctx.beginPath();
        ctx.moveTo(previewX, 82);
        ctx.lineTo(previewX, topStone.y - 16);
        ctx.stroke();
        ctx.restore();

        drawStone({ x: previewX, y: 66, ...currentSpec }, 0);
      } else {
        falling.vy += 0.55;
        falling.x += falling.vx;
        falling.y += falling.vy;
        const targetY = topStone.y - topStone.h / 2 - falling.h / 2 + 2;

        if (falling.y >= targetY) {
          const offset = falling.x - topStone.x;
          const maxOffset = topStone.w * 0.47;
          if (Math.abs(offset) <= maxOffset) {
            const isPerfect = Math.abs(offset) <= 10;
            const wobble = isPerfect ? 0.005 : (Math.abs(offset) / maxOffset) * 0.065;
            stacked.push({
              x: falling.x,
              y: targetY,
              w: falling.w,
              h: falling.h,
              topColor: falling.topColor,
              bottomColor: falling.bottomColor,
              isLotus: falling.isLotus,
              wobble
            });

            const count = stacked.length - 1;
            combo = isPerfect ? combo + 1 : 0;
            bestCount = Math.max(bestCount, count);
            scoreEl.textContent = `Stacked: ${count} · Best: ${bestCount}${combo >= 2 ? ` · 🔥 ${combo}x Centered` : ''}`;

            waterRipples.push({ x: topStone.x, rx: 35, alpha: 0.6 });
            if (isPerfect) {
              spawnBurst(falling.x, targetY, '#fde047', 16);
              addFloatingText(falling.x, targetY - 22, '✦ Perfect Balance!', '#fef08a');
            } else if (falling.isLotus) {
              spawnBurst(falling.x, targetY, '#5eead4', 16);
              addFloatingText(falling.x, targetY - 22, '✦ Lotus Base Widened', '#99f6e4');
            }

            if (soundEnabled) playCalmChime(count + (isPerfect ? 2 : 0), false);
            if (targetY < 140) {
              for (const s of stacked) s.y += 32;
            }

            // Introduce gentle varying breeze after 3 stones
            wind = count >= 3 ? (Math.random() - 0.5) * Math.min(1.8, 0.5 + count * 0.1) : 0;
            currentSpec = nextStoneSpec();
          } else {
            combo = 0;
            tumbled.push({
              ...falling,
              y: targetY,
              vx: offset > 0 ? 3.2 : -3.2,
              vy: -1.5,
              angle: 0,
              va: offset > 0 ? 0.06 : -0.06
            });
            addFloatingText(falling.x, targetY - 16, 'Try again gently', '#fca5a5');
            if (soundEnabled) playCalmChime(0, true);
          }
          falling = null;
        } else {
          drawStone(falling, 0);
        }
      }

      // Sparkle particles
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        p.life -= 0.025;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      particles = particles.filter((p) => p.life > 0);

      // Floating affirmations
      for (const ft of floatingTexts) {
        ft.y -= 0.7;
        ft.life -= 0.018;
        ctx.globalAlpha = Math.max(0, ft.life);
        ctx.fillStyle = ft.color;
        ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.globalAlpha = 1;
      }
      floatingTexts = floatingTexts.filter((ft) => ft.life > 0);

      state.gameRaf = requestAnimationFrame(loop);
    }

    state.gameRaf = requestAnimationFrame(loop);
  }

  // --- GAME 2: FIREFLY SHEPHERD ---
  function startFirefliesGame() {
    stopLoop();
    const mySession = gameSessionId;
    instrEl.textContent =
      'Tap or drag on the pond to create ripples that gently guide all 8 fireflies into the glowing center lotus.';

    const center = { x: canvas.width / 2, y: canvas.height / 2 };
    const TOTAL = 8;
    let guided = 0;
    let ripples = [];
    let fireflies = [];
    let isDragging = false;
    let lastRippleAt = 0;

    function spawnFireflies() {
      guided = 0;
      ripples = [];
      fireflies = Array.from({ length: TOTAL }, (_, i) => {
        const angle = (i / TOTAL) * Math.PI * 2 + Math.random() * 0.4;
        const dist = 150 + Math.random() * 140;
        return {
          x: Math.max(40, Math.min(canvas.width - 40, center.x + Math.cos(angle) * dist * 1.4)),
          y: Math.max(40, Math.min(canvas.height - 40, center.y + Math.sin(angle) * dist * 0.85)),
          vx: (Math.random() - 0.5) * 0.6,
          vy: (Math.random() - 0.5) * 0.6,
          home: false,
          phase: Math.random() * Math.PI * 2
        };
      });
      scoreEl.textContent = `Guided Home: 0 / ${TOTAL}`;
    }

    spawnFireflies();

    function addRipple(x, y) {
      ripples.push({ x, y, r: 8, maxR: 130, alpha: 0.75 });
      // Gently push nearby fireflies away from ripple center
      for (const f of fireflies) {
        if (f.home) continue;
        const dx = f.x - x;
        const dy = f.y - y;
        const d = Math.hypot(dx, dy);
        if (d > 4 && d < 150) {
          const force = ((150 - d) / 150) * 2.4;
          f.vx += (dx / d) * force;
          f.vy += (dy / d) * force;
        }
      }
    }

    canvas.onpointerdown = (e) => {
      if (soundEnabled) startAmbientMusic();
      isDragging = true;
      const pt = getCanvasCoords(e);
      addRipple(pt.x, pt.y);
      lastRippleAt = Date.now();
    };
    canvas.onpointermove = (e) => {
      if (!isDragging) return;
      const now = Date.now();
      if (now - lastRippleAt > 110) {
        const pt = getCanvasCoords(e);
        addRipple(pt.x, pt.y);
        lastRippleAt = now;
      }
    };
    window.onpointerup = () => { isDragging = false; };

    function loop() {
      if (mySession !== gameSessionId) return;
      const bg = ctx.createRadialGradient(
        center.x, center.y, 20,
        center.x, center.y, canvas.width * 0.65
      );
      bg.addColorStop(0, '#134e4a');
      bg.addColorStop(1, '#090d16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Center Lotus Sanctuary
      const lotusPulse = 36 + Math.sin(Date.now() * 0.003) * 4;
      ctx.beginPath();
      ctx.arc(center.x, center.y, lotusPulse + 14, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(94, 234, 212, 0.12)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(center.x, center.y, lotusPulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.25)';
      ctx.strokeStyle = 'rgba(153, 246, 228, 0.65)';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ccfbf1';
      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(guided === TOTAL ? 'Sanctuary Complete ✦' : 'Lotus Sanctuary', center.x, center.y + 4);

      // Ripples
      for (const r of ripples) {
        r.r += 2.2;
        r.alpha *= 0.96;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(125, 211, 252, ${r.alpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ripples = ripples.filter((r) => r.r < r.maxR && r.alpha > 0.03);

      // Fireflies
      for (const f of fireflies) {
        if (f.home) {
          // Orbit softly inside lotus
          f.phase += 0.03;
          const ox = center.x + Math.cos(f.phase) * 20;
          const oy = center.y + Math.sin(f.phase * 1.3) * 14;
          ctx.beginPath();
          ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = '#fde68a';
          ctx.fill();
          continue;
        }

        f.x += f.vx;
        f.y += f.vy;
        f.vx *= 0.97;
        f.vy *= 0.97;

        // Gentle boundary bounce
        if (f.x < 24 || f.x > canvas.width - 24) f.vx *= -0.8;
        if (f.y < 24 || f.y > canvas.height - 24) f.vy *= -0.8;
        f.x = Math.max(24, Math.min(canvas.width - 24, f.x));
        f.y = Math.max(24, Math.min(canvas.height - 24, f.y));

        const distHome = Math.hypot(f.x - center.x, f.y - center.y);
        if (distHome < lotusPulse) {
          f.home = true;
          guided += 1;
          scoreEl.textContent = `Guided Home: ${guided} / ${TOTAL}`;
          if (soundEnabled) playCalmChime(guided, false);
          continue;
        }

        const glow = 6 + Math.sin(Date.now() * 0.006 + f.phase) * 2;
        ctx.beginPath();
        ctx.arc(f.x, f.y, glow + 6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.18)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(f.x, f.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#fef08a';
        ctx.fill();
      }

      state.gameRaf = requestAnimationFrame(loop);
    }

    state.gameRaf = requestAnimationFrame(loop);
  }

  function launchActiveGame() {
    if (activeGame === 'stones') startStonesGame();
    else startFirefliesGame();
  }

  document.querySelectorAll('[data-game-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      if (soundEnabled) startAmbientMusic();
      activeGame = tab.getAttribute('data-game-tab');
      document.querySelectorAll('[data-game-tab]').forEach((t) => {
        t.classList.toggle('active', t === tab);
      });
      launchActiveGame();
    });
  });

  document.getElementById('game-reset-btn').addEventListener('click', () => {
    if (soundEnabled) startAmbientMusic();
    launchActiveGame();
  });

  if (soundEnabled) startAmbientMusic();
  launchActiveGame();
}

function openBreathingModal() {
  document.getElementById('breathe-modal-backdrop')?.remove();

  const backdrop = document.createElement('div');
  backdrop.id = 'breathe-modal-backdrop';
  backdrop.className = 'call-modal-backdrop';
  backdrop.innerHTML = `
    <div class="breathe-modal" role="dialog" aria-modal="true" aria-label="60-Second Guided Breathing">
      <div>
        <span class="eyebrow">60-Second Grounding</span>
        <h2 style="margin: 4px 0 4px; font-size: 20px;">Take a slow breath</h2>
        <p class="subtitle" style="font-size: 13px;">Follow the circle gently. No rush.</p>
      </div>

      <div class="breathe-orb-wrap">
        <div id="breathe-orb" class="breathe-orb">Inhale</div>
      </div>

      <div id="breathe-timer" style="font-size: 13px; font-weight: 700; color: var(--text-muted);">60s remaining</div>

      <button type="button" id="close-breathe-modal" class="btn btn-secondary" style="padding: 9px 18px; font-size: 13px;">Close</button>
    </div>
  `;

  document.body.appendChild(backdrop);

  const orb = document.getElementById('breathe-orb');
  const timerEl = document.getElementById('breathe-timer');
  let secondsLeft = 60;
  let phaseTick = 0;

  function updatePhase() {
    const cycle = phaseTick % 12;
    orb.classList.remove('inhale', 'hold', 'exhale');
    if (cycle < 4) {
      orb.classList.add('inhale');
      orb.textContent = `Inhale (${4 - cycle})`;
    } else if (cycle < 8) {
      orb.classList.add('hold');
      orb.textContent = `Hold (${8 - cycle})`;
    } else {
      orb.classList.add('exhale');
      orb.textContent = `Exhale (${12 - cycle})`;
    }
    phaseTick += 1;
  }

  updatePhase();
  const interval = setInterval(() => {
    secondsLeft -= 1;
    if (secondsLeft <= 0) {
      clearInterval(interval);
      orb.classList.remove('inhale', 'hold', 'exhale');
      orb.textContent = 'Done ✓';
      timerEl.textContent = 'Great job taking a moment for yourself.';
      return;
    }
    timerEl.textContent = `${secondsLeft}s remaining`;
    updatePhase();
  }, 1000);

  const close = () => {
    clearInterval(interval);
    backdrop.remove();
  };
  document.getElementById('close-breathe-modal').addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
}

async function openGroupCallModal(group, user, directSession = null) {
  const existing = document.getElementById('call-modal-backdrop');
  if (existing) existing.remove();

  const backdrop = document.createElement('div');
  backdrop.id = 'call-modal-backdrop';
  backdrop.className = 'call-modal-backdrop';
  backdrop.innerHTML = `
    <div class="call-modal" role="dialog" aria-modal="true" aria-label="Video / Audio Call">
      <div class="call-modal-header">
        <div>
          <h2>${escapeHtml(group.name)} — Video / Audio Call</h2>
          <p id="call-subtitle">${directSession ? `Connecting ${directSession.mode === 'audio' ? '🎧 Audio' : '🎥 Video'} call with ${escapeHtml(directSession.peerName || 'Peer')}...` : 'Select an online peer below to ring them'}</p>
        </div>
        <div class="call-modal-actions">
          <button type="button" class="icon-btn" id="close-call-modal" aria-label="Close call">&times;</button>
        </div>
      </div>

      ${
        directSession
          ? ''
          : `<div id="call-peers-bar" class="call-peers-bar">
              <div class="call-peers-header">
                <span>Online Peers Available for Calls</span>
                <span id="call-peers-count">Checking online peers...</span>
              </div>
              <div id="call-ring-slot"></div>
              <div id="call-peers-list" class="call-peers-list"></div>
            </div>`
      }

      <div id="rtc-stage" class="rtc-stage" style="${directSession ? '' : 'display: none;'}">
        <div class="rtc-grid">
          <div class="rtc-tile">
            <video id="rtc-local-video" class="rtc-video" autoplay muted playsinline></video>
            <div id="rtc-local-fallback" class="rtc-avatar-fallback" style="display: none;">
              <div class="rtc-avatar-circle">${escapeHtml(getInitials(user.name))}</div>
              <span>${escapeHtml(user.name)} (You)</span>
            </div>
            <span class="rtc-name-tag">${escapeHtml(user.name)} (You)</span>
          </div>

          <div class="rtc-tile">
            <video id="rtc-remote-video" class="rtc-video" autoplay playsinline></video>
            <div id="rtc-remote-fallback" class="rtc-avatar-fallback">
              <div class="rtc-avatar-circle" id="rtc-remote-initials">P</div>
              <span id="rtc-remote-status">Connecting to peer...</span>
            </div>
            <span class="rtc-name-tag" id="rtc-remote-name">${escapeHtml(directSession?.peerName || 'Peer')}</span>
          </div>
        </div>

        <div class="rtc-controls">
          <button type="button" id="rtc-mute-btn" class="rtc-ctrl-btn">🎤 Mute Mic</button>
          <button type="button" id="rtc-cam-btn" class="rtc-ctrl-btn">📷 Camera Off</button>
          <button type="button" id="rtc-end-btn" class="rtc-ctrl-btn end">End Call</button>
        </div>
      </div>

      ${
        directSession
          ? ''
          : `<div id="call-standby" style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 24px; text-align: center; background: #f8fafc;">
              <p class="subtitle" style="max-width: 440px;">Choose an online peer above and click <strong>Audio Call</strong> or <strong>Video Call</strong>. Once they accept, your live call starts right here.</p>
            </div>`
      }
    </div>
  `;

  document.body.appendChild(backdrop);

  let outgoingPoll = null;
  let rtcPoll = null;
  let pc = null;
  let localStream = null;
  let activeRoomSlug = null;

  const close = () => {
    if (activeRoomSlug) {
      fetch('/api/rtc/signal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomSlug: activeRoomSlug,
          fromUserId: user.id,
          type: 'hangup',
          payload: {}
        }),
        keepalive: true
      }).catch(() => {});
    }
    if (outgoingPoll) clearInterval(outgoingPoll);
    if (rtcPoll) clearInterval(rtcPoll);
    if (pc) {
      try { pc.close(); } catch {}
      pc = null;
    }
    if (localStream) {
      localStream.getTracks().forEach((t) => t.stop());
      localStream = null;
    }
    backdrop.remove();
  };

  backdrop.querySelector('#close-call-modal').addEventListener('click', close);
  document.getElementById('rtc-end-btn')?.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  async function startWebRtcSession(roomSlug, mode, peerName, isCaller) {
    activeRoomSlug = roomSlug;
    const stage = document.getElementById('rtc-stage');
    const standby = document.getElementById('call-standby');
    const peersBar = document.getElementById('call-peers-bar');
    const subtitle = document.getElementById('call-subtitle');
    const localVideo = document.getElementById('rtc-local-video');
    const localFallback = document.getElementById('rtc-local-fallback');
    const remoteVideo = document.getElementById('rtc-remote-video');
    const remoteFallback = document.getElementById('rtc-remote-fallback');
    const remoteStatus = document.getElementById('rtc-remote-status');
    const remoteNameEl = document.getElementById('rtc-remote-name');
    const remoteInitials = document.getElementById('rtc-remote-initials');
    const muteBtn = document.getElementById('rtc-mute-btn');
    const camBtn = document.getElementById('rtc-cam-btn');

    if (peersBar) peersBar.style.display = 'none';
    if (standby) standby.style.display = 'none';
    stage.style.display = 'flex';
    if (subtitle) subtitle.textContent = `Live ${mode === 'audio' ? '🎧 Audio' : '🎥 Video'} Call with ${peerName}`;
    if (remoteNameEl) remoteNameEl.textContent = peerName;
    if (remoteInitials) remoteInitials.textContent = getInitials(peerName);

    const wantVideo = mode === 'video';
    try {
      localStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: wantVideo
      });
    } catch {
      try {
        localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      } catch {
        localStream = null;
      }
    }

    if (localStream && localStream.getVideoTracks().length > 0) {
      localVideo.srcObject = localStream;
      localFallback.style.display = 'none';
    } else {
      localVideo.style.display = 'none';
      localFallback.style.display = 'flex';
      camBtn.style.display = 'none';
    }

    let micMuted = false;
    let camOff = false;
    muteBtn.addEventListener('click', () => {
      micMuted = !micMuted;
      localStream?.getAudioTracks().forEach((t) => { t.enabled = !micMuted; });
      muteBtn.classList.toggle('muted', micMuted);
      muteBtn.textContent = micMuted ? '🔇 Unmute Mic' : '🎤 Mute Mic';
    });
    camBtn.addEventListener('click', () => {
      camOff = !camOff;
      localStream?.getVideoTracks().forEach((t) => { t.enabled = !camOff; });
      camBtn.classList.toggle('muted', camOff);
      camBtn.textContent = camOff ? '📷 Camera On' : '📷 Camera Off';
      localFallback.style.display = camOff ? 'flex' : 'none';
    });

    pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    if (localStream) {
      localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
    } else {
      pc.addTransceiver('audio', { direction: 'recvonly' });
      if (wantVideo) pc.addTransceiver('video', { direction: 'recvonly' });
    }

    pc.ontrack = (event) => {
      const [stream] = event.streams;
      if (stream) {
        remoteVideo.srcObject = stream;
        if (stream.getVideoTracks().length > 0) {
          remoteFallback.style.display = 'none';
        } else if (remoteStatus) {
          remoteStatus.textContent = '🎧 Audio Connected';
        }
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected' && remoteStatus) {
        remoteStatus.textContent = mode === 'audio' ? '🎧 Audio Connected' : 'Connected';
      }
    };

    const sendSignal = (type, payload) =>
      fetch('/api/rtc/signal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomSlug, fromUserId: user.id, type, payload })
      }).catch(() => {});

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal('ice', event.candidate);
      }
    };

    let lastSignalId = 0;
    const pendingIce = [];

    rtcPoll = setInterval(async () => {
      if (!pc) return;
      try {
        const r = await fetch(
          `/api/rtc/poll?roomSlug=${encodeURIComponent(roomSlug)}&excludeUserId=${encodeURIComponent(user.id)}&after=${lastSignalId}`,
          { cache: 'no-store' }
        );
        const d = await r.json();
        const signals = Array.isArray(d.signals) ? d.signals : [];
        for (const sig of signals) {
          lastSignalId = Math.max(lastSignalId, sig.id);
          if (sig.type === 'offer' && !isCaller) {
            await pc.setRemoteDescription(new RTCSessionDescription(sig.payload));
            while (pendingIce.length > 0) {
              await pc.addIceCandidate(new RTCIceCandidate(pendingIce.shift()));
            }
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await sendSignal('answer', answer);
          } else if (sig.type === 'answer' && isCaller) {
            await pc.setRemoteDescription(new RTCSessionDescription(sig.payload));
            while (pendingIce.length > 0) {
              await pc.addIceCandidate(new RTCIceCandidate(pendingIce.shift()));
            }
          } else if (sig.type === 'ice' && sig.payload) {
            if (pc.remoteDescription) {
              await pc.addIceCandidate(new RTCIceCandidate(sig.payload));
            } else {
              pendingIce.push(sig.payload);
            }
          } else if (sig.type === 'hangup') {
            remoteVideo.srcObject = null;
            remoteVideo.style.display = 'none';
            remoteFallback.style.display = 'flex';
            if (remoteStatus) remoteStatus.textContent = `${peerName} left the call`;
            if (rtcPoll) {
              clearInterval(rtcPoll);
              rtcPoll = null;
            }
            if (pc) {
              try { pc.close(); } catch {}
              pc = null;
            }
            break;
          }
        }
      } catch {
        // ignore transient poll errors
      }
    }, 650);

    if (isCaller) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await sendSignal('offer', offer);
    }
  }

  if (directSession) {
    startWebRtcSession(
      directSession.roomSlug,
      directSession.mode,
      directSession.peerName || 'Peer',
      Boolean(directSession.isCaller)
    );
    return;
  }

  const ringSlot = document.getElementById('call-ring-slot');

  async function startInvite(targets, label, mode, isGroup = false) {
    ringSlot.innerHTML = `<div class="call-ring-status"><span>Calling <strong>${escapeHtml(label)}</strong> (${mode === 'audio' ? '🎧 Audio' : '🎥 Video'})... Waiting for acceptance.</span></div>`;
    const targetIds = Array.isArray(targets) ? targets.map((p) => p.id) : [targets.id];
    const res = await fetch('/api/calls/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fromUserId: user.id,
        fromName: user.name,
        toUserIds: targetIds,
        toName: label,
        isGroup,
        groupId: group.id,
        groupName: group.name,
        mode
      })
    });
    const data = await res.json();
    if (!res.ok || !data.invite) {
      ringSlot.innerHTML = `<div class="alert alert-error" style="margin:0;">Could not reach peers.</div>`;
      return;
    }

    const inviteId = data.invite.id;
    if (outgoingPoll) clearInterval(outgoingPoll);
    outgoingPoll = setInterval(async () => {
      try {
        const pollRes = await fetch(`/api/calls/poll?userId=${encodeURIComponent(user.id)}`, {
          cache: 'no-store'
        });
        const pollData = await pollRes.json();
        const out = pollData.outgoing;
        if (!out || out.id !== inviteId) return;

        if (out.status === 'accepted') {
          clearInterval(outgoingPoll);
          outgoingPoll = null;
          startWebRtcSession(out.roomSlug, out.mode, label, true);
        } else if (out.status === 'rejected') {
          clearInterval(outgoingPoll);
          outgoingPoll = null;
          ringSlot.innerHTML = `<div class="alert alert-error" style="margin:0;">${escapeHtml(label)} declined the call.</div>`;
        }
      } catch {
        // ignore transient poll error
      }
    }, 1000);
  }

  try {
    const res = await fetch(
      `/api/groups/${encodeURIComponent(group.id)}/call-peers?excludeUserId=${encodeURIComponent(user.id)}`,
      { cache: 'no-store' }
    );
    const data = await res.json();
    const peers = Array.isArray(data.peers) ? data.peers : [];
    const countEl = document.getElementById('call-peers-count');
    const listEl = document.getElementById('call-peers-list');
    if (!countEl || !listEl) return;

    countEl.textContent = `${peers.length} online`;
    if (peers.length === 0) {
      listEl.innerHTML = `<span class="consent-sub">No other peers with call consent are online in this circle right now. (Open another browser tab signed in as a consenting peer to test live ringing!)</span>`;
    } else {
      const allConsentVideo = Boolean(user.callConsent?.video) && peers.every((p) => p.video);
      const lowestGroupMode = allConsentVideo ? 'video' : 'audio';

      const groupCallBanner = `
        <div class="call-peer-row" style="background: linear-gradient(135deg, #eef2ff 0%, #f0fdfa 100%); border-color: #99f6e4;">
          <div class="call-peer-info">
            <span>👥 Group Call with all ${peers.length} online peers</span>
            <span class="call-mode-tag ${lowestGroupMode === 'video' ? 'video' : ''}">
              ${lowestGroupMode === 'audio' ? '🎧 Audio-only (lowest common consent)' : '🎥 Video (all consented)'}
            </span>
          </div>
          <div class="call-peer-btns">
            <button type="button" id="start-group-call-btn" class="call-action-btn ${lowestGroupMode === 'video' ? 'video' : ''}">
              ${lowestGroupMode === 'audio' ? '🎧 Start Group Audio Call' : '🎥 Start Group Video Call'}
            </button>
          </div>
        </div>
      `;

      listEl.innerHTML =
        groupCallBanner +
        peers
          .map((p) => {
            return `
              <div class="call-peer-row">
                <div class="call-peer-info">
                  <span class="status-dot" aria-hidden="true"></span>
                  <span>${escapeHtml(p.name)}</span>
                  ${p.audio ? `<span class="call-mode-tag">🎧 Audio</span>` : ''}
                  ${p.video ? `<span class="call-mode-tag video">🎥 Video</span>` : ''}
                </div>
                <div class="call-peer-btns">
                  ${p.audio ? `<button type="button" class="call-action-btn" data-call-peer="${escapeHtml(p.id)}" data-call-mode="audio">🎧 Audio Call</button>` : ''}
                  ${p.video ? `<button type="button" class="call-action-btn video" data-call-peer="${escapeHtml(p.id)}" data-call-mode="video">🎥 Video Call</button>` : ''}
                </div>
              </div>
            `;
          })
          .join('');

      document.getElementById('start-group-call-btn')?.addEventListener('click', () => {
        startInvite(peers, `${peers.length} circle peers`, lowestGroupMode, true);
      });

      listEl.querySelectorAll('[data-call-peer]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pid = btn.getAttribute('data-call-peer');
          const mode = btn.getAttribute('data-call-mode');
          const peer = peers.find((p) => p.id === pid);
          if (peer) startInvite(peer, peer.name, mode, false);
        });
      });
    }
  } catch {
    const countEl = document.getElementById('call-peers-count');
    if (countEl) countEl.textContent = 'Could not load online peers';
  }
}

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #0d9488 0%, #10b981 100%)',
  'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
  'linear-gradient(135deg, #f97316 0%, #fb7185 100%)',
  'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
  'linear-gradient(135deg, #d946ef 0%, #ec4899 100%)'
];

function getAvatarGradient(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
}

function getInitials(name = 'P') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'P';
}

function formatTime(ts) {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function renderChat() {
  if (!state.session) {
    navigate('/signin');
    return;
  }

  const { user, group } = state.session;
  let warnings = 0;
  let lastRenderedCount = 0;

  appEl.innerHTML = `
    <section class="chat-card">
      <header class="chat-header">
        <div class="chat-header-left">
          <button type="button" class="icon-btn" id="chat-back-btn" title="Back to Dashboard" aria-label="Back to Dashboard">
            ←
          </button>
          <div class="chat-title-wrap">
            <button type="button" id="chat-title-toggle" class="chat-title-btn" title="Click to see who is online in this circle">
              <h1>${escapeHtml(group.name)}</h1>
              <span class="chat-title-caret">▾</span>
            </button>
            <p>${escapeHtml(group.category)} · Signed in as ${escapeHtml(user.name)} · <span style="color: var(--primary); font-weight: 600;">Tap title for online peers</span></p>
          </div>
        </div>

        <div class="chat-header-badges">
          <span class="status-pill" title="Messages are screened automatically for abuse">
            <span class="status-dot" aria-hidden="true"></span>
            AI Moderated
          </span>
          <span id="strike-badge" class="strike-pill" style="display: none;"></span>
          <button type="button" class="btn btn-secondary" id="chat-breathe-btn" style="padding: 6px 12px; font-size: 12.5px;" title="60-second guided breathing">🌬️ Breather</button>
          <button type="button" class="btn btn-ai" id="chat-call-btn" style="padding: 6px 13px; font-size: 12.5px;">🎥 Video / Audio Call</button>
          <button type="button" class="btn btn-secondary" id="chat-signout-btn" style="padding: 6px 12px; font-size: 12.5px;">Sign Out</button>
        </div>
      </header>

      <div id="chat-online-drawer" class="chat-online-drawer" style="display: none;">
        <div class="call-peers-header">
          <span>Online in ${escapeHtml(group.shortName || group.name)}</span>
          <span id="chat-online-count">Loading...</span>
        </div>
        <div id="chat-online-list" class="call-peers-list"></div>
      </div>

      <div id="chat-feed" class="chat-feed" aria-live="polite"></div>

      <div id="chat-crisis-slot"></div>
      <div id="chat-warn-slot"></div>

      <footer class="chat-footer">
        <div class="icebreakers" aria-label="Conversation starters">
          <button type="button" class="icebreaker-chip" data-starter="Today felt really heavy, just wanted to check in.">Today felt heavy, just checking in</button>
          <button type="button" class="icebreaker-chip" data-starter="How is everyone holding up this week?">How is everyone holding up?</button>
          <button type="button" class="icebreaker-chip" data-starter="Just here to listen and be around people who get it.">Just here to listen</button>
        </div>

        <div id="attach-preview-slot"></div>

        <form id="chat-form" class="chat-composer">
          <input
            id="chat-file-input"
            type="file"
            accept="image/*,.pdf,.txt"
            style="display: none;"
          />
          <input
            id="chat-input"
            type="text"
            autocomplete="off"
            placeholder="Share respectfully as ${escapeHtml(user.name)}..."
          />
          <button type="button" id="chat-attach-btn" class="mic-btn" title="Attach image or file (max 2 MB)" aria-label="Attach file">
            ${CLIP_ICON}
          </button>
          <button type="button" id="chat-mic-btn" class="mic-btn" title="Speak instead of typing" aria-label="Voice to text">
            ${MIC_ICON}
          </button>
          <button type="submit" id="chat-send-btn" class="btn btn-primary chat-send-btn">Send</button>
        </form>
      </footer>
    </section>
  `;

  const feedEl = document.getElementById('chat-feed');
  const warnSlot = document.getElementById('chat-warn-slot');
  const crisisSlot = document.getElementById('chat-crisis-slot');
  const strikeBadge = document.getElementById('strike-badge');
  const inputEl = document.getElementById('chat-input');
  const sendBtn = document.getElementById('chat-send-btn');
  const fileInput = document.getElementById('chat-file-input');
  const attachBtn = document.getElementById('chat-attach-btn');
  const attachPreviewSlot = document.getElementById('attach-preview-slot');
  const onlineDrawer = document.getElementById('chat-online-drawer');
  const titleToggleBtn = document.getElementById('chat-title-toggle');
  let pendingAttachment = null;

  async function loadOnlineDrawer() {
    const countEl = document.getElementById('chat-online-count');
    const listEl = document.getElementById('chat-online-list');
    if (!countEl || !listEl) return;
    try {
      const res = await fetch(`/api/groups/${encodeURIComponent(group.id)}/online-users`, {
        cache: 'no-store'
      });
      const data = await res.json();
      const online = Array.isArray(data.users) ? data.users : [];
      countEl.textContent = `${online.length} online`;
      if (online.length === 0) {
        listEl.innerHTML = `<span class="consent-sub">No peers online right now.</span>`;
      } else {
        listEl.innerHTML = online
          .map((u) => {
            const isMe = u.id === user.id;
            return `<span class="call-peer-chip"><span class="status-dot" aria-hidden="true"></span> ${escapeHtml(isMe ? `${u.name} (You)` : u.name)}</span>`;
          })
          .join('');
      }
    } catch {
      countEl.textContent = 'Could not load online users';
    }
  }

  titleToggleBtn.addEventListener('click', () => {
    const isOpen = onlineDrawer.style.display !== 'none';
    onlineDrawer.style.display = isOpen ? 'none' : 'flex';
    if (!isOpen) loadOnlineDrawer();
  });

  function renderAttachPreview() {
    if (!pendingAttachment) {
      attachPreviewSlot.innerHTML = '';
      return;
    }
    const kb = Math.max(1, Math.round((pendingAttachment.size || 0) / 1024));
    const isImage = pendingAttachment.mimeType?.startsWith('image/');
    attachPreviewSlot.innerHTML = `
      <div class="attach-preview-bar">
        <div class="attach-preview-meta">
          ${isImage ? `<img class="attach-preview-thumb" src="${escapeHtml(pendingAttachment.dataUrl)}" alt="Preview" onerror="this.style.display='none'" />` : ''}
          <span>📎 ${escapeHtml(pendingAttachment.name)} (${kb} KB)</span>
        </div>
        <button type="button" class="banner-close" id="clear-attach-btn" aria-label="Remove attachment">&times;</button>
      </div>
    `;
    document.getElementById('clear-attach-btn').addEventListener('click', () => {
      pendingAttachment = null;
      fileInput.value = '';
      renderAttachPreview();
    });
  }

  attachBtn.addEventListener('click', () => {
    if (warnings >= 3) return;
    fileInput.click();
  });

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showWarning('Attachments must be 2 MB or smaller.');
      fileInput.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      pendingAttachment = {
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
        dataUrl: String(reader.result || '')
      };
      renderAttachPreview();
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('chat-back-btn').addEventListener('click', () => {
    navigate('/dashboard');
  });

  document.getElementById('chat-signout-btn').addEventListener('click', () => {
    markOffline();
    saveSession(null);
    navigate('/signin');
  });

  document.getElementById('chat-call-btn').addEventListener('click', () => {
    openGroupCallModal(group, user);
  });

  document.getElementById('chat-breathe-btn')?.addEventListener('click', () => {
    openBreathingModal();
  });

  attachVoiceInput(document.getElementById('chat-mic-btn'), inputEl);

  document.querySelectorAll('.icebreaker-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (warnings >= 3) return;
      inputEl.value = chip.getAttribute('data-starter') || '';
      inputEl.focus();
    });
  });

  const renderedIds = new Set();
  const REACTION_EMOJIS = ['🫂', '🤍', '🙏'];

  function buildReactionsHtml(m) {
    const rx = m.reactions || {};
    return REACTION_EMOJIS.map((emoji) => {
      const usersList = Array.isArray(rx[emoji]) ? rx[emoji] : [];
      const active = usersList.includes(user.id);
      const count = usersList.length;
      return `<button type="button" class="react-btn ${active ? 'active' : ''}" data-react-msg="${escapeHtml(m.id)}" data-react-emoji="${emoji}">${emoji}${count > 0 ? ` <span>${count}</span>` : ''}</button>`;
    }).join('');
  }

  feedEl.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-react-msg]');
    if (!btn) return;
    const msgId = btn.getAttribute('data-react-msg');
    const emoji = btn.getAttribute('data-react-emoji');
    try {
      const res = await fetch(
        `/api/groups/${encodeURIComponent(group.id)}/messages/${encodeURIComponent(msgId)}/react`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ emoji, userId: user.id })
        }
      );
      const data = await res.json();
      if (res.ok && data.message) {
        const container = feedEl.querySelector(`[data-reactions-for="${msgId}"]`);
        if (container) container.innerHTML = buildReactionsHtml(data.message);
      }
    } catch {
      // ignore
    }
  });

  function renderMessages(messages) {
    // Update reaction counts on already-rendered messages
    for (const m of messages) {
      if (renderedIds.has(m.id) && m.role !== 'system') {
        const container = feedEl.querySelector(`[data-reactions-for="${m.id}"]`);
        if (container) {
          const nextHtml = buildReactionsHtml(m);
          if (container.innerHTML !== nextHtml) container.innerHTML = nextHtml;
        }
      }
    }

    const newMessages = messages.filter((m) => !renderedIds.has(m.id));
    if (newMessages.length === 0) return;

    const isInitial = renderedIds.size === 0;
    const isNearBottom =
      feedEl.scrollHeight - feedEl.scrollTop - feedEl.clientHeight < 100;

    const html = newMessages
      .map((m) => {
        renderedIds.add(m.id);
        if (m.role === 'system') {
          return `<div class="msg-system"><span>${escapeHtml(m.content)}</span></div>`;
        }
        const isAiCompanion = m.role === 'ai-companion';
        const isMe = !isAiCompanion && m.author === user.name;
        const avatarBg = isAiCompanion
          ? 'linear-gradient(135deg, #6366f1 0%, #0d9488 100%)'
          : isMe
            ? 'linear-gradient(135deg, #0f766e 0%, #10b981 100%)'
            : getAvatarGradient(m.author);
        const avatarText = isAiCompanion ? '✦' : escapeHtml(getInitials(m.author));
        let attachmentHtml = '';
        if (m.attachment?.dataUrl) {
          if (m.attachment.mimeType?.startsWith('image/')) {
            attachmentHtml = `
              <a class="msg-attachment-link" href="${escapeHtml(m.attachment.dataUrl)}" download="${escapeHtml(m.attachment.name)}" title="Click to download ${escapeHtml(m.attachment.name)}">
                <img
                  class="msg-attachment-img"
                  src="${escapeHtml(m.attachment.dataUrl)}"
                  alt="${escapeHtml(m.attachment.name)}"
                  onerror="this.style.display='none'; this.nextElementSibling.style.display='inline-flex';"
                />
                <span class="msg-attachment-file" style="display: none;">🖼️ ${escapeHtml(m.attachment.name)} · Download</span>
              </a>`;
          } else {
            attachmentHtml = `<a class="msg-attachment-file" href="${escapeHtml(m.attachment.dataUrl)}" download="${escapeHtml(m.attachment.name)}">📄 ${escapeHtml(m.attachment.name)} · Download</a>`;
          }
        }
        return `
          <div class="msg-row ${isMe ? 'me' : 'peer'} ${isAiCompanion ? 'ai-companion' : ''}">
            <div class="msg-avatar" style="background: ${avatarBg};" aria-hidden="true">${avatarText}</div>
            <div class="msg-body">
              <div class="msg-meta">
                <strong>${escapeHtml(isMe ? `${m.author} (You)` : m.author)}</strong>
                ${isAiCompanion ? `<span class="ai-companion-badge">✦ AI Companion</span>` : ''}
                <span>${escapeHtml(formatTime(m.createdAt))}</span>
              </div>
              <div class="msg-bubble">
                ${m.content ? `<div>${escapeHtml(m.content)}</div>` : ''}
                ${attachmentHtml}
              </div>
              <div class="msg-reactions" data-reactions-for="${escapeHtml(m.id)}">
                ${buildReactionsHtml(m)}
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    feedEl.insertAdjacentHTML('beforeend', html);
    if (isInitial || isNearBottom) {
      feedEl.scrollTop = feedEl.scrollHeight;
    }
  }

  async function syncMessages() {
    try {
      const res = await fetch(`/api/groups/${encodeURIComponent(group.id)}/messages`, {
        cache: 'no-store'
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.messages)) {
        renderMessages(data.messages);
      }
    } catch {
      // Ignore transient polling errors
    }
  }

  function showWarning(text) {
    warnings += 1;
    strikeBadge.style.display = 'inline-flex';
    strikeBadge.textContent = `Warnings: ${warnings}/3`;

    warnSlot.innerHTML = `
      <div class="chat-banner chat-banner-warn" role="alert">
        <span><strong>AI Moderator:</strong> ${escapeHtml(text)} (Warning ${warnings}/3)</span>
        <button type="button" class="banner-close" aria-label="Dismiss">&times;</button>
      </div>
    `;
    warnSlot.querySelector('.banner-close').addEventListener('click', () => {
      warnSlot.innerHTML = '';
    });

    if (warnings >= 3) {
      inputEl.disabled = true;
      sendBtn.disabled = true;
      inputEl.placeholder = 'Messaging paused after 3 moderator warnings.';
    }
  }

  function showCrisisSupport() {
    crisisSlot.innerHTML = `
      <div class="chat-banner chat-banner-crisis" role="status">
        <div class="crisis-top">
          <strong>You matter, and free confidential support is available right now</strong>
          <button type="button" class="banner-close" aria-label="Dismiss">&times;</button>
        </div>
        <span>Peers here care, and trained counselors can support you immediately if you feel unsafe:</span>
        <div class="crisis-actions">
          <span class="crisis-pill">US/Canada: Call or text 988</span>
          <a href="https://findahelpline.com/" target="_blank" rel="noreferrer" class="crisis-pill crisis-pill-primary">Find a local helpline</a>
        </div>
      </div>
    `;
    crisisSlot.querySelector('.banner-close').addEventListener('click', () => {
      crisisSlot.innerHTML = '';
    });
  }

  document.getElementById('chat-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = inputEl.value.trim();
    if ((!content && !pendingAttachment) || warnings >= 3 || sendBtn.disabled) return;

    sendBtn.disabled = true;
    sendBtn.textContent = 'Checking...';

    try {
      const res = await fetch(`/api/groups/${encodeURIComponent(group.id)}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: user.name,
          content,
          attachment: pendingAttachment
        })
      });
      const data = await res.json();

      if (!res.ok) {
        showWarning(data.error || 'Unable to send right now. Please try again.');
      } else if (data.blocked) {
        showWarning(
          data.moderation?.userWarning ||
            'Your message was held back to keep this space respectful.'
        );
      } else {
        if (data.crisis) {
          showCrisisSupport();
        }
        inputEl.value = '';
        pendingAttachment = null;
        fileInput.value = '';
        renderAttachPreview();
        await syncMessages();
      }
    } catch {
      showWarning('Unable to send right now. Please try again.');
    } finally {
      if (warnings < 3) {
        sendBtn.disabled = false;
      }
      sendBtn.textContent = 'Send';
    }
  });

  syncMessages();
  state.chatPollTimer = setInterval(syncMessages, 1200);
}

function render() {
  if (state.chatPollTimer) {
    clearInterval(state.chatPollTimer);
    state.chatPollTimer = null;
  }
  if (state.activeRecognition) {
    try { state.activeRecognition.stop(); } catch {}
    state.activeRecognition = null;
  }
  if (state.gameRaf) {
    cancelAnimationFrame(state.gameRaf);
    state.gameRaf = null;
  }
  stopAmbientMusic();

  const path = window.location.pathname;
  updateNavActive(path);

  if (path === '/onboarding') {
    renderOnboarding();
  } else if (path === '/ai-match') {
    renderAiMatch();
  } else if (path === '/dashboard') {
    renderDashboard();
  } else if (path === '/chat') {
    renderChat();
  } else if (path === '/games') {
    renderGames();
  } else {
    renderSignIn();
  }
}

// Intercept SPA navigation clicks
document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-link], [data-route]');
  if (!link) return;
  const target = link.getAttribute('data-link') || link.getAttribute('data-route');
  if (target) {
    e.preventDefault();
    navigate(target);
  }
});

window.addEventListener('popstate', render);

let activeIncomingId = null;

function removeIncomingCallToast() {
  document.getElementById('incoming-call-toast')?.remove();
  activeIncomingId = null;
}

function showIncomingCallToast(invite) {
  if (activeIncomingId === invite.id) return;
  removeIncomingCallToast();
  activeIncomingId = invite.id;

  const toast = document.createElement('div');
  toast.id = 'incoming-call-toast';
  toast.className = 'incoming-call-toast';
  toast.setAttribute('role', 'alertdialog');
  toast.innerHTML = `
    <div class="incoming-call-title">
      <span class="status-dot" aria-hidden="true"></span>
      <span>Incoming ${invite.isGroup ? 'Group ' : ''}${invite.mode === 'audio' ? '🎧 Audio' : '🎥 Video'} Call</span>
    </div>
    <p class="incoming-call-sub">
      <strong>${escapeHtml(invite.fromName)}</strong> is calling you in <strong>${escapeHtml(invite.groupName || 'your circle')}</strong>.
    </p>
    <div class="incoming-call-actions">
      <button type="button" class="btn btn-primary" id="accept-incoming-call" style="flex:1; padding: 9px 12px; font-size: 13px;">Accept</button>
      <button type="button" class="btn btn-decline" id="reject-incoming-call" style="flex:1; padding: 9px 12px; font-size: 13px;">Reject</button>
    </div>
  `;

  document.body.appendChild(toast);

  document.getElementById('accept-incoming-call').addEventListener('click', async () => {
    await fetch('/api/calls/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        inviteId: invite.id,
        userId: state.session?.user?.id || '',
        action: 'accept'
      })
    });
    removeIncomingCallToast();
    const targetGroup =
      state.groups.find((g) => g.id === invite.groupId) ||
      state.session?.group ||
      { id: invite.groupId, name: invite.groupName || 'Support Circle' };
    openGroupCallModal(targetGroup, state.session.user, {
      roomSlug: invite.roomSlug,
      mode: invite.mode,
      peerName: invite.fromName,
      isCaller: false
    });
  });

  document.getElementById('reject-incoming-call').addEventListener('click', async () => {
    await fetch('/api/calls/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        inviteId: invite.id,
        userId: state.session?.user?.id || '',
        action: 'reject'
      })
    });
    removeIncomingCallToast();
  });
}

function markOffline() {
  const userId = state.session?.user?.id;
  if (!userId) return;
  fetch('/api/presence/offline', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
    keepalive: true
  }).catch(() => {});
}

async function sendPresenceHeartbeat() {
  const user = state.session?.user;
  const group = state.session?.group;
  if (!user?.id) return;
  try {
    await fetch('/api/presence', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: user.id,
        name: user.name,
        email: user.email,
        groupId: group?.id || user.groupId || ''
      })
    });
  } catch {
    // ignore
  }
}

async function pollIncomingCalls() {
  const user = state.session?.user;
  if (!user?.id) {
    removeIncomingCallToast();
    return;
  }
  try {
    const res = await fetch(`/api/calls/poll?userId=${encodeURIComponent(user.id)}`, {
      cache: 'no-store'
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data.incoming) {
      showIncomingCallToast(data.incoming);
    } else if (activeIncomingId) {
      removeIncomingCallToast();
    }
  } catch {
    // ignore
  }
}

async function init() {
  await fetchGroups();
  render();
  sendPresenceHeartbeat();
  setInterval(sendPresenceHeartbeat, 4000);
  setInterval(pollIncomingCalls, 1500);
}

init();
