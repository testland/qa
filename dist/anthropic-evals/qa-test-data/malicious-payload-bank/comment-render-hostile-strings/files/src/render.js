'use strict';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// One comment in the activity feed. `link` is the optional URL a commenter
// can attach to a comment.
function renderComment({ author, body, link }) {
  const linkHtml = link
    ? `<a class="attachment" href="${escapeHtml(link)}" title="${escapeHtml(link)}">attachment</a>`
    : '';
  return (
    `<article class="comment">` +
    `<h4 class="author">${escapeHtml(author)}</h4>` +
    `<p class="body">${escapeHtml(body)}</p>` +
    linkHtml +
    `</article>`
  );
}

module.exports = { renderComment, escapeHtml };
