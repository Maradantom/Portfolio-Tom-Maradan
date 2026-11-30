<?php
// Formulaire de contact de studiotm.fr, à déposer sur o2switch (formulaire.studiotm.fr).
// Aucun mot de passe ici : le mail part par la fonction mail() du serveur.

const DESTINATAIRE  = 'contact@studiotm.fr';
const ORIGINES      = ['https://studiotm.fr', 'https://www.studiotm.fr'];
const MAX_PAR_HEURE = 5; // envois maximum par adresse IP

mb_internal_encoding('UTF-8');
header('Content-Type: application/json; charset=utf-8');

function repondre($code, $ok) {
  http_response_code($code);
  echo json_encode(['ok' => $ok]);
  exit;
}

function champ($nom) {
  $v = $_POST[$nom] ?? '';
  if (!is_string($v) || !mb_check_encoding($v, 'UTF-8')) return '';
  return trim(str_replace(["\r\n", "\r"], "\n", $v));
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') repondre(405, false);

$origine = $_SERVER['HTTP_ORIGIN'] ?? '';
if (!in_array($origine, ORIGINES, true)) repondre(403, false);
header('Access-Control-Allow-Origin: ' . $origine);
header('Vary: Origin');

// Champ piège invisible : seul un robot le remplit, on fait semblant d'accepter
if (champ('_gotcha') !== '') repondre(200, true);

$prenom    = champ('prenom');
$nom       = champ('nom');
$email     = champ('email');
$telephone = champ('telephone');
$sujet     = champ('sujet');
$message   = champ('message');

$longueur = function ($v, $min, $max) {
  $n = mb_strlen($v);
  return $n >= $min && $n <= $max;
};
$nomValide = '/^[\p{L}\p{M} \'’\-]{2,50}$/uD';

$valide = preg_match($nomValide, $prenom)
  && preg_match($nomValide, $nom)
  && strlen($email) <= 100 && filter_var($email, FILTER_VALIDATE_EMAIL)
  && preg_match('/^(?:\+|0)[1-9](?:[ .\-]?[0-9]){5,14}$/D', $telephone) // avec indicatif (+33 6 12 ...) ou 06 12 ...
  && $longueur($sujet, 3, 100) && !preg_match('/[\x00-\x1F\x7F]/', $sujet)
  && $longueur($message, 10, 2000);
if (!$valide) repondre(422, false);

// Limite anti-abus
$suivi  = sys_get_temp_dir() . '/stm_form_' . hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '');
$envois = is_file($suivi) ? json_decode((string) file_get_contents($suivi), true) : [];
$envois = array_values(array_filter((array) $envois, function ($t) { return $t > time() - 3600; }));
if (count($envois) >= MAX_PAR_HEURE) repondre(429, false);

$corps = "Nouveau message depuis le formulaire de studiotm.fr\n\n"
  . "Prénom : $prenom\n"
  . "Nom : $nom\n"
  . "Email : $email\n"
  . "Téléphone : $telephone\n"
  . "Sujet : $sujet\n\n"
  . "$message\n";

$entetes = implode("\r\n", [
  'From: Formulaire StudioTM <' . DESTINATAIRE . '>',
  'Reply-To: ' . mb_encode_mimeheader("$prenom $nom", 'UTF-8', 'B') . " <$email>",
  'MIME-Version: 1.0',
  'Content-Type: text/plain; charset=UTF-8',
  'Content-Transfer-Encoding: base64',
]);

$objet = mb_encode_mimeheader("[Site] $sujet", 'UTF-8', 'B', "\r\n", strlen('Subject: '));

if (!mail(DESTINATAIRE, $objet, chunk_split(base64_encode($corps)), $entetes, '-f' . DESTINATAIRE)) {
  repondre(500, false);
}

$envois[] = time();
file_put_contents($suivi, json_encode($envois), LOCK_EX);
repondre(200, true);
