# LOTA ATELJE STUDIO — plan razvoja

Plan je specifikacija. Ispod njega je i šta već radi na ovom računaru.

## Stanje za domaći

Aplikacija se otvara na `http://127.0.0.1:8080`. Podaci se čuvaju u `data/lota.json` na ovom računaru, jer nema Supabase naloga. Ista šema za kasnije je u `db/schema.sql`.

Prijave za probu, lozinka `demo1234`:

- Atelje: `mirka@atelje-mirka.rs`
- Admin: `admin@lota.test`

Tekst košta 2 tokena, slika 8. Bez AI ključa tekst je prototip, a slika čuva uploadovanu fotografiju. Paketi 19,90 USD i 198,00 USD dodaju tokene jednom, bez kartice. Stripe i Vercel ostaju za kad postoje nalozi.

## 1. Proizvod

SaaS za krojačke ateljee unikatne ženske i muške garderobe. Korisnik pravi objave za društvene mreže: tekst (copy) i sliku na kojoj model nosi komad sa studijske fotografije.

Dve funkcije:

1. **Tekst objave.** Opis komada, platforma (Instagram, Facebook, TikTok) i vrsta teksta (objava, kratak caption, heštegovi, opis proizvoda). Fotografija je opciona. Model: GPT-5.2, poziv samo sa servera, preko Lovable AI gateway-a.
2. **Slika objave.** Korisnik doda studijsku fotografiju proizvoda i izabere ko nosi komad (žena ili muškarac), pa klikne Generiši. U prvoj izvedbi ovo je prototip kroz istu API petlju (čuvanje slike, tokeni, istorija). Pravi poziv ide na Gemini 3 Pro Image Preview kad ključ radi.

Postojeći Lovable ekrani ostaju. Mock podaci iz `src/lib/mock.ts` i `src/lib/store.tsx` zamenjuju se bazom, fazu po fazu. Izgled (boje, razmaci, animacije) se ne dira do faze 9.

## 2. Stack

Projekat je već Lovable aplikacija: TanStack Start, React, TypeScript, Tailwind, Vite. Tu ostajemo.

| Sloj | Izbor |
| --- | --- |
| Aplikacija | TanStack Start (postojeći repo) |
| Baza, auth, storage | Supabase |
| Plaćanje | Stripe |
| Hosting | Vercel |
| Tekst | GPT-5.2 preko Lovable gateway-a |
| Slika | Gemini 3 Pro Image Preview, posle prototipa |

Server rute u ovom repou rade posao koji bi u Next.js radile API rute. `LOVABLE_API_KEY`, Stripe tajna i Supabase service role ostaju samo na serveru.

Šema baze se u fazi 3 primenjuje preko Lovable-a. Ručno se ne dodaju fajlovi u `supabase/migrations/` ni `drizzle/`.

## 3. Stranice

Javne, bez naloga:

| Putanja | Ekran |
| --- | --- |
| `/` | Javna početna |
| `/pricing` | Mesečni 19,90 USD i godišnji 198,00 USD |
| `/login` | Email i lozinka |
| `/register` | Ime, email, lozinka |
| `/onboarding` | Tri koraka o ateljeu, odmah posle registracije |

Za ulogovanog korisnika. Ko nije ulogovan ide na `/login`.

| Putanja | Ekran |
| --- | --- |
| `/app` | Kartice za tekst i sliku, stanje tokena, poslednji radovi |
| `/app/create/tekst` | Generisanje copy-ja |
| `/app/create/slika` | Upload studijske slike i izbor modela |
| `/app/history` | Sve što je korisnik napravio |
| `/app/stats` | Broj tekstova, slika i potrošenih tokena |
| `/app/settings` | Podaci ateljea i pretplata (Stripe portal) |

Samo admin:

| Putanja | Ekran |
| --- | --- |
| `/admin` | Korisnici, pretplate, prihod, tokeni, impersonacija |

Postojeće rute `/app/create/post`, `opis`, `caption` i `hashtag` postaju režimi unutar `/app/create/tekst`, da stari linkovi ne pucaju.

Svaka stranica ima četiri stanja: učitavanje, uspeh, greška, prazno. To se vezuje za prave podatke u fazi 9. Do tada ekrani smeju da ostanu vizuelno onakvi kakvi jesu, ali pozivaju prave rute.

## 4. Tokeni i cene

Token je interna jedinica. Stripe naplaćuje pretplatu, a uspešno plaćen račun dodaje tokene.

| Stavka                 | Vrednost                                   |
| ---------------------- | ------------------------------------------ |
| Tekst                  | 2 tokena                                   |
| Slika                  | 8 tokena                                   |
| Bonus pri registraciji | 40 tokena, jednom                          |
| Mesečni plan           | 19,90 USD, 300 tokena po plaćenom računu   |
| Godišnji plan          | 198,00 USD, 5.000 tokena po plaćenom računu |

Mesečni paket je 19,90 USD i 300 tokena. Godišnji je 198,00 USD i 5.000 tokena.

Pravila:

- Provera stanja pre poziva modela.
- Rezervacija iznosa u istoj transakciji, da dupli klik ne ode u minus.
- Ako model padne posle 3 pokušaja, rezervacija se vraća i korisnik se ne naplaćuje.
- Isti `idempotency_key` vraća sačuvan rezultat i ne skida tokene drugi put.
- Isti Stripe event drugi put ne dodaje tokene drugi put.

## 5. Baza

Sve tabele su u `public`. Ključ korisnika je `auth.users.id`.

### profiles

Jedan red po nalogu. Nastaje triggerom posle registracije.

| Kolona | Tip | Napomena |
| --- | --- | --- |
| id | uuid PK | `references auth.users(id)` |
| email | text | |
| full_name | text | |
| role | text | `user` ili `admin`, podrazumevano `user` |
| onboarding_completed | boolean | podrazumevano false |
| token_balance | integer | `>= 0`, menja ga samo funkcija baze |
| studio_name | text | |
| city | text | |
| garment_types | text[] | onboarding, šta šije |
| style | text | ženska, muška, unikat |
| audiences | text[] | |
| platforms | text[] | |
| logo_path | text | putanja u storage-u |
| stripe_customer_id | text unique | |
| suspended | boolean | admin može da pauzira nalog |
| created_at, updated_at | timestamptz | |

### subscriptions

| Kolona | Tip |
| --- | --- |
| id | uuid PK |
| user_id | uuid → profiles |
| stripe_subscription_id | text unique |
| stripe_price_id | text |
| plan | text, `monthly` ili `yearly` |
| status | text: incomplete, trialing, active, past_due, canceled, unpaid |
| current_period_start, current_period_end | timestamptz |
| cancel_at_period_end | boolean |
| created_at, updated_at | timestamptz |

### stripe_events

Idempotentnost webhook-a. Primarni ključ je Stripe `event.id`. Drugi upis istog id-a ne prolazi.

| Kolona | Tip |
| --- | --- |
| id | text PK |
| type | text |
| payload | jsonb |
| processed_at | timestamptz |

### payments

Jedan red po plaćenom Stripe invoice-u.

| Kolona | Tip |
| --- | --- |
| id | uuid PK |
| user_id | uuid → profiles |
| stripe_invoice_id | text unique |
| stripe_event_id | text |
| amount_cents | integer |
| currency | text |
| plan | text |
| tokens_granted | integer |
| created_at | timestamptz |

### generations

Svaki pokušaj teksta ili slike, uključujući neuspeh (zbog limita i istorije grešaka).

| Kolona | Tip |
| --- | --- |
| id | uuid PK |
| user_id | uuid → profiles |
| kind | text, `text` ili `image` |
| text_mode | text, nullable: post, caption, hashtag, product |
| platform | text, nullable |
| wearer | text, nullable: woman, man |
| prompt | text |
| input_image_path | text, nullable |
| output_text | text, nullable |
| output_image_path | text, nullable |
| model | text |
| status | text: reserved, succeeded, failed |
| tokens_charged | integer |
| error_code | text, nullable |
| idempotency_key | text |
| created_at | timestamptz |

Jedinstveno: `(user_id, idempotency_key)`.

### token_ledger

Svaka promena salda. `profiles.token_balance` je zbir, ali saldo se ne računa iznova na svakom čitanju: funkcija zaključa red profila, upiše knjiženje i novi saldo.

| Kolona | Tip |
| --- | --- |
| id | uuid PK |
| user_id | uuid → profiles |
| delta | integer |
| balance_after | integer |
| reason | text: signup_bonus, reserve, release, generation, stripe_invoice, admin_adjust |
| generation_id | uuid, nullable |
| stripe_invoice_id | text, nullable |
| admin_id | uuid, nullable |
| idempotency_key | text unique |
| note | text, nullable |
| created_at | timestamptz |

### admin_audit_log

| Kolona | Tip |
| --- | --- |
| id | uuid PK |
| admin_id | uuid → profiles |
| action | text |
| target_user_id | uuid, nullable |
| metadata | jsonb |
| created_at | timestamptz |

Akcije: `impersonate_start`, `impersonate_stop`, `token_adjust`, `suspend`, `unsuspend`, `role_change`.

### Funkcije baze

- `is_admin()` — tačno ako je `profiles.role = 'admin'` za `auth.uid()`.
- `grant_signup_bonus()` — trigger posle inserta profila, jednom 40 tokena.
- `reserve_tokens(user, amount, idempotency_key)` — `select … for update`, odbija ako nema dovoljno, upisuje rezervaciju.
- `commit_generation(...)` — snima rezultat i pretvara rezervaciju u naplatu.
- `release_tokens(...)` — vraća rezervaciju kad model padne.
- `grant_tokens(...)` — samo service role (Stripe i admin). Isti `idempotency_key` ne dodaje drugi put.

Klijent nema pravo da menja `role`, `token_balance`, `stripe_customer_id` ni `suspended`. Te kolone diraju samo funkcije iznad.

## 6. Storage

Tri privatna bucket-a. Javnih URL-ova nema. Aplikacija daje potpisani URL koji kratko traje.

| Bucket | Putanja | Šta stoji |
| --- | --- | --- |
| garments | `{user_id}/{generation_id}/input` | studijska fotografija |
| outputs | `{user_id}/{generation_id}/output` | generisana slika |
| logos | `{user_id}/logo` | logo ateljea |

Dozvoljeno: JPEG, PNG, WebP. Maksimum 8 MB. Drugačiji tip ili veći fajl se odbija pre upisa.

## 7. Bezbednost

RLS je uključen na svakoj tabeli.

- `profiles`: korisnik čita i ažurira svoj red, ali ne osetljive kolone (to radi funkcija). Admin čita sve.
- `generations`, `token_ledger`, `subscriptions`, `payments`: korisnik čita samo svoje redove. Upis ide kroz server i funkcije, ne iz browsera direktno u tabelu.
- `stripe_events`, `admin_audit_log`: nema pristupa iz browsera. Service role na serveru.
- Storage: objekat vidi vlasnik foldera (`user_id` je prvi segment putanje) i admin.

Ostalo:

- Lozinke drži Supabase Auth. U bazi aplikacije nema hash-a lozinke.
- Admin se prepoznaje po `profiles.role`, ne po emailu u kodu. Prvi admin se postavlja ručno u bazi preko emaila iz `ADMIN_EMAILS` pri prvom pokretanju.
- Impersonacija je httpOnly kolačić koji postavlja server posle provere da je pozivalac admin. Svaki početak i kraj ide u `admin_audit_log`. Admin vidi traku „vraćaš se na svoj nalog“.
- Stripe webhook proverava potpis. Telo zahteva ostaje sirovo.
- Rate limit: najviše 5 tekstova i 2 slike u 60 sekundi po korisniku, brojano iz `generations`. Preko limita: 429 i poruka da sačeka minut.
- Suspendovan nalog ne može da generiše. I dalje može da se izloguje i otvori portal pretplate.

## 8. API

Rute žive na serveru (`src/server` / server rute). Svaka generacija ide ovim redom:

1. Ulogovan? Ako nije, 401.
2. Nalog suspendovan? Ako jeste, 403.
3. Validacija ulaza (zod). Loš unos, 400, bez poziva modela.
4. Rate limit. Ako je prekoračen, 429.
5. Isti `idempotency_key` već uspeo? Vrati sačuvano, ne skidaj tokene.
6. Ima tokene? Ako nema, 402 i link ka planovima. Ako ima, rezerviši.
7. Pozovi model. Najviše 3 puta, pauza 0,5 s, 1,5 s, 4 s. Tekst čeka do 45 s, slika do 90 s.
8. Uspeh: sačuvaj rezultat, pretvori rezervaciju u naplatu, vrati rezultat.
9. Pad posle 3 puta: vrati rezervaciju, sačuvaj `failed`, vrati razumljivu poruku. Za tekst, ako je gateway nedostupan, poruka je da copy trenutno ne može da se napiše i da proba ponovo. Rezultat se ne izmišlja kao da je od modela.

### Korisničke rute

| Metod | Putanja | Šta radi |
| --- | --- | --- |
| POST | `/api/generate/text` | copy, slika opciona |
| POST | `/api/generate/image` | prototip slike, kasnije Gemini |
| GET | `/api/history` | stranice po 20 |
| GET | `/api/stats` | brojevi za grafikon |
| POST | `/api/onboarding` | čuva tri koraka i diže `onboarding_completed` |
| PATCH | `/api/profile` | ime, atelje, grad, stil, logo |
| POST | `/api/billing/checkout` | Stripe Checkout za `monthly` ili `yearly` |
| POST | `/api/billing/portal` | Stripe Customer Portal |
| POST | `/api/stripe/webhook` | potpis, idempotentnost, grant tokena |

### Admin rute

Svaka prvo proverava `is_admin()`, pa piše audit.

| Metod | Putanja | Šta radi |
| --- | --- | --- |
| GET | `/api/admin/stats` | korisnici, aktivne pretplate, prihod, potrošeni tokeni |
| GET | `/api/admin/users?q=` | pretraga po imenu i emailu |
| POST | `/api/admin/users/:id/tokens` | delta i beleška |
| POST | `/api/admin/users/:id/suspend` | pauza ili povratak |
| POST | `/api/admin/impersonate` | ulazak u nalog |
| POST | `/api/admin/impersonate/stop` | izlazak |

## 9. Auth

- Registracija: ime, email, lozinka (najmanje 8 karaktera). Supabase šalje nalog. Trigger pravi `profiles` i bonus tokene.
- Posle registracije, ako `onboarding_completed` nije true, ide na `/onboarding`, pa na `/app`.
- Login emailom i lozinkom. Logout briše sesiju.
- `/app` i `/admin` u `beforeLoad` traže sesiju.
- `/admin` dodatno traži role `admin`. Običan korisnik dobija 404, da se ne otkriva da panel postoji.
- Lozinka se menja kroz Supabase. Email se ne menja iz forme dok to posebno ne uvedemo.

## 10. Stripe

Dva Price ID-ja, test u DEV, live u PROD.

- Checkout pravi ili nalazi `stripe_customer_id`, pa otvara sesiju za izabrani plan.
- Webhook sluša `checkout.session.completed`, `invoice.paid`, `customer.subscription.updated`, `customer.subscription.deleted`.
- `invoice.paid` upisuje `stripe_events`, zatim `payments`, zatim `grant_tokens`. Ako event već postoji, odgovor je 200 i tokeni se ne dodaju.
- Portal sa podešavanja vodi na Stripe stranicu gde korisnik menja karticu ili otkazuje pretplatu.
- Otkaz na kraju perioda ne briše preostale tokene. Novi račun ih ne dodaje dok pretplata nije aktivna.

## 11. Edge slučajevi

Pokrivaju se u fazi 6, pre lepog dizajna.

- Prazan opis teksta: ne zove model.
- Tekst duži od 2.000 karaktera: odbija se.
- Generisanje bez fotografije: dozvoljeno samo za tekst.
- Slika bez fajla, pogrešan format, preko 8 MB, ili 0 bajtova: poruka, bez naplate.
- Dupli klik: dugme se zaključava, a isti ključ ne naplaćuje dva puta.
- Nema tokena: 402, otvara se izbor plana, rezervacije nema.
- Model kasni ili vraća prazan odgovor: retry, pa povrat tokena i poruka.
- Mreža pukne usred odgovora: korisnik vidi grešku, a istorija pokazuje neuspeh, ne prazan ekran.
- Webhook stigne pre nego što profil ima customer id: event ostaje zabeležen, grant se vezuje kad se customer spoji sa korisnikom.
- Webhook sa lošim potpisom: 400, bez upisa.
- Dva taba generišu odjednom, a tokena ima samo za jedan: drugi dobija 402, prvi se završi.
- Istekla sesija na sred forme: poruka da se ponovo prijavi, unos ostaje u formi dok traje tab.
- Admin impersonira admina: dozvoljeno je gledanje, a promena role i brisanje nisu u ovom planu.
- Korisnik otvori tuđi id generacije: 404.
- Prazna istorija i prazna statistika: rečenica šta da uradi, ne beli ekran.
- Onboarding osvežen na pola: sačuvani koraci ostaju, može da nastavi.
- Logo zamenjen novim: stari fajl se briše posle uspešnog upisa novog.

## 12. Okruženje

DEV i PROD su odvojeni Supabase projekti i odvojeni Stripe ključevi. Imena su ista, vrednosti nisu.

```
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
LOVABLE_API_KEY
AI_TEXT_MODEL=gpt-5.2
AI_IMAGE_MODEL=gemini-3-pro-image-preview
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
STRIPE_PRICE_MONTHLY
STRIPE_PRICE_YEARLY
APP_URL
ADMIN_EMAILS
```

Browser vidi samo imena koja počinju sa `VITE_`. To su URL projekta i anon ključ. Service role, Stripe tajna i Lovable ključ ostaju na serveru, bez `VITE_` prefiksa. U repou stoji `.env.example` bez vrednosti. Prave vrednosti su u Lovable Secrets i u Vercel env za Production i Preview.

## 13. Faze

Svaka faza čeka tvoju potvrdu.

| Faza | Šta nastaje | Šta ti probaš |
| --- | --- | --- |
| 1 | Ovaj plan | Potvrđen 8.12.2026. Tekst 2 tokena, slika 8 |
| 2 | Klijent Supabase-a, `.env.example`, server helperi, folderi za rute. Još uvek mock UI | `npm run dev` se i dalje podigne |
| 3 | Tabele, RLS, storage, funkcije tokena, preko Lovable-a | U Supabase vidiš tabele i prazne bucket-e |
| 4 | Registracija, login, logout, čuvar stranica, uloge | Novi nalog uđe u onboarding, izlogovan vidi login |
| 5 | Rute za tekst i sliku, prototip slike, pravi tekst kad ključ postoji | Generisanje skine tokene i upiše istoriju |
| 6 | Validacija, limit, retry, poruke za sve slučajeve iz odeljka 11 | Loš fajl i dupli klik ne prave drugi trošak |
| 7 | Checkout, webhook, portal | Test kartica doda tokene tačno jednom |
| 8 | Admin: lista, pretraga, tokeni, impersonacija, audit | Običan nalog ne otvara `/admin` |
| 9 | Dizajn na postojećem Lovable izgledu, četiri stanja, telefon i desktop | Prođeš tok od registracije do istorije |
| 10 | Provera tokova i testovi koji pokrivaju naplatu tokena i webhook | `npm test` prolazi |
| 11 | Vercel, odvojeni DEV i PROD ključevi | Produkcijski URL otvara login |

## 14. Potvrđene odluke

Potvrđeno 8.12.2026.

1. Ostajemo na Lovable / TanStack Start projektu, sa Supabase, Stripe i Vercelom.
2. Dve funkcije: tekst (GPT-5.2) i slika (prototip, zatim Gemini 3 Pro Image Preview).
3. Cene: 19,90 USD mesečno (300 tokena) i 198,00 USD godišnje (5.000 tokena).
4. Tekst košta 2 tokena, slika 8. Registracija i dalje daje 40.
5. Šema iz ovog fajla ide u Lovable u fazi 3, ne kao ručna migracija u repou.
