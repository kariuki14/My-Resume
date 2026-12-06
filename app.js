(() => {
  const params = new URLSearchParams(location.search);
  if (params.get('theme') === 'night') document.body.classList.add('theme-night');

  const transcript = document.getElementById('chatTranscript');
  const form = document.getElementById('chatForm');
  const input = document.getElementById('chatInput');
  if (!transcript || !form || !input) return;

  function addBubble(text, who, section) {
    const bubble = document.createElement('div');
    bubble.className = `bubble ${who === 'user' ? 'user-bubble' : 'assistant-bubble'}`;
    const p = document.createElement('p'); p.textContent = text; bubble.append(p);
    if (section && who !== 'user') {
      const a = document.createElement('a'); a.className = 'answer-link'; a.href = section.href; a.textContent = section.label + ' ↗'; bubble.append(a);
    }
    transcript.append(bubble); transcript.scrollTop = transcript.scrollHeight;
  }

  async function ask(question) {
    const clean = question.trim(); if (!clean) return;
    addBubble(clean, 'user');
    input.value = '';
    const send = form.querySelector('button'); send.disabled = true;
    try {
      const response = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: clean }), cache: 'no-store' });
      const result = await response.json();
      if (response.status === 429) addBubble('That is a lot of questions in a short time. Please try again in a minute.', 'assistant');
      else if (!response.ok) addBubble('I can’t answer right now. Please use the project and background sections below.', 'assistant', { href: '#work', label: 'Browse verified work' });
      else addBubble(result.answer, 'assistant', result.section);
    } catch {
      addBubble('I can’t connect right now. You can review the verified information in the sections below.', 'assistant', { href: '#work', label: 'Browse verified work' });
    } finally { send.disabled = false; input.focus(); }
  }
  form.addEventListener('submit', event => { event.preventDefault(); ask(input.value); });
  document.querySelectorAll('[data-question]').forEach(button => button.addEventListener('click', () => ask(button.dataset.question)));
})();
