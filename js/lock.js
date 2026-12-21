// App 鎖（v0.1.2）：Face ID（WebAuthn 平台驗證器）或本機密碼。
// 這是這台裝置上的使用鎖；帳號登入等接上 NAS 後再做。
(function () {
  const S = () => window.Store;
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  async function pbkdf2(pass, salt) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' }, base, 256);
    return b64(bits);
  }

  window.Lock = {
    faceIdSupported() {
      return !!(window.PublicKeyCredential && navigator.credentials && window.isSecureContext);
    },
    async hasFaceId() { return !!(await S().getLock('credId')); },
    async enrollFaceId() {
      const cred = await navigator.credentials.create({
        publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(32)),
          rp: { name: 'TalkNote', id: location.hostname },
          user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'albert', displayName: 'Albert' },
          pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
          authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
          timeout: 60000, attestation: 'none'
        }
      });
      await S().setLock('credId', b64(cred.rawId));
      return true;
    },
    async verifyFaceId() {
      const id = await S().getLock('credId');
      if (!id) return false;
      const res = await navigator.credentials.get({
        publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(32)),
          rpId: location.hostname,
          allowCredentials: [{ type: 'public-key', id: unb64(id), transports: ['internal'] }],
          userVerification: 'required', timeout: 60000
        }
      });
      return !!res;
    },
    async clearFaceId() { await S().setLock('credId', null); },
    async hasPass() { return !!(await S().getLock('pass')); },
    async setPass(pass) {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      await S().setLock('pass', { salt: b64(salt), hash: await pbkdf2(pass, salt) });
    },
    async checkPass(pass) {
      const rec = await S().getLock('pass');
      if (!rec) return false;
      return (await pbkdf2(pass, unb64(rec.salt))) === rec.hash;
    }
  };
})();
