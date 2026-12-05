'use client';

import {useState, useSyncExternalStore, type FormEvent} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion} from 'motion/react';
import {ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronRight, Eye, EyeOff, KeyRound, LoaderCircle, LockKeyhole, Mail, MapPin, ScanLine, ShieldCheck} from 'lucide-react';
import {BrandLogo} from '@/components/brand-logo';
import {ThemeToggle} from '@/components/theme-toggle';
import styles from './auth-page.module.css';

type AuthProps = {
  mode: 'login' | 'password' | 'activate';
  configured: boolean;
  linkExpired?: boolean;
  activation?: {token: string; type: 'invite' | 'recovery'};
};
const ease = [0.23, 1, 0.32, 1] as const;
const subscribeReady = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function AdminAuthForm({mode, configured, linkExpired = false, activation}: AuthProps) {
  const [reset, setReset] = useState(linkExpired);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'error' | 'success'>('error');
  const [finished, setFinished] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [activationExpired, setActivationExpired] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const hydrated = useSyncExternalStore(subscribeReady, clientReady, serverReady);
  // Keep SSR and the first client render identical; apply the browser preference after hydration.
  const reduce = hydrated && prefersReducedMotion;
  const unavailable = busy || !configured || !hydrated;
  const recovering = mode === 'login' && reset;
  const view = finished ? 'finished' : recovering ? 'reset' : mode;
  const title = finished ? 'Siap melanjutkan.' : mode === 'activate' ? 'Aksesmu, dimulai di sini.' : mode === 'password' ? 'Buat kunci aksesmu.' : recovering ? 'Kembali terhubung.' : 'Selamat datang\nkembali.';
  const description = finished ? 'Password berhasil disimpan. Sekarang kamu bisa membuka ruang pengelola.' : mode === 'activate' ? 'Lanjutkan untuk memverifikasi tautan dan membuat password akun pengelola.' : mode === 'password' ? 'Pilih password unik, minimal 12 karakter, untuk menjaga akses akunmu.' : recovering ? 'Masukkan email pengelola. Kami akan mengirim tautan untuk membuat password baru.' : 'Masuk ke ruang pengelola. Lihat aktivitas, pahami data, dan pantau Jombang dari satu tempat.';
  const entrance = {opacity: 0, transform: reduce ? 'none' : 'translateY(10px)'};
  const visible = {opacity: 1, transform: reduce ? 'none' : 'translateY(0px)'};

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setMessage(''); setBusy(true); setMessageType('error');
    if (mode === 'password' && form.get('password') !== form.get('confirm')) {
      setMessage('Kedua password belum sama. Periksa sekali lagi.'); setBusy(false); return;
    }
    try {
      const action = mode === 'activate' ? 'activate' : mode === 'password' ? 'password' : recovering ? 'reset' : 'login';
      const payload = mode === 'activate' ? {token_hash: activation?.token, type: activation?.type} : {email, password: form.get('password')};
      const response = await fetch(`/api/admin/auth/${action}`, {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload), signal: AbortSignal.timeout(15000),
      });
      const body = await response.json();
      if (!response.ok) {
        if (mode === 'activate' && response.status === 410) setActivationExpired(true);
        throw new Error(body.error || 'Permintaan belum berhasil. Silakan coba lagi.');
      }
      if (recovering) {setMessageType('success'); setMessage(body.message);}
      else if (mode === 'password') setFinished(true);
      // Relative navigation preserves the host that received the session cookie.
      else window.location.assign(mode === 'activate' ? '/admin/password' : '/admin');
    } catch (error) {
      setMessage(error instanceof Error && error.name !== 'TimeoutError' && error.name !== 'TypeError'
        ? error.message : 'Koneksi belum tersambung. Periksa jaringan lalu coba lagi.');
    } finally {setBusy(false);}
  }

  function toggleReset() {
    setReset(value => !value); setMessage(''); setShowPassword(false);
  }

  return <LazyMotion features={domAnimation}>
    <main className={styles.page}>
      <aside className={styles.story} aria-label="Tentang ruang pengelola">
        <Image src="/photos/ringin-owner-portrait.jpg" alt="Menara Ringin Contong di pusat Kota Jombang" fill sizes="(max-width: 850px) 100vw, 50vw" className={styles.photo} priority/>
        <div className={styles.photoShade}/><div className={styles.grid} aria-hidden="true"/>
        <div className={styles.storyTop}>
          <Link href="/" aria-label="Pantau Jombang, beranda" className={styles.brand}><BrandLogo onDark/></Link>
          <span className={styles.portalLabel}><span/> ADMIN PORTAL</span>
        </div>
        <div className={styles.landmark}><MapPin size={14} aria-hidden="true"/><span>Ringin Contong<small>Jombang, Jawa Timur</small></span></div>
        <m.div className={styles.storyContent} initial={entrance} animate={visible} transition={{duration: .25, ease}}>
          <span className={styles.storyEyebrow}><span/> DARI JOMBANG, UNTUK JOMBANG</span>
          <h2>Kota terpantau.<br/>Langkah <em>terarah.</em></h2>
          <p>Ruang kecil di balik pandangan yang lebih luas. Kelola informasi untuk Jombang yang lebih dekat.</p>
          <div className={styles.features}>
            <span><ScanLine size={16} aria-hidden="true"/> Pantau kamera</span>
            <span><ShieldCheck size={16} aria-hidden="true"/> Kelola akses</span>
          </div>
        </m.div>
        <div className={styles.storyFoot}><span>PANTAU JOMBANG</span><span>Ruang pengelola <ChevronRight size={13} aria-hidden="true"/></span></div>
      </aside>

      <section className={styles.workspace} aria-label="Akses pengelola">
        <header className={styles.nav}>
          <Link href="/" className={styles.back}><ArrowLeft size={16} aria-hidden="true"/> Kembali ke beranda</Link>
          <ThemeToggle/>
        </header>
        <div className={styles.formArea}>
          <m.div className={styles.formWrap} initial={entrance} animate={visible} transition={{duration: .25, delay: .05, ease}}>
            <div className={styles.accessLabel}><span className={styles.accessIcon}><ShieldCheck size={17} aria-hidden="true"/></span> RUANG PENGELOLA <span className={styles.accessRule}/></div>
            <AnimatePresence mode="wait" initial={false}>
              <m.div key={view} initial={entrance} animate={visible} exit={{opacity: 0, transform: reduce ? 'none' : 'translateY(-6px)'}} transition={{duration: .2, ease}}>
                <h1 className={styles.title}>{title}</h1>
                <p className={styles.description}>{description}</p>
              </m.div>
            </AnimatePresence>
            {!configured && <div className={styles.notice} role="status">Layanan admin belum tersedia. Hubungi pengelola untuk mengaktifkan akses.</div>}
            {linkExpired && <div className={styles.notice}><KeyRound size={18} aria-hidden="true"/><p><strong>Tautan belum bisa digunakan.</strong>Minta tautan baru di bawah dan buka di browser yang sama dengan formulir ini. Jika email tidak tiba, hubungi superadmin.</p></div>}
            <noscript><p className={styles.notice}>Aktifkan JavaScript untuk melanjutkan masuk atau membuat password.</p></noscript>
            {finished ? <m.div initial={entrance} animate={visible} transition={{duration: .2, ease}} className={styles.success}>
              <span><CheckCircle2 size={30} aria-hidden="true"/></span><p>Aksesmu sudah siap.</p>
              <Link className={styles.submit} href="/admin">Buka dashboard <ArrowRight size={18} aria-hidden="true"/></Link>
            </m.div> : <form onSubmit={submit} method="post" className={styles.form} aria-busy={busy} data-auth-ready={hydrated}>
              {mode === 'activate' ? <div className={styles.activationInfo}><KeyRound size={23} aria-hidden="true"/><div><strong>Satu langkah sebelum masuk.</strong><p>Tautan ini hanya dipakai setelah kamu menekan tombol di bawah. Setelah itu, buat password pilihanmu sendiri.</p></div></div> : <>
                {mode === 'login' && <div className={styles.field}>
                  <label htmlFor="admin-email">Email pengelola</label>
                  <div className={styles.inputWrap}><Mail size={18} aria-hidden="true"/><input id="admin-email" name="email" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} maxLength={254} placeholder="nama@email.com" value={email} onChange={event => setEmail(event.target.value)} required disabled={unavailable}/></div>
                </div>}
                {!recovering && <div className={styles.field}>
                  <div className={styles.labelRow}><label htmlFor="admin-password">{mode === 'password' ? 'Password baru' : 'Password'}</label>{mode === 'login' && <button type="button" onClick={toggleReset} disabled={busy}>Lupa password?</button>}</div>
                  <div className={styles.inputWrap}><LockKeyhole size={18} aria-hidden="true"/><input id="admin-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'password' ? 'new-password' : 'current-password'} minLength={mode === 'password' ? 12 : 1} maxLength={128} placeholder={mode === 'password' ? 'Minimal 12 karakter' : 'Masukkan passwordmu'} required disabled={unavailable} aria-describedby={mode === 'password' ? 'password-hint' : undefined}/><button type="button" className={styles.showPassword} onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'} aria-pressed={showPassword} disabled={busy}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div>
                </div>}
                {mode === 'password' && <div className={styles.field}>
                  <label htmlFor="admin-confirm">Ulangi password baru</label>
                  <div className={styles.inputWrap}><LockKeyhole size={18} aria-hidden="true"/><input id="admin-confirm" name="confirm" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={12} maxLength={128} placeholder="Ketik kembali passwordmu" required disabled={unavailable}/></div>
                  <p id="password-hint" className={styles.hint}><Check size={13} aria-hidden="true"/> Gunakan 12–128 karakter dan hindari password yang dipakai di situs lain.</p>
                </div>}
              </>}
              <AnimatePresence initial={false}>
                {message && <m.div key={message} initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} transition={{duration: .16}} className={`${styles.message} ${messageType === 'success' ? styles.messageSuccess : ''}`} role={messageType === 'error' ? 'alert' : 'status'}>{messageType === 'success' && <CheckCircle2 size={18} aria-hidden="true"/>}<p>{message}</p></m.div>}
              </AnimatePresence>
              {activationExpired ? <Link href="/admin/login?link=expired" className={styles.submit}>Pulihkan akses <ArrowRight size={18} aria-hidden="true"/></Link> : <m.button type="submit" className={styles.submit} disabled={unavailable} tabIndex={unavailable ? -1 : 0} whileTap={reduce ? undefined : {transform: 'scale(0.98)'}} transition={{duration: .16, ease}}>
                <span>{busy ? 'Memproses akses…' : mode === 'activate' ? 'Lanjutkan buat password' : mode === 'password' ? 'Simpan password baru' : recovering ? 'Kirim tautan pemulihan' : 'Masuk ke dashboard'}</span>
                {busy ? <LoaderCircle size={18} className={styles.spinner} aria-hidden="true"/> : <ArrowRight size={18} aria-hidden="true"/>}
              </m.button>}
              {recovering && <button type="button" className={styles.returnToLogin} onClick={toggleReset} disabled={busy}><ArrowLeft size={15} aria-hidden="true"/> Kembali ke halaman masuk</button>}
            </form>}
            <div className={styles.accessNote}><LockKeyhole size={14} aria-hidden="true"/><p>Akses terbatas untuk akun yang telah ditetapkan superadmin.</p></div>
          </m.div>
        </div>
        <footer className={styles.footer}><span>© {new Date().getFullYear()} Pantau Jombang</span><Link href="/privasi">Privasi & data <ArrowRight size={12} aria-hidden="true"/></Link></footer>
      </section>
    </main>
  </LazyMotion>;
}
