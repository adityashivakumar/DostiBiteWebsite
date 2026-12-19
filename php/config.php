<?php
/**
 * Private mail settings for the enquiry form. Visitors never see this file.
 * (The public WhatsApp number is in js/config.js.)
 */
return [
    // 1. REQUIRED: the mail id that should receive enquiries.
    'to'   => 'adityasd2006@gmail.com',

    // 2. RECOMMENDED: a mailbox on your own domain, e.g. hello@yourdomain.com.
    //    Leave empty to use no-reply@<your domain>.
    'from' => '',

    // 3. OPTIONAL: SMTP login for your own mailbox. Use this if enquiries do not
    //    arrive or land in spam. Leave 'host' empty to use the server's mail().
    'smtp' => [
        'host' => '',   // e.g. smtp.hostinger.com or smtp.gmail.com
        'port' => 465,  // SSL port
        'user' => '',   // full mail address
        'pass' => '',   // mailbox password (Gmail needs an "app password")
    ],
];
