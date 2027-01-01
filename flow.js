// A fictional shop. One request at a time, in memory, with no external services.
(() => {
  const flow = document.getElementById('flow');
  const find = selector => flow.querySelector(selector);
  const grid = find('.flow-grid');
  const intro = find('.flow-head > p');
  const invitation = intro.textContent;
  const inboxTitle = find('.inbox-empty h4');
  const emptyTitle = inboxTitle.textContent;
  const form = find('form');
  const name = form.elements.customer;
  const need = form.elements.need;
  const receipt = find('.receipt');
  const steps = [...flow.querySelectorAll('.stops li')];
  const draft = find('#draft');
  const review = find('.inbox-review');
  const approve = find('.approve');
  const wait = find('.skip-ahead');
  const nudge = find('.nudge');
  const done = find('.inbox-done');
  const status = find('[role=status]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const routes = {
    repair: {
      owner: 'Maya', team: 'Workshop',
      record: 'Brake checks · Walk-ins welcome',
      reply: 'You can drop by for a brake check without an appointment. It takes about 15 minutes.'
    },
    order: {
      owner: 'Priya', team: 'Front desk',
      record: 'Order #1048 · Bike light ready',
      reply: 'Your bike light is ready for pickup. Just show us order #1048 at the front desk.'
    },
    billing: {
      owner: 'Lou', team: 'Accounts',
      record: 'Bill #312 · 1 tune-up done, 2 billed',
      reply: 'I see two tune-ups on your bill and one on the work order. I’ll check that before you pay.'
    }
  };
  const pending = steps.map(step => step.querySelector('span').textContent);
  const lastStep = find('.stops li:last-child span');
  const signals = { ready: 'Waiting', running: 'Routing', review: 'Needs review', late: 'Overdue', done: 'Replied' };
  let request, run = 0;

  function phase(value) {
    grid.dataset.phase = value;
    find('.signal').textContent = signals[value];
    form.hidden = value !== 'ready';
    receipt.hidden = !form.hidden;
    find('.inbox-empty').hidden = value !== 'ready' && value !== 'running';
    review.hidden = value !== 'review' && value !== 'late';
    nudge.hidden = value !== 'late';
    wait.hidden = value === 'late';
    done.hidden = value !== 'done';
  }

  function focusResult(target) {
    target.focus({ preventScroll: true });
    const bounds = target.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > innerHeight) {
      target.scrollIntoView({ block: 'nearest', behavior: motion.matches ? 'instant' : 'smooth' });
    }
  }

  function reset(event) {
    ++run; // Ignore any unfinished animation after a restart.
    request = null;
    draft.value = '';
    steps.forEach((step, i) => {
      step.classList.remove('lit');
      step.querySelector('span').textContent = pending[i];
    });
    intro.textContent = invitation;
    inboxTitle.textContent = emptyTitle;
    phase('ready');
    status.textContent = 'Ready for another request. Try a different question to see who gets it.';
    if (event.currentTarget.closest('.inbox-done')) need.selectedIndex = (need.selectedIndex + 1) % need.length;
    focusResult(need);
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (grid.dataset.phase !== 'ready') return;
    const customer = name.value.trim();
    if (!customer) return;
    const ticket = ++run;
    const first = customer.split(/\s+/)[0];
    const { owner, team, record, reply } = routes[need.value];
    request = { owner, first, reminded: false };
    const notes = [customer + ' added to the inbox', owner + ' · ' + team, record, 'Ready for ' + owner + ' to review'];
    find('[data-customer]').textContent = customer;
    const question = '“' + need.selectedOptions[0].text + '”';
    find('[data-question]').textContent = question;
    find('.assignment p').textContent = owner + ' · ' + team;
    find('.review-context').textContent = customer + ' · ' + question;
    find('.shop-record').textContent = record;
    inboxTitle.textContent = 'Processing your request…';
    draft.value = 'Hi ' + first + '! ' + reply + ' — ' + owner;
    approve.disabled = false;
    phase('running');
    status.textContent = 'Processing the request for ' + customer + '.';
    const pipe = find('.pipeline');
    pipe.focus({ preventScroll: true });
    for (const [i, step] of steps.entries()) {
      step.classList.add('lit');
      step.querySelector('span').textContent = notes[i];
      if (!motion.matches) await new Promise(resolve => setTimeout(resolve, 670));
      if (run !== ticket) return;
    }
    // Don't steal focus if someone has moved on while the steps ran.
    const following = document.activeElement === pipe && grid.getBoundingClientRect().bottom > 0 &&
      grid.getBoundingClientRect().top < innerHeight;
    intro.textContent = 'You’re ' + owner + ' now. Check the draft, or skip ahead two days to see what happens if nobody replies.';
    phase('review');
    status.textContent = customer + '’s request was logged and assigned to ' + owner + ' in ' + team +
      '. ' + record + '. Review the draft, or skip ahead two days to see the reminder.';
    if (following) focusResult(review);
  });

  wait.addEventListener('click', () => {
    if (grid.dataset.phase !== 'review') return;
    request.reminded = true;
    intro.textContent = 'It’s been two days. The shop can see which requests are overdue and who’s responsible for each one.';
    lastStep.textContent = 'Reminder sent to ' + request.owner;
    nudge.textContent = request.owner + ' got a reminder. ' + request.first + ' is still waiting for a reply.';
    phase('late');
    status.textContent = nudge.textContent;
    focusResult(review);
  });

  draft.addEventListener('input', () => { approve.disabled = !draft.value.trim(); });
  approve.addEventListener('click', () => {
    if (review.hidden || !draft.value.trim()) return;
    const { owner, first, reminded } = request;
    done.querySelector('h4').textContent = first + ' got a reply.';
    const quote = done.querySelector('blockquote');
    quote.textContent = draft.value.trim();
    lastStep.textContent = 'Approved by ' + owner;
    intro.textContent = 'Nobody had to retype the details, forward an email, or set a reminder. ' + owner + ' still chose what to send.';
    find('.resolution').textContent = reminded
      ? 'The overdue flag is gone. ' + owner + ' won’t get another reminder.'
      : owner + ' approved the reply. The two-day reminder was canceled.';
    phase('done');
    quote.tabIndex = quote.scrollHeight > quote.clientHeight ? 0 : -1;
    quote.scrollTop = 0;
    status.textContent = 'Simulated reply approved. No further reminder is due. No real message was sent.';
    focusResult(done.querySelector('h4'));
  });

  flow.querySelectorAll('.start-over').forEach(button => button.addEventListener('click', reset));
  flow.hidden = false;
  document.querySelectorAll('a[href="#flow"]').forEach(link => { link.hidden = false; });
})();
