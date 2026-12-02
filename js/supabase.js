
const SUPABASE_URL = 'https://tkwqsxkssaqjwregiszt.supabase.co';
const SUPABASE_KEY = 'sb_publishable_RhxmRngSo6NDpHOStoCKgQ_wMI-M3Kh';

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

(async () => {
  const { data, error } = await supabaseClient
    .from('categories')
    .select('id, name');

  if (error) {
    console.error('Koneksi gagal:', error.message);
  } else {
    console.log('Koneksi Supabase berhasil!');
    console.log('Data kategori:', data);
  }
})();
