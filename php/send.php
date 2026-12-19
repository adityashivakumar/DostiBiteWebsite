<?php
/**
 * Receives the enquiry form and emails it to the address in config.php.
 * No third-party form service or library.
 */
declare(strict_types=1);

$config = require __DIR__ . '/config.php';

/** Reply as JSON to the page's script, or as a simple page if JavaScript is off. */
function respond(bool $ok, string $message, int $code = 200): void
{
    http_response_code($code);
    if (strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'message' => $message]);
    } else {
        header('Content-Type: text/html; charset=utf-8');
        echo '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">'
           . '<title>Dosti Bites</title><body style="font:18px Georgia,serif;background:#F6EFE2;color:#241B15;padding:3rem 1.5rem;text-align:center">'
           . '<p>' . htmlspecialchars($message) . '</p><p><a href="../index.html#enquire">Back to Dosti Bites</a></p>';
    }
    exit;
}

/** Read one posted field. Single-line fields lose line breaks (blocks header injection). */
function field(string $key, int $max, bool $multiline = false): string
{
    $value = $_POST[$key] ?? '';
    if (!is_string($value)) {
        return '';
    }
    $value = trim(preg_replace($multiline ? '/[^\P{C}\n\t]/u' : '/\p{C}+/u', $multiline ? '' : ' ', $value) ?? '');
    return preg_match('/^.{0,' . $max . '}/us', $value, $m) ? $m[0] : '';
}

/** Minimal SMTP over SSL with login. Returns true when the server accepts the mail. */
function smtp_send(array $smtp, string $from, string $to, string $headers, string $body): bool
{
    $socket = @stream_socket_client("ssl://{$smtp['host']}:{$smtp['port']}", $errno, $errstr, 15);
    if (!$socket) {
        error_log("Dosti Bites SMTP connect failed: $errstr");
        return false;
    }
    stream_set_timeout($socket, 15);

    // Send one command and check the status code of the reply
    $say = function (?string $command, string $expect) use ($socket): bool {
        if ($command !== null) {
            fwrite($socket, $command . "\r\n");
        }
        do {
            $line = fgets($socket, 1024);
        } while ($line !== false && isset($line[3]) && $line[3] === '-');
        if ($line === false || strpos($line, $expect) !== 0) {
            error_log('Dosti Bites SMTP error: ' . trim((string) $line));
            return false;
        }
        return true;
    };

    $ok = $say(null, '220')
        && $say('EHLO ' . substr(strrchr($from, '@') ?: '@localhost', 1), '250')
        && $say('AUTH LOGIN', '334')
        && $say(base64_encode($smtp['user']), '334')
        && $say(base64_encode($smtp['pass']), '235')
        && $say("MAIL FROM:<$from>", '250')
        && $say("RCPT TO:<$to>", '250')
        && $say('DATA', '354')
        && $say($headers . "\r\n\r\n" . $body . "\r\n.", '250');

    fwrite($socket, "QUIT\r\n");
    fclose($socket);
    return $ok;
}

/* ---------- 1. Basic checks ---------- */
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(false, 'Please use the enquiry form on the website.', 405);
}
if (!empty($_POST['website'])) {          // honeypot filled: a bot. Pretend it worked.
    respond(true, 'Thank you. Your enquiry has been sent.');
}

/* ---------- 2. Validate ---------- */
$types = ['Early Access Drop', 'Bulk / College / Hostel Gifting', 'Retail & Cafe Stockist', 'Collaboration / Press'];

$name    = field('name', 80);
$contact = field('contact', 120);
$type    = field('type', 60);
$place   = field('place', 120);
$note    = field('note', 1000, true);
$via     = field('via', 12) === 'whatsapp'
    ? 'WhatsApp button (a message was also opened in WhatsApp)'
    : 'Website form';

$isEmail = (bool) filter_var($contact, FILTER_VALIDATE_EMAIL);
$digits  = strlen(preg_replace('/\D/', '', $contact));
$isPhone = preg_match('/^\+?[\d\s()-]+$/', $contact) && $digits >= 7 && $digits <= 15;

if (strlen($name) < 2 || (!$isEmail && !$isPhone) || strlen($place) < 2 || !in_array($type, $types, true)) {
    respond(false, 'Please check your name, email or phone, and city, then send again.', 422);
}

if (!filter_var($config['to'], FILTER_VALIDATE_EMAIL) || substr($config['to'], -12) === '@example.com') {
    error_log('Dosti Bites: set the receiving address in config.php');
    respond(false, 'The enquiry form is not set up yet. Please try again later.', 500);
}

/* ---------- 3. Rate limit: 5 enquiries per 10 minutes per visitor ---------- */
$log   = sys_get_temp_dir() . '/dosti_' . hash('sha256', __DIR__ . ($_SERVER['REMOTE_ADDR'] ?? ''));
$times = array_filter(
    array_map('intval', explode(',', (string) @file_get_contents($log))),
    function ($t) { return $t > time() - 600; }
);
if (count($times) >= 5) {
    respond(false, 'You have sent several enquiries. Please try again in a few minutes.', 429);
}

/* ---------- 4. Compose ---------- */
$host = preg_replace('/^www\.|:\d+$/', '', $_SERVER['SERVER_NAME'] ?? 'localhost');
$from = filter_var($config['from'], FILTER_VALIDATE_EMAIL) ? $config['from'] : "no-reply@$host";
$utf8 = function (string $text): string { return '=?UTF-8?B?' . base64_encode($text) . '?='; };

$subject = $utf8("Dosti Bites enquiry: $type from $name");
$text = "New enquiry from the Dosti Bites website\n\n"
      . "Name:          $name\n"
      . "Email / Phone: $contact\n"
      . "Enquiry type:  $type\n"
      . "City / College / Brand: $place\n\n"
      . "Who did you share your last bite with?\n" . ($note !== '' ? $note : '(left blank)') . "\n\n"
      . "Sent from:     $via\n"
      . 'Received: ' . (new DateTime('now', new DateTimeZone('Asia/Kolkata')))->format('d M Y, h:i A') . " IST\n";

$headers = [
    'From: ' . $utf8('Dosti Bites Website') . " <$from>",
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
];
if ($isEmail) {
    $headers[] = "Reply-To: $contact";   // press Reply to answer the person directly
}
$body = rtrim(chunk_split(base64_encode($text)));

/* ---------- 5. Send ---------- */
if (!empty($config['smtp']['host'])) {
    $all  = array_merge(["To: <{$config['to']}>", "Subject: $subject", 'Date: ' . date('r')], $headers);
    $sent = smtp_send($config['smtp'], $from, $config['to'], implode("\r\n", $all), $body);
} else {
    $sent = @mail($config['to'], $subject, $body, implode("\r\n", $headers), "-f$from");
}

if (!$sent) {
    error_log('Dosti Bites: enquiry email could not be sent');
    respond(false, 'Your enquiry was not sent. Please try again in a few minutes.', 500);
}

$times[] = time();
@file_put_contents($log, implode(',', $times), LOCK_EX);
respond(true, 'Thank you. Your enquiry has been sent.');
