
/* js/auth.js - Login Supabase dan pengaturan akses halaman */

const Auth = {
  current() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY));
    } catch (e) {
      return null;
    }
  },

  async login(email, password) {
    // Login menggunakan Supabase Auth
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: email.trim(),
      password: password
    });

    if (error) {
      return { ok: false, msg: 'Email atau password salah.' };
    }

    // Ambil role pengguna dari tabel profiles
    const { data: profile, error: profileError } = await supabaseClient
      .from('profiles')
      .select('id, name, email, phone, role')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileError || !profile) {
      await supabaseClient.auth.signOut();
      return { ok: false, msg: 'Profil pengguna tidak ditemukan.' };
    }

    // Simpan sesi untuk kompatibilitas dengan halaman lama
    const user = {
      id: data.user.id,
      username: profile.email || data.user.email,
      name: profile.name || data.user.email,
      email: profile.email || data.user.email,
      phone: profile.phone || '',
      role: profile.role
    };

    localStorage.setItem(SESSION_KEY, JSON.stringify(user));

    return { ok: true, role: profile.role };
  },

  register(f) {
    const db = Store.load();

    if (f.name.trim().length < 3)
      return {ok:false, msg:'Nama minimal 3 karakter.'};

    if (!/^[a-z0-9_]{4,20}$/i.test(f.username))
      return {ok:false, msg:'Username 4-20 karakter: huruf, angka, atau _.'};

    if (!/^\S+@\S+\.\S+$/.test(f.email))
      return {ok:false, msg:'Format email tidak valid.'};

    if (!/^[0-9+]{9,15}$/.test(f.phone))
      return {ok:false, msg:'Nomor WhatsApp tidak valid.'};

    if (f.password.length < 6)
      return {ok:false, msg:'Password minimal 6 karakter.'};

    if (f.password !== f.password2)
      return {ok:false, msg:'Konfirmasi password tidak cocok.'};

    if (db.users.some(u => u.username.toLowerCase() === f.username.toLowerCase()))
      return {ok:false, msg:'Username sudah dipakai.'};

    db.users.push({
      id: Store.nextId(db.users),
      username: f.username.trim(),
      password: f.password,
      name: f.name.trim(),
      email: f.email.trim(),
      phone: f.phone,
      role: 'user'
    });

    Store.save(db);
    return {ok:true};
  },

  async logout() {
    await supabaseClient.auth.signOut();
    localStorage.removeItem(SESSION_KEY);
  },

  guard(role) {
    const root = document.body.dataset.root || '';
    const u = Auth.current();

    if (!u) {
      location.replace(root + 'login.html');
      return null;
    }

    if (u.role !== role) {
      location.replace(
        root + (u.role === 'admin'
          ? 'admin/dashboard.html'
          : 'user/dashboard.html')
      );
      return null;
    }

    return u;
  }
};
