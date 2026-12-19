DOSTI BITES - COMING SOON SITE
==============================

FOLDERS
  index.html            the page structure
  css/style.css         all styling
  js/config.js          WhatsApp number  <-- edit this
  js/main.js            scrolling, reveals, story, dabba selector
  js/enquiry.js         enquiry form and WhatsApp buttons
  php/config.php        email settings   <-- edit this
  php/send.php          emails each enquiry to you
  php/.htaccess         keeps config.php private on Apache
  assets/images/        logo, illustrations and jar photo

GO LIVE
  1. php/config.php : replace YOUR-EMAIL@example.com with the mail id that
     should receive enquiries. In 'from', use a mailbox on your own domain,
     for example hello@yourdomain.com.
  2. js/config.js : set whatsappNumber with country code, digits only,
     for example "919876543210". Until you do, the WhatsApp buttons stay hidden.
  3. Upload everything, keeping the folders, to your hosting (usually
     public_html). Needs PHP 7.4 or newer.
  4. Open the website, send a test enquiry, check Inbox and Spam, and tap the
     WhatsApp button on your phone.

WHAT WHATSAPP DOES
  - A floating "Chat on WhatsApp" button follows the visitor down the page.
  - In the form, "Send on WhatsApp" opens WhatsApp with the visitor's details
    already typed in, and also emails you a copy.
  - After "Send my enquiry", the thank-you screen offers a WhatsApp message too.
  - There is also a WhatsApp link in the footer.

IF THE MAIL DOES NOT ARRIVE
  Fill the 'smtp' block in php/config.php with your mailbox's SMTP host,
  address and password (SSL, port 465). Your hosting panel lists these.
  For Gmail use smtp.gmail.com with an "app password", and put the same
  address in 'from'. Errors are written to the server's PHP error log.

PREVIEW ON YOUR COMPUTER
  Double-clicking index.html shows the design, but the form will not send,
  because PHP needs a server. To run one, open a terminal in this folder:
      php -S localhost:8000
  then visit http://localhost:8000 . A computer normally cannot send mail by
  itself, so test sending on your hosting, or with the SMTP settings filled in.

CHANGE A PICTURE
  Put the new file in assets/images/ and set data-img="assets/images/your-file.jpg"
  on the matching <img> in index.html. Some pictures appear twice (desktop and
  mobile). For the sharpest result, use pictures at least 1600 pixels wide.
