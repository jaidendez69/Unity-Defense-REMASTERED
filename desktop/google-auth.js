// Google sign-in for the desktop app.
//
// Firebase's Google sign-in refuses to run from a file:// page (which is what
// the desktop app is), and Google blocks sign-in inside embedded windows. So
// instead the app opens the player's NORMAL browser on a tiny page served
// from http://localhost (an address Firebase always allows), the player signs
// in there, and the result is handed back to the game over this local
// connection. Nothing is ever exposed outside this computer.
const http = require('http');
const crypto = require('crypto');

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDBh-WnZ5rr5MIGWSWnnt67K6D8acb4-ys',
  authDomain: 'ugdr-52614.firebaseapp.com',
  projectId: 'ugdr-52614',
  storageBucket: 'ugdr-52614.firebasestorage.app',
  messagingSenderId: '661859114941',
  appId: '1:661859114941:web:a88b02faad3f28adf47cd4'
};
const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
const TIMEOUT_MS = 3 * 60 * 1000;

function page(state) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>Unity Defense - Google sign-in</title>
<style>body{font-family:Arial,sans-serif;background:#1a1a1a;color:#fff;text-align:center;padding-top:90px}
button{font-size:20px;padding:14px 30px;border-radius:12px;border:3px solid #FFD700;background:#000;color:#FFD700;cursor:pointer}
#msg{margin-top:26px;font-size:18px}</style></head><body>
<h1>🎮 Unity Defense Remastered</h1><p>Sign in with Google to link your game account.</p>
<button id="go">Continue with Google</button><div id="msg"></div>
<script src="${SDK}firebase-app-compat.js"></script><script src="${SDK}firebase-auth-compat.js"></script>
<script>
firebase.initializeApp(${JSON.stringify(FIREBASE_CONFIG)});
const msg=document.getElementById('msg');
function send(body){return fetch('/result?s=${state}',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});}
document.getElementById('go').onclick=function(){
  msg.textContent='Opening Google...';
  firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(function(r){
    return send({idToken:r.credential.idToken,accessToken:r.credential.accessToken}).then(function(){
      msg.textContent='✅ Signed in! You can close this tab and go back to the game.';document.getElementById('go').style.display='none';});
  }).catch(function(e){
    if(e&&(e.code==='auth/popup-closed-by-user'||e.code==='auth/cancelled-popup-request')){msg.textContent='Sign-in was cancelled. Press the button to try again.';return;}
    msg.textContent='⚠️ '+(e&&e.message?e.message:'Sign-in failed');
    send({error:(e&&e.code?e.code+': ':'')+(e&&e.message?e.message:'Sign-in failed')});
  });
};
</script></body></html>`;
}

function isLoopback(addr) {
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
}

// Returns a promise for { idToken, accessToken }. openUrl opens a URL in the
// player's default browser (shell.openExternal in the real app).
function googleSignIn(openUrl) {
  return new Promise((resolve, reject) => {
    const state = crypto.randomBytes(16).toString('hex');
    let done = false;
    let timer = null;
    const server = http.createServer((req, res) => {
      if (!isLoopback(req.socket.remoteAddress)) { res.writeHead(403); res.end(); return; }
      const url = new URL(req.url, 'http://localhost');
      if (url.searchParams.get('s') !== state) { res.writeHead(404); res.end(); return; }
      if (req.method === 'GET' && url.pathname === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(page(state));
      } else if (req.method === 'POST' && url.pathname === '/result') {
        let body = '';
        req.on('data', (c) => { body += c; if (body.length > 20000) req.destroy(); });
        req.on('end', () => {
          res.writeHead(200); res.end('ok');
          let data = null;
          try { data = JSON.parse(body); } catch (e) {}
          if (data && (data.idToken || data.accessToken)) finish(null, { idToken: data.idToken, accessToken: data.accessToken });
          else finish(new Error((data && data.error) || 'Sign-in failed'));
        });
      } else { res.writeHead(404); res.end(); }
    });
    function finish(err, value) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      setTimeout(() => server.close(), 500);
      if (err) reject(err); else resolve(value);
    }
    server.on('error', (e) => finish(e));
    server.listen(0, () => { // all local addresses, but every request is checked to be from this computer
      const port = server.address().port;
      timer = setTimeout(() => finish(new Error('Sign-in timed out. Please try again.')), TIMEOUT_MS);
      Promise.resolve(openUrl('http://localhost:' + port + '/?s=' + state)).catch((e) => finish(e));
    });
  });
}

module.exports = { googleSignIn };
