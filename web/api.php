<?php
// One Sky CRM, version web (Hostinger ou tout hébergement PHP 7.4+).
// Same data model as electron/store.cjs: one JSON document, written atomically, a dated copy
// kept each day (14 days). Every data call needs a logged-in session.
//
// Data folder: outside the public web folder when the host allows it (on Hostinger, next to
// public_html), otherwise ./data, which .htaccess closes to the web.

declare(strict_types=1);

const COLLECTIONS = ['clients', 'operators', 'aircraft', 'deals', 'flights', 'crew', 'quotes', 'invoices', 'opAircraft', 'fbos'];
const MAX_FAILS = 5;          // wrong passwords in a row from one address...
const LOCK_SECONDS = 900;     // ...block that address for 15 minutes
const SESSION_HOURS = 12;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function data_dir(): string {
    static $dir = null;
    if ($dir) return $dir;
    // First folder above this one that is not inside a public_html / www / htdocs folder, so the
    // data is never reachable by URL, even when the CRM sits in a subdomain under public_html.
    $up = dirname(__DIR__);
    while (preg_match('#[/\\\\](public_html|www|htdocs|html)([/\\\\]|$)#i', $up) && dirname($up) !== $up) $up = dirname($up);
    $candidates = [];
    if (!preg_match('#[/\\\\](public_html|www|htdocs|html)([/\\\\]|$)#i', $up)) $candidates[] = $up . DIRECTORY_SEPARATOR . 'onesky-crm-data';
    $candidates[] = __DIR__ . DIRECTORY_SEPARATOR . 'data';
    foreach ($candidates as $d) {
        if (!is_dir($d)) @mkdir($d, 0700, true);
        if (is_dir($d) && is_writable($d)) { $dir = $d; break; }
    }
    if (!$dir) fail("Impossible de créer le dossier des données. Vérifiez les droits d'écriture.", 500);
    // Closed to the web in any case (second lock if the folder ends up under the web root).
    if (!file_exists($dir . '/.htaccess')) @file_put_contents($dir . '/.htaccess', "Require all denied\nDeny from all\n");
    if (!file_exists($dir . '/index.html')) @file_put_contents($dir . '/index.html', '');
    return $dir;
}

function reply($body, int $code = 200): void {
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function fail(string $message, int $code = 400): void { reply(['error' => $message], $code); }

// Data is decoded as objects (not PHP arrays) so that {} and [] come back exactly as the app sent them.
function empty_data(): stdClass {
    $d = json_decode('{"version":1,"settings":{"displayCurrency":"EUR","activities":["broker"],"rates":{"EUR":1,"USD":1.16,"XOF":655.957},"company":{"name":"One Sky","address":"","email":"","phone":"","footer":"Devis valable 7 jours. Acompte de 50 % à la confirmation, solde avant le départ."},"counters":{"quote":0,"invoice":0}}}');
    foreach (COLLECTIONS as $c) $d->$c = [];
    return $d;
}

function uuid(): string {
    $b = random_bytes(16);
    $b[6] = chr((ord($b[6]) & 0x0f) | 0x40);
    $b[8] = chr((ord($b[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($b), 4));
}

function read_json(string $file, $fallback) {
    if (!is_file($file)) return $fallback;
    $v = json_decode((string) file_get_contents($file));
    return is_object($v) ? $v : $fallback;
}

function write_json(string $file, $value): void {
    $tmp = $file . '.' . bin2hex(random_bytes(4)) . '.tmp';
    $json = json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION);
    if ($json === false || file_put_contents($tmp, $json) === false) fail("Écriture impossible dans le dossier des données.", 500);
    @chmod($tmp, 0600);
    if (!rename($tmp, $file)) { @unlink($tmp); fail("Écriture impossible dans le dossier des données.", 500); }
}

function obj($v): stdClass { return is_object($v) ? $v : new stdClass(); }
function merge(...$parts): stdClass { $r = []; foreach ($parts as $p) $r = array_merge($r, is_array($p) ? $p : (array) obj($p)); return (object) $r; }

// Same merge as Store.load: keeps settings and collections added by later versions.
function normalize(stdClass $parsed): stdClass {
    $base = empty_data();
    $s = obj($parsed->settings ?? null);
    $d = merge($base, $parsed);
    $d->settings = merge($base->settings, $s);
    $d->settings->rates = merge($base->settings->rates, $s->rates ?? null);
    $d->settings->company = merge($base->settings->company, $s->company ?? null);
    foreach (COLLECTIONS as $c) if (!isset($d->$c) || !is_array($d->$c)) $d->$c = [];
    return $d;
}

// Runs $fn on the data under a lock. With $write, $fn returns the new data, which is saved
// (temp file then rename, so a crash never leaves it half-written) with a dated copy per day.
// with_data($fn, true, false) only takes the lock (used to create the password once).
function with_data(callable $fn, bool $write, bool $save = true) {
    $dir = data_dir();
    $file = $dir . '/onesky-data.json';
    $lock = fopen($dir . '/onesky-data.lock', 'c');
    if (!$lock || !flock($lock, $write ? LOCK_EX : LOCK_SH)) fail('Données occupées, réessayez.', 503);
    try {
        if ($write && !$save) return $fn();
        $data = normalize(read_json($file, empty_data()));
        $result = $fn($data);
        if ($write) {
            write_json($file, $result);
            $backups = $dir . '/sauvegardes';
            if (!is_dir($backups)) @mkdir($backups, 0700, true);
            @copy($file, $backups . '/onesky-' . gmdate('Y-m-d') . '.json');
            $old = glob($backups . '/onesky-*.json') ?: [];
            sort($old);
            foreach (array_slice($old, 0, max(0, count($old) - 14)) as $f) @unlink($f);
        }
        return $result;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

// ---- Session and password ----

function config_file(): string { return data_dir() . '/config.json'; }
function config(): stdClass { return read_json(config_file(), new stdClass()); }

function start_session(): void {
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_name('oneskycrm');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
    session_start();
    if (!empty($_SESSION['at']) && time() - $_SESSION['at'] > SESSION_HOURS * 3600) $_SESSION = [];
}
function logged_in(): bool {
    $c = config();
    return !empty($_SESSION['ok']) && !empty($c->hash) && ($_SESSION['stamp'] ?? '') === ($c->stamp ?? '');
}
function log_in(stdClass $c): void {
    session_regenerate_id(true);
    $_SESSION['ok'] = true;
    $_SESSION['at'] = time();
    $_SESSION['stamp'] = $c->stamp;
}
function check_strength(string $p): void {
    if (mb_strlen($p) < 10) fail('Le mot de passe doit faire au moins 10 caractères.');
}

// Wrong passwords per address (hashed), to block guessing.
function attempts_file(): string { return data_dir() . '/login-attempts.json'; }
function client_key(): string { return hash('sha256', $_SERVER['REMOTE_ADDR'] ?? 'inconnu'); }
function locked_for(): int {
    $a = read_json(attempts_file(), new stdClass());
    $k = client_key();
    $e = $a->$k ?? null;
    if (!$e || ($e->n ?? 0) < MAX_FAILS) return 0;
    return max(0, ($e->t ?? 0) + LOCK_SECONDS - time());
}
function record_attempt(bool $ok): void {
    $a = read_json(attempts_file(), new stdClass());
    foreach (get_object_vars($a) as $k => $e) if (time() - ($e->t ?? 0) > LOCK_SECONDS) unset($a->$k);
    $k = client_key();
    if ($ok) unset($a->$k);
    else $a->$k = (object) ['n' => (($a->$k->n ?? 0) + 1), 't' => time()];
    write_json(attempts_file(), $a);
}

function new_password(string $p, ?stdClass $old = null): stdClass {
    // A new stamp signs out every session opened with the previous password.
    return (object) ['hash' => password_hash($p, PASSWORD_DEFAULT), 'stamp' => bin2hex(random_bytes(8)), 'createdAt' => $old->createdAt ?? gmdate('c'), 'updatedAt' => gmdate('c')];
}

// ---- Request ----

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = (string) ($_GET['action'] ?? '');
$body = new stdClass();
if ($method === 'POST') {
    // Only the app's own pages send this header; a form or a link on another site cannot.
    if (($_SERVER['HTTP_X_ONESKY'] ?? '') !== '1') fail('Requête refusée.', 403);
    $body = obj(json_decode((string) file_get_contents('php://input')));
}
start_session();

switch ($action) {
    case 'status':
        reply(['setup' => empty(config()->hash), 'logged' => logged_in()]);

    case 'setup':
        // First visit only: once a password exists, setup is closed.
        if ($method !== 'POST') fail('Méthode non permise.', 405);
        $p = (string) ($body->password ?? '');
        check_strength($p);
        $c = with_data(function () use ($p) {
            if (!empty(config()->hash)) return null;
            $c = new_password($p);
            write_json(config_file(), $c);
            return $c;
        }, true, false);
        if (!$c) fail('Le mot de passe est déjà créé. Connectez-vous.', 409);
        log_in($c);
        reply(['ok' => true]);

    case 'login':
        if ($method !== 'POST') fail('Méthode non permise.', 405);
        if ($wait = locked_for()) fail('Trop d\'essais. Réessayez dans ' . ceil($wait / 60) . ' min.', 429);
        $c = config();
        $ok = !empty($c->hash) && password_verify((string) ($body->password ?? ''), $c->hash);
        record_attempt($ok);
        if (!$ok) { usleep(400000); fail('Mot de passe incorrect.', 401); }
        log_in($c);
        reply(['ok' => true]);

    case 'logout':
        if ($method !== 'POST') fail('Méthode non permise.', 405);
        $_SESSION = [];
        session_destroy();
        reply(['ok' => true]);
}

if (!logged_in()) fail('Connexion requise.', 401);

if ($action === 'all') reply(with_data(function ($d) { return $d; }, false));

// « Mise à jour de l'annuaire » : the directory file published with the latest release, from this
// one fixed address only (GitHub redirects it to its download host).
if ($action === 'directory') {
    session_write_close();
    $ctx = stream_context_create(['http' => ['timeout' => 30, 'ignore_errors' => true, 'follow_location' => 1, 'max_redirects' => 5, 'header' => "User-Agent: OneSkyCRM\r\nAccept: application/json\r\n"]]);
    $raw = @file_get_contents('https://github.com/Pekarga/CRM/releases/latest/download/directory.json', false, $ctx);
    $code = 0;
    foreach ($http_response_header ?? [] as $h) if (preg_match('#^HTTP/\S+\s+(\d{3})#', $h, $m)) $code = (int) $m[1];
    if ($raw === false || $code === 0) fail('GitHub injoignable.', 502);
    if ($code !== 200) fail('Annuaire en ligne : erreur ' . $code, 502);
    if (strlen($raw) > 30000000 || json_decode($raw) === null) fail('Annuaire en ligne invalide.', 502);
    echo $raw;
    exit;
}

// « Jet autour de moi » : live positions from the public ADS-B networks, fetched here because
// a browser page cannot call them directly (no CORS). Only these hosts, only their v2 API.
const TRAFFIC_HOSTS = ['api.airplanes.live', 'opendata.adsb.fi', 'api.adsb.lol'];
const TRACE_HOSTS = ['globe.adsb.lol', 'globe.airplanes.live', 'globe.adsb.fi'];
if ($action === 'traffic') {
    session_write_close();
    $url = (string) ($_GET['url'] ?? '');
    $p = parse_url($url);
    $host = $p['host'] ?? '';
    $path = $p['path'] ?? '';
    $api = in_array($host, TRAFFIC_HOSTS, true) && preg_match('#^/(api/)?v2/[A-Za-z0-9/.,_%-]+$#', $path);
    $trace = in_array($host, TRACE_HOSTS, true) && preg_match('#^/data/traces/[0-9a-f]{2}/trace_(full|recent)_[0-9a-f]{6}\.json$#', $path);
    if (!$p || ($p['scheme'] ?? '') !== 'https' || !($api || $trace) || isset($p['port']) || isset($p['user']) || isset($p['query'])) fail('Adresse refusée.', 400);
    $ctx = stream_context_create(['http' => ['timeout' => 10, 'ignore_errors' => true, 'header' => "User-Agent: OneSkyCRM\r\nAccept: application/json\r\n"]]);
    $raw = @file_get_contents($url, false, $ctx);
    $code = 0;
    foreach ($http_response_header ?? [] as $h) if (preg_match('#^HTTP/\S+\s+(\d{3})#', $h, $m)) $code = (int) $m[1];
    if ($raw === false || $code === 0) fail('Réseau ADS-B injoignable.', 502);
    if ($code !== 200) fail('Réseau ADS-B : erreur ' . $code, $code === 429 ? 429 : 502);
    // Trace files are stored gzipped; some servers send them as is.
    if (strncmp($raw, "\x1f\x8b", 2) === 0) $raw = (string) @gzdecode($raw);
    if (strlen($raw) > 8000000 || json_decode($raw) === null) fail('Réponse ADS-B invalide.', 502);
    echo $raw;
    exit;
}
if ($method !== 'POST') fail('Méthode non permise.', 405);

function check_collection($c): string {
    if (!is_string($c) || !in_array($c, COLLECTIONS, true)) fail('Collection inconnue : ' . (is_string($c) ? $c : '?'));
    return $c;
}

switch ($action) {
    case 'password':
        $c = config();
        if (!password_verify((string) ($body->current ?? ''), $c->hash)) fail('Mot de passe actuel incorrect.', 403);
        $p = (string) ($body->next ?? '');
        check_strength($p);
        $c = new_password($p, $c);
        write_json(config_file(), $c);
        log_in($c);
        reply(['ok' => true]);

    case 'upsert':
        $c = check_collection($body->collection ?? null);
        $item = $body->item ?? null;
        if (!is_object($item)) fail('Fiche invalide.');
        reply(with_data(function ($d) use ($c, $item) {
            $now = gmdate('Y-m-d\TH:i:s') . '.000Z';
            if (!empty($item->id)) {
                foreach ($d->$c as $i => $x) if (($x->id ?? null) === $item->id) {
                    $d->{$c}[$i] = merge($x, $item, ['updatedAt' => $now]);
                    return $d;
                }
                $d->{$c}[] = merge($item, ['createdAt' => $now]);
            } else {
                $d->{$c}[] = merge($item, ['id' => uuid(), 'createdAt' => $now]);
            }
            return $d;
        }, true));

    case 'remove':
        $c = check_collection($body->collection ?? null);
        $id = $body->id ?? null;
        reply(with_data(function ($d) use ($c, $id) {
            $d->$c = array_values(array_filter($d->$c, function ($x) use ($id) { return ($x->id ?? null) !== $id; }));
            return $d;
        }, true));

    case 'settings':
        $patch = $body->patch ?? null;
        if (!is_object($patch)) fail('Réglages invalides.');
        reply(with_data(function ($d) use ($patch) { $d->settings = merge($d->settings, $patch); return $d; }, true));

    case 'nextNumber':
        $kind = ($body->kind ?? '') === 'quote' ? 'quote' : 'invoice';
        $n = 0;
        with_data(function ($d) use ($kind, &$n) {
            $d->settings->counters = obj($d->settings->counters ?? null);
            $n = ((int) ($d->settings->counters->$kind ?? 0)) + 1;
            $d->settings->counters->$kind = $n;
            return $d;
        }, true);
        reply(['number' => ($kind === 'quote' ? 'D' : 'F') . '-' . gmdate('Y') . '-' . str_pad((string) $n, 4, '0', STR_PAD_LEFT)]);

    case 'replaceAll':
        $new = $body->data ?? null;
        if (!is_object($new) || !isset($new->clients) || !is_array($new->clients)) fail('Fichier de sauvegarde One Sky CRM invalide.');
        reply(with_data(function () use ($new) {
            $base = empty_data();
            foreach (COLLECTIONS as $c) if (!isset($new->$c) || !is_array($new->$c)) $new->$c = [];
            $d = merge($base, $new);
            $d->settings = merge($base->settings, $new->settings ?? null);
            return $d;
        }, true));
}

fail('Action inconnue.', 404);
