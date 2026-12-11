// Formulaire de contact de studiotm.fr : Cloudflare Worker + API Brevo.
// Secret à définir dans Cloudflare (Workers > studiotm > Settings > Variables and Secrets) : BREVO_API_KEY
// Expéditeur à valider dans Brevo (Senders & IP) : contact@studiotm.fr

const DESTINATAIRE = 'contact@studiotm.fr';
const ORIGINES = ['https://studiotm.fr', 'https://www.studiotm.fr'];

const reponse = (code, ok) =>
  new Response(JSON.stringify({ ok }), {
    status: code,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });

const champ = (formulaire, nom) => {
  const v = formulaire.get(nom);
  return typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim() : '';
};

const longueur = (v, min, max) => {
  const n = [...v].length;
  return n >= min && n <= max;
};

const NOM = /^[\p{L}\p{M} '’\-]{2,50}$/u;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEPHONE = /^(?:\+|0)[1-9](?:[ .\-]?[0-9]){5,14}$/;

async function envoyer(request, env) {
  const origine = request.headers.get('Origin') || '';
  if (!ORIGINES.includes(origine) && origine !== new URL(request.url).origin) {
    return reponse(403, false);
  }

  let formulaire;
  try {
    formulaire = await request.formData();
  } catch {
    return reponse(400, false);
  }

  // Champ piège invisible : seul un robot le remplit, on fait semblant d'accepter
  if (champ(formulaire, '_gotcha') !== '') return reponse(200, true);

  const prenom = champ(formulaire, 'prenom');
  const nom = champ(formulaire, 'nom');
  const email = champ(formulaire, 'email');
  const telephone = champ(formulaire, 'telephone');
  const sujet = champ(formulaire, 'sujet');
  const message = champ(formulaire, 'message');

  const valide =
    NOM.test(prenom) &&
    NOM.test(nom) &&
    email.length <= 100 && EMAIL.test(email) &&
    TELEPHONE.test(telephone) &&
    longueur(sujet, 3, 100) && !/[\x00-\x1F\x7F]/.test(sujet) &&
    longueur(message, 10, 2000);
  if (!valide) return reponse(422, false);

  if (!env.BREVO_API_KEY) return reponse(500, false);

  const corps =
    'Nouveau message depuis le formulaire de studiotm.fr\n\n' +
    `Prénom : ${prenom}\nNom : ${nom}\nEmail : ${email}\nTéléphone : ${telephone}\nSujet : ${sujet}\n\n${message}\n`;

  const envoi = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': env.BREVO_API_KEY,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'Formulaire StudioTM', email: DESTINATAIRE },
      to: [{ email: DESTINATAIRE }],
      replyTo: { email, name: `${prenom} ${nom}` },
      subject: `[Site] ${sujet}`,
      textContent: corps,
    }),
  });

  return reponse(envoi.ok ? 200 : 502, envoi.ok);
}

// Seul /api/* arrive ici (voir wrangler.jsonc) ; le reste du site est servi tel quel
export default {
  fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/contact') return reponse(404, false);
    if (request.method !== 'POST') return reponse(405, false);
    return envoyer(request, env);
  },
};
