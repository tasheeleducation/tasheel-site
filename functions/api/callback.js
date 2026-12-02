// Finishes GitHub login and hands the token back to the Decap CMS window.
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookie = request.headers.get('Cookie') || '';
  const saved = (cookie.match(/oauth_state=([^;]+)/) || [])[1];
  if (!code || !state || state !== saved) return new Response('Invalid login request', { status: 400 });
  const res = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'tasheel-cms' },
    body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code }),
  });
  const data = await res.json();
  const ok = !!data.access_token;
  const payload = ok ? { token: data.access_token, provider: 'github' } : { error: data.error || 'login_failed' };
  const msg = `authorization:github:${ok ? 'success' : 'error'}:${JSON.stringify(payload)}`;
  const html = `<!doctype html><html><body><script>
(function () {
  if (!window.opener) {
    // No popup parent (common on phones): save the login in the editor's storage and open the editor.
    var p = ${JSON.stringify(payload)};
    if (p.token) {
      var u = JSON.stringify({ token: p.token, backendName: 'github' });
      localStorage.setItem('netlify-cms-user', u);
      localStorage.setItem('decap-cms-user', u);
      location.replace('/admin/');
    } else {
      document.body.textContent = 'Login failed. Go back to /admin and try again.';
    }
    return;
  }
  function receive(e) {
    window.opener.postMessage(${JSON.stringify(msg)}, e.origin);
    window.removeEventListener('message', receive, false);
  }
  window.addEventListener('message', receive, false);
  window.opener.postMessage('authorizing:github', '*');
})();
</script></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Set-Cookie': 'oauth_state=; Path=/; Max-Age=0' } });
}
