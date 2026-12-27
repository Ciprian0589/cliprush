# ClipRush · versiune de test

Rulează `node build.cjs` pentru a genera directorul public/ din sursele de la rădăcină. Aplicația statică din public/ se conectează direct la Supabase prin cheia publicabilă. Nu încărca niciodată cheia secretă, parola Postgres sau tokenuri în acest proiect. În Vercel folosește tipul Other și public/ ca director de ieșire. Pentru previzualizare locală rulează python -m http.server 3000 --directory public. Testele locale folosesc node test.cjs și node check.cjs.

## Supabase

Proiectul ClipRush wtwuddmneuqmveuzrbmi are deja ambele migrări aplicate. Fișierele SQL sunt destinate doar unei baze noi, în ordinea 001, 002. Rolurile Creator și Brand se aleg la prima conectare în cont.html. Un administrator se atribuie exclusiv în baza de date de către proprietar după verificarea identității și a UUID-ului din Auth. Administratorul din studio.html este doar o simulare locală.

## Înainte de lansare

Setează Site URL la adresa HTTPS stabilă din Vercel și adaugă URL-ul exact al paginii /cont.html la lista de redirecționări. Configurează SMTP separat pentru înscrieri externe. Verifică înscrierea și confirmarea adresei cu conturi de test distincte. Sesiunea din fila curentă necesită o nouă autentificare după expirare. Nu prelua roluri administrative din datele introduse de utilizatori.

Fluxul conectat include crearea unui profil, propunerea unei campanii, moderarea ei și trimiterea și verificarea manuală a clipurilor. Conturile sociale, indicatorii automați, contractele, clasamentele, portofelul și plățile rămân demonstrative. Bugetele sunt declarative și nu probează încasarea de fonduri.
