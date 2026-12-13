# Ridwan Academy Platform — going live (about 20 minutes)

The platform runs in **demo mode** until you connect it to Firebase (free, by Google).

## 1. Create the Firebase project
1. Go to https://console.firebase.google.com and sign in with the **academy Google account**.
2. **Add project** → name it `ridwan-academy` → you can turn Google Analytics off → **Create**.
3. Stay on the free **Spark** plan. No card is needed.

## 2. Turn on logins
1. Left menu → **Build → Authentication → Get started**.
2. **Sign-in method → Email/Password → Enable → Save**.
3. **Settings → Authorized domains → Add domain** → add your domain (e.g. `ridwanacademy.com`).

## 3. Create the database
1. Left menu → **Build → Firestore Database → Create database**.
2. Pick a location close to your users (e.g. `europe-west`), choose **Production mode**.
3. Open the **Rules** tab, delete what is there, paste the whole content of `firestore.rules`, then **Publish**.

## 4. Connect the platform
1. Project settings (⚙️) → **Your apps → Web (</>)** → nickname `ridwan-web` → **Register app**.
2. Copy the `firebaseConfig` values it shows.
3. Open `app/config.js` and replace `null` with them:
   ```js
   window.RIDWAN_FIREBASE = { apiKey:"…", authDomain:"…", projectId:"…", appId:"…" };
   ```
   (These values are safe to publish; the security rules protect the data.)

## 5. Make yourself the Proprietor (one time)
1. Firestore → **Start collection** `invites` → Document ID = **your email in lowercase** → fields: `email` (your email), `name` (your name), `role` = `admin`.
2. Open `your-domain.com/app`, tap **Create my account**, use that same email and a strong password.
3. You are now the Proprietor (full control). From the **Accounts** page you invite the Principal, every teacher and parent; they create their accounts the same way.

## The Principal
- Invite him with the role **Principal** and tick the sections he may open (by default everything except **Fees**).
- Change his access any time: **Accounts → Edit access**.
- He can invite teachers and parents only, never another Principal or Proprietor. The security rules enforce this on the server, not just on screen.

## Everyday use
- **Proprietor:** everything. **Principal:** only the ticked sections.
- **Proprietor / Principal:** add students (with parent emails), create classes (teacher, days, time, Meet/Zoom link, students), invite accounts, record fees, issue certificates, post announcements.
- **Teacher:** sees only their classes; takes attendance, writes progress notes, sets homework.
- **Parent:** sees only their own children: schedule with Join buttons, attendance, notes, homework, certificates, fees.
- **Students** log in with their own account (the *Student login email* in their record): classes and Join buttons, tracker, homework, notes, attendance, certificates. They never see fees.
- **Parents** log in with their own account and see everything about each of their children, including fees.
- When you add a student with a student email and parent emails, the platform **creates the invitations automatically**. Just send them the platform link.
- Young children without an email can simply use their parent's account.

## Costs
The free Spark plan includes email logins and a generous daily database allowance, which is plenty for a small or medium academy. If you ever outgrow it, Firebase asks you to upgrade before charging anything.
