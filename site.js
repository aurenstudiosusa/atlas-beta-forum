const forum = document.querySelector('#forum');
const releases = document.querySelector('#releases');
const form = document.querySelector('#post-form');
const list = document.querySelector('#forum-list');
const thread = document.querySelector('#thread');
let posts = [];
let selected = null;
let snapshot = '';
let busy = false;

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function dateLabel(value) { return new Date(value).toLocaleString(); }
function stars(rating) {
  return rating ? element('div', '★'.repeat(rating) + '☆'.repeat(5 - rating), 'rating') : null;
}
async function request(path, options) {
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Could not complete the request.');
  return data;
}
async function publish(path, data) {
  return request(path, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)});
}
async function refresh(force = false) {
  if (busy) return;
  busy = true;
  try {
    const result = await request('/api/posts');
    const next = JSON.stringify(result);
    if (force || next !== snapshot) {
      posts = result;
      // Keep a reply in progress intact while new discussions arrive.
      if (force || (!thread.contains(document.activeElement) && !thread.querySelector('textarea')?.value)) {
        snapshot = next;
        render();
      }
    }
  } catch {
    if (!posts.length) list.replaceChildren(element('p', 'The forum is unavailable. Please try again shortly.', 'empty'));
  } finally { busy = false; }
}
function render() {
  list.replaceChildren();
  thread.replaceChildren();
  list.hidden = selected !== null;
  thread.hidden = selected === null;
  if (selected !== null) {
    const post = posts.find(item => item.id === selected);
    if (!post) { selected = null; render(); return; }
    const back = element('button', '← All discussions');
    back.type = 'button';
    back.addEventListener('click', () => { selected = null; render(); });
    thread.append(back, element('h3', post.title),
      element('div', post.author + ' · ' + post.category + ' · ' + dateLabel(post.created_at), 'post-meta'));
    if (post.rating) thread.append(stars(post.rating));
    thread.append(element('p', post.body), element('h3', 'Replies (' + post.replies.length + ')'));
    for (const reply of post.replies) {
      const row = element('div', undefined, 'reply');
      row.append(element('div', reply.author + ' · ' + dateLabel(reply.created_at), 'post-meta'), element('p', reply.body));
      thread.append(row);
    }
    const replyForm = element('form', undefined, 'reply-form');
    const author = element('input'); author.placeholder = 'Display name (optional)'; author.maxLength = 40;
    author.setAttribute('aria-label', 'Reply display name');
    const label = element('label', 'Your reply'); label.htmlFor = 'reply-body';
    const input = element('textarea');
    input.id = 'reply-body'; input.rows = 3; input.required = true; input.maxLength = 5000;
    const submit = element('button', 'Publish reply', 'primary'); submit.type = 'submit';
    const status = element('p', '', 'muted'); status.setAttribute('role', 'status');
    replyForm.append(author, label, input, submit, status);
    replyForm.addEventListener('submit', async event => {
      event.preventDefault();
      if (!input.value.trim()) return;
      submit.disabled = true;
      try {
        await publish('/api/posts/' + post.id + '/replies', {author:author.value, body:input.value});
        await refresh(true);
      } catch (error) { status.textContent = error.message; }
      finally { submit.disabled = false; }
    });
    thread.append(replyForm);
    return;
  }
  if (!posts.length) {
    list.append(element('p', 'No discussions yet. Start the first post.', 'empty'));
    return;
  }
  for (const post of posts) {
    const button = element('button', undefined, 'post');
    button.type = 'button';
    button.append(element('span', post.category, 'tag'), element('h3', post.title));
    if (post.rating) button.append(stars(post.rating));
    button.append(element('div', post.author + ' · ' + dateLabel(post.created_at) + ' · ' + post.replies.length + ' replies', 'post-meta'));
    button.addEventListener('click', () => { selected = post.id; form.hidden = true; render(); });
    list.append(button);
  }
}
document.querySelector('#new-post').addEventListener('click', () => {
  selected = null; render(); form.hidden = false; document.querySelector('#title').focus();
});
document.querySelector('#cancel-post').addEventListener('click', () => { form.hidden = true; form.reset(); });
const postStatus = element('p', '', 'muted');
postStatus.setAttribute('role', 'status');
form.append(postStatus);
form.addEventListener('submit', async event => {
  event.preventDefault();
  const value = id => document.querySelector('#' + id).value;
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    await publish('/api/posts', {author:value('author'), category:value('category'), rating:value('rating'), title:value('title'), body:value('body')});
    form.reset(); form.hidden = true; postStatus.textContent = '';
    await refresh(true);
  } catch (error) { postStatus.textContent = error.message; }
  finally { submit.disabled = false; }
});
function navigate() {
  const page = location.hash === '#releases' ? 'releases' : 'forum';
  forum.hidden = page !== 'forum'; releases.hidden = page !== 'releases';
  document.querySelectorAll('nav [data-page]').forEach(link => {
    if (link.dataset.page === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('hashchange', navigate);
window.addEventListener('focus', () => refresh());
setInterval(() => { if (!document.hidden) refresh(); }, 20000);
navigate(); render(); refresh();
